"""
Builds public/data/kvk.json, the list behind the "Nearest KVK" screen.

Input folder (not in the repo): n150NN.html, the state pages saved from https://icar.org.in/en/krishi-vigyan-kendras
(December 2026), and osm.json, an Overpass export of places called "Krishi Vigyan Kendra".
Positions, best first:
  exact     a KVK mapped on OpenStreetMap close to a listed centre (see the rule in main)
  pin       middle of the PIN code area, only if it is in the right state AND agrees with the district
            (some rows carry the PIN of the host university instead, e.g. Alirajpur -> Bhopal)
  district  middle of the district
  none      nothing trustworthy found: listed under its state, never drawn on the map
Look-ups go to OpenStreetMap's Nominatim at about one a second and are cached in geo.json / dist_geo.json.
Usage: py -I -X utf8 scripts/build_kvk_data.py <input folder>
"""
import difflib, html, json, math, os, re, sys, time, urllib.parse, urllib.request
from collections import Counter
from html.parser import HTMLParser

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'data', 'kvk.json')
STATE = {'Ladakh (UT)': 'Ladakh', 'A & N Islands': 'Andaman and Nicobar Islands', 'Chattisgarh': 'Chhattisgarh'}
# Rows whose district is missing or unreadable in the list: (state, words in the address) -> district.
FIX = [
    ('Jammu and Kashmir', 'Baramulla', 'Baramulla'), ('Ladakh', 'Nyoma', 'Leh'),
    ('Punjab', 'Mohali', 'Sahibzada Ajit Singh Nagar'), ('Punjab', 'Tarn Taran', 'Tarn Taran'), ('Delhi', 'Ujwa', 'South West Delhi'),
    ('Rajasthan', 'Mavli', 'Udaipur'), ('Rajasthan', 'Shapura', 'Bhilwara'), ('Rajasthan', 'Bamanwara', 'Jalore'),
    ('Rajasthan', 'Raipur,Pali', 'Pali'), ('Rajasthan', 'Arnia', 'Sikar'), ('Uttar Pradesh', 'Kanpur (Dehat)', 'Kanpur Dehat'),
    ('Uttar Pradesh', 'Pilibhit', 'Pilibhit'), ('Uttar Pradesh', 'Muradnagar', 'Ghaziabad'), ('Uttar Pradesh', 'Siddharth', 'Siddharthnagar'),
    ('Uttar Pradesh', 'Gorakhpur (UP)', 'Gorakhpur'), ('Uttar Pradesh', 'Mahamaya', 'Hathras'), ('Uttar Pradesh', 'Muradabad', 'Moradabad'),
    ('Bihar', 'Supaul', 'Supaul'), ('Bihar', 'Sadikpur', 'Muzaffarpur'), ('Bihar', 'Charmparan', 'West Champaran'),
    ('Andaman and Nicobar Islands', 'Port Blair', 'South Andaman'), ('Odisha', 'Keonjhar', 'Kendujhar'), ('Odisha', 'Jeypora', 'Malkangiri'),
    ('West Bengal', 'North 24', 'North 24 Parganas'), ('West Bengal', 'South 24', 'South 24 Parganas'), ('West Bengal', 'Malda(', 'Malda'),
    ('Assam', 'Bongaigaon, District', 'Bongaigaon'), ('Assam', 'Morigaon', 'Morigaon'), ('Assam', 'N. Lakhimpur', 'Lakhimpur'),
    ('Arunachal Pradesh', 'Anjaw', 'Anjaw'), ('Arunachal Pradesh', 'Lower Dibang', 'Lower Dibang Valley'), ('Meghalaya', 'Ri-bhoi', 'Ri-Bhoi'), ('Meghalaya', 'East Garo', 'East Garo Hills'),
    ('Meghalaya', 'South Garo', 'South Garo Hills'), ('Nagaland', 'Kiphire', 'Kiphire'), ('Mizoram', 'Chimtuipui', 'Saiha'),
    ('Maharashtra', 'Buldana District', 'Buldhana'), ('Maharashtra', 'Badnera', 'Amravati'), ('Maharashtra', 'Yavatmal Distt', 'Yavatmal'),
    ('Chhattisgarh', 'Janjgir', 'Janjgir-Champa'), ('Chhattisgarh', 'Narayanpur', 'Narayanpur'), ('Chhattisgarh', 'Raipur (', 'Raipur'),
    ('Tamil Nadu', 'Ariyalur', 'Ariyalur'), ('Tamil Nadu', 'ooty', 'Nilgiris'), ('Puducherry', 'Yaman', 'Yanam'),
    ('Andhra Pradesh', 'Anantapur', 'Anantapur'), ('Andhra Pradesh', 'Renigunta', 'Tirupati'), ('Andhra Pradesh', 'Kalikiri', 'Annamayya'),
    ('Andhra Pradesh', 'Lam, Guntur', 'Guntur'), ('Andhra Pradesh', 'Kadapa', 'YSR Kadapa'), ('Andhra Pradesh', 'Ghantasala', 'Krishna'),
    ('Andhra Pradesh', 'Banaganapalle', 'Nandyal'), ('Andhra Pradesh', 'Nellore', 'Nellore'), ('Andhra Pradesh', 'Darsi', 'Prakasam'),
    ('Andhra Pradesh', 'Srikakulam', 'Srikakulam'), ('Andhra Pradesh', 'Vizianagaram', 'Vizianagaram'), ('Andhra Pradesh', 'Undi', 'West Godavari'),
    ('Telangana', 'Adilabad', 'Adilabad'), ('Telangana', 'Wyra', 'Khammam'), ('Telangana', 'Kothakota', 'Wanaparthy'),
    ('Telangana', 'Zaheerabad', 'Sangareddy'), ('Telangana', 'Gaddipally', 'Suryapet'), ('Telangana', 'Hayathnagar', 'Ranga Reddy'),
    ('Telangana', 'Mahabubabad', 'Mahabubabad'), ('Telangana', 'Mamnoor', 'Warangal'), ('Telangana', 'Kothagudem Mandal', 'Bhadradri Kothagudem'),
    ('Karnataka', 'Bijapur (', 'Vijayapura'), ('Lakshadweep', 'Kiltan', 'Lakshadweep'),
]

# Old or misspelt district names in the list -> the name maps use now.
NOW = {
    'Nawanshahar': 'Shaheed Bhagat Singh Nagar', 'Bagheshwar': 'Bageshwar', 'St. Ravidas Nagar': 'Bhadohi', 'Bulandshahar': 'Bulandshahr', 'Purnea': 'Purnia',
    'Jahanabad': 'Jehanabad', 'Lohardanga': 'Lohardaga', 'Sundergarh': 'Sundargarh', 'Balasore': 'Baleswar', 'West Medinipur': 'Paschim Medinipur',
    'Udalguir': 'Udalguri', 'Papumpare': 'Papum Pare', 'West Sikkim': 'Gyalshing', 'South Sikkim': 'Namchi', 'East Sikkim': 'Gangtok', 'North Sikkim': 'Mangan',
    'Mammit': 'Mamit', 'Peran': 'Peren', 'Sepahijala': 'Sipahijala', 'Kendra Beed': 'Beed', 'Kendra Satara': 'Satara', 'Kendra Jalgaon': 'Jalgaon',
    'Ahamednagar': 'Ahilyanagar', 'Ahmednagar': 'Ahilyanagar', 'Kuchchh': 'Kutch', 'Kanker': 'Uttar Bastar Kanker', 'Rajanandangaon': 'Rajnandgaon',
    'Ahoknagar': 'Ashoknagar', 'Badwani': 'Barwani', 'Tuticorin': 'Thoothukudi', 'Villupuram': 'Viluppuram', 'Anantapur': 'Anantapuramu',
    'Ramanagram': 'Ramanagara', 'Bellary': 'Ballari', 'Mysore': 'Mysuru', 'Belgaum': 'Belagavi', 'Alleppey': 'Alappuzha', 'Wynad': 'Wayanad',
    'Bandipor': 'Bandipore', 'Bandipora': 'Bandipore', 'Maharajganj': 'Mahrajganj', 'Shravasti': 'Sharavasti', 'Nawadah': 'Nawada', 'Middle Andman': 'North and Middle Andaman',
    'Morigaon': 'Marigaon', 'Koloriang': 'Kurung Kumey', 'Kawardha': 'Kabirdham', 'Korea': 'Koriya', 'Shivpur': 'Shivpuri',
    'Palghat': 'Palakkad', 'Kasaragode': 'Kasaragod',
}
NOW_IN = {('Maharashtra', 'Raigarh'): 'Raigad', ('Maharashtra', 'Aurangabad'): 'Chhatrapati Sambhajinagar', ('Odisha', 'Jaipur'): 'Jajpur'}


class Rows(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows, self.cell = [], False

    def handle_starttag(self, tag, attrs):
        if tag == 'tr':
            self.rows.append([])
        elif tag in ('td', 'th') and self.rows:
            self.rows[-1].append('')
            self.cell = True
        elif tag in ('br', 'p') and self.cell and self.rows[-1]:
            self.rows[-1][-1] += ' '

    def handle_endtag(self, tag):
        if tag in ('td', 'th'):
            self.cell = False

    def handle_data(self, data):
        if self.cell and self.rows[-1]:
            self.rows[-1][-1] += data


def district_of(state, address):
    for s, words, d in FIX:
        if s == state and words in address:
            return d
    m = re.search(r'Dist(?:t|rict)?s?\b[\s.:\-–]*\(?([A-Za-z&. ]+?)(?=[\-–,()\d]|$)', address, re.I)
    d = m.group(1).strip(' .-') if m else ''
    d = re.sub(r'^Kendra ', '', re.sub(r'\s+(Maharashtra|Chh?attisgarh|Chhatisgarh|Gujarat)$', '', d))
    if not d or re.match(r'of\b', d, re.I) or d in ('Maharashtra', 'West Bengal', 'Agril. Officer', 'Andman & Nicobar'):
        m = re.search(r'([A-Z][A-Za-z]+(?: [A-Z][a-z]+)?),?\s+(?:Distt?|District)\b', address)
        d = m.group(1) if m else ''
    return re.sub(r'([a-z])At$', r'\1at', d)


def today(state, d):
    return NOW_IN.get((state, d)) or NOW.get(d, d)


def tidy(address):
    a = re.sub(r'^(?:Krishi )?Krishi V[a-z]+ Ke[a-z]+\s*[,.]?\s*', '', address)
    a = re.sub(r'\s*(?:Phone|Tel|Cell)\b.*$', '', a)
    a = re.sub(r'\s*\S*(?:https?://|@)\S*', '', a)
    a = re.sub(r'\.(?=\d{6})', '-', a)
    a = re.sub(r'(\d{3}) (\d{3})', r'\1\2', re.sub(r'([a-z])At(?=[-.\s])', r'\1at', a))
    a = re.sub(r'\bDist(?:t|rict)?s?\s*[.:]?\s*[-–:]*\s*(?=[A-Z])', 'District ', a)
    a = re.sub(r'\s+,', ',', re.sub(r',\s*,', ',', a))
    return re.sub(r'\s+', ' ', a).strip(' -–,.')


def look_up(cache_file, todo):
    cache = json.load(open(cache_file, encoding='utf-8')) if os.path.exists(cache_file) else {}
    for key, params in todo.items():
        if key in cache:
            continue
        q = urllib.parse.urlencode({**params, 'countrycodes': 'in', 'format': 'jsonv2', 'limit': 5, 'addressdetails': 1, 'accept-language': 'en'})
        req = urllib.request.Request('https://nominatim.openstreetmap.org/search?' + q, headers={'User-Agent': 'leaf-disease-student-app/1.0'})
        for wait in (3, 30, 0):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    cache[key] = json.load(r)
                break
            except Exception as e:  # noqa: BLE001 - a failed look-up only means no position
                print(key, e, flush=True)
                time.sleep(wait)
        json.dump(cache, open(cache_file, 'w', encoding='utf-8'))
        time.sleep(1.1)
    return cache


def km(a, b):
    r = math.radians
    h = math.sin(r(b[0] - a[0]) / 2) ** 2 + math.cos(r(a[0])) * math.cos(r(b[0])) * math.sin(r(b[1] - a[1]) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


norm = lambda s: re.sub(r'district|tehsil|taluk[a]?|mandal|[^a-z]', '', (s or '').lower())
same_state = lambda hit, state: norm(hit['address'].get('state')) == norm(state)
where = lambda hit: (float(hit['lat']), float(hit['lon']))


def main():
    recs = []
    for n in range(15012, 15052):
        path = os.path.join(SRC, f'n{n}.html')
        if n == 15013 or 15024 <= n <= 15028:
            continue
        text = open(path, encoding='utf-8', errors='replace').read()
        state = html.unescape(re.search(r'<title>(.*?) \|', text).group(1)).strip()
        state = STATE.get(state, state)
        p = Rows()
        p.feed(text)
        for r in p.rows:
            r = [re.sub(r'\s+', ' ', x).strip() for x in r]
            if len(r) < 2 or not re.match(r'\d', r[0]) or len(r[1]) < 8:
                continue
            m = re.search(r'(?<!\d)([1-9]\d{2})\s?(\d{3})(?!\d)', r[1])
            recs.append({'state': state, 'raw': r[1], 'pin': m.group(1) + m.group(2) if m else '', 'district': today(state, district_of(state, r[1]))})
    print('rows', len(recs), 'without district', [r['raw'] for r in recs if not r['district']])

    pins = look_up(os.path.join(SRC, 'geo.json'), {r['pin']: {'postalcode': r['pin']} for r in recs if r['pin']})
    dists = look_up(os.path.join(SRC, 'dist_geo.json'), {
        f"{r['district']}|{r['state']}": {'q': f"{r['district']} district, {r['state']}"} for r in recs if r['district']})
    osm = [((e.get('center') or e)['lat'], (e.get('center') or e)['lon'], e['tags']) for e in json.load(open(os.path.join(SRC, 'osm.json'), encoding='utf-8'))['elements']
           if re.search(r'krishi vig|\(KVK\)|^KVK (Mehsana|Thrissur|National)', e['tags'].get('name', ''), re.I) and 'highway' not in e['tags']]

    out, odd = [], []
    for i, r in enumerate(recs):
        centre = None
        hits = [h for h in dists.get(f"{r['district']}|{r['state']}", []) if h['address'].get('state') and same_state(h, r['state'])]
        # A whole district first, then the town or sub-district of that name. Never a village, suburb or park of the same name.
        for level in ('state_district', 'town', 'city', 'county', 'municipality'):
            for hit in hits:
                if hit['addresstype'] == level and centre is None:
                    centre = where(hit)
        pos, kind = None, 'none'
        for hit in pins.get(r['pin'], []):
            if not same_state(hit, r['state']):
                continue
            a = hit['address']
            names = [norm(a.get(k)) for k in ('state_district', 'county', 'city', 'city_district', 'town')]
            agrees = any(n and difflib.SequenceMatcher(None, n, norm(r['district'])).ratio() > 0.78 for n in names)
            if agrees or (centre and km(where(hit), centre) < 45):
                pos, kind = where(hit), 'pin'
                break
        if not pos and r['pin'] and pins.get(r['pin']):
            odd.append((r['raw'][:90], pins[r['pin']][0]['address'].get('state_district')))
        if not pos and centre:
            pos, kind = centre, 'district'
        r.update(id=i, pos=pos, kind=kind)
    # An OpenStreetMap KVK counts only if it is within 10 km of a listed centre, or within 60 km and shares a village name.
    plain = {'krishi', 'vigyan', 'vignyan', 'vignana', 'kendra', 'research', 'centre', 'national', 'green', 'house', 'plots', 'medinipur'}
    used = []
    for lat, lon, tags in osm:
        if any(km((lat, lon), u) < 6 for u in used):
            continue
        words = {w for w in re.findall(r'[a-z]{5,}', tags['name'].lower()) if w not in plain}
        near = sorted((0 if any(w in r['raw'].lower() for w in words) else 1, km((lat, lon), r['pos']), r['id']) for r in recs if r['pos'] and r['kind'] != 'exact'
                      and km((lat, lon), r['pos']) < 60)
        near = [n for n in near if n[0] == 0 or n[1] < 10]
        if not near:
            print('OSM not matched', tags['name'], lat, lon)
            continue
        used.append((lat, lon))
        r = recs[near[0][2]]
        print(f"OSM {tags['name']} -> {r['raw'][:80]} ({near[0][1]:.0f} km)")
        r['pos'], r['kind'] = (lat, lon), 'exact'

    for r in recs:
        k = {'id': r['id'], 'place': r['district'] or tidy(r['raw']).split(',')[0], 'state': r['state'], 'address': tidy(r['raw']), 'precision': r['kind']}
        if r['pos']:
            k['lat'], k['lon'] = round(r['pos'][0], 4), round(r['pos'][1], 4)
        out.append(k)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({'source': 'https://icar.org.in/en/krishi-vigyan-kendras', 'read': '2026-12-29',
               'positions': 'OpenStreetMap contributors (ODbL)', 'kvks': out}, open(OUT, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
    print('written', len(out), Counter(k['precision'] for k in out), os.path.getsize(OUT))
    print('PIN did not match its district, used the district instead:', len(odd))
    for o in odd:
        print('  ', o)
    print('no position:', [(k['state'], k['place']) for k in out if k['precision'] == 'none'])


if __name__ == '__main__':
    main()
