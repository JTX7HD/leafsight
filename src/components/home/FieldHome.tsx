import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Camera, ChevronRight, CloudDownload, History, Images, Leaf, MessageCircle, Sprout } from 'lucide-react';
import { useTranslation } from '../../i18n/i18nContext';
import { CROPS_DATA } from '../../data/cropsData';
import type { CropId } from '../../models/types';
import { ThemeToggle } from '../common/ThemeToggle';
import { getKvkCopy } from '../kvk/kvkCopy';
import { getDiaryCopy } from '../diary/diaryCopy';
import { LanguageSelector } from '../common/LanguageSelector';
import './field.css';

type Props = {
  setView: (view: 'scan' | 'dashboard' | 'history' | 'diary' | 'agrichat' | 'offline' | 'story' | 'kvk') => void;
  pickCrop: (crop: CropId) => void;
  upload: (file: File) => void;
  due: number;
};

function Canopy() {
  const mount = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = mount.current!;
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled = false;
    let stop: (() => void) | undefined;
    const start = async () => {
      if (motion.matches || device.connection?.saveData || (device.deviceMemory ?? 8) <= 2) return;
      try {
        const { grow } = await import('./scene/canopy');
        if (!cancelled && !motion.matches && !stop) stop = grow(el, setLive);
      } catch { /* The static sprig stays in place on devices without WebGL. */ }
    };
    const change = () => {
      stop?.();
      stop = undefined;
      setLive(false);
      void start();
    };
    void start();
    motion.addEventListener('change', change);
    return () => {
      cancelled = true;
      motion.removeEventListener('change', change);
      stop?.();
    };
  }, []);
  return (
    <div className="canopy" ref={mount} aria-hidden="true">
      <div className="orbit"><i/><i/><i/></div>
      <div className="sprig" style={{opacity:live ? 0 : 1}}>
        {[0,1,2].map(i => <img key={i} src="/home3d/leaf.webp" alt=""/>)}
      </div>
    </div>
  );
}

export function FieldHome({ setView, pickCrop, upload, due }: Props) {
  const { t, locale } = useTranslation();
  const ml = locale === 'ml';
  const hi = locale === 'hi';
  const file = useRef<HTMLInputElement>(null);
  const tools = [
    { view:'diary', icon: Sprout, label:getDiaryCopy(locale).title, hint: due ? (ml ? `${due} പരിശോധനകൾ ബാക്കി` : hi ? `${due} पौधों की जाँच बाकी है` : `${due} due for a check`) : ml ? 'ഫോട്ടോകൾ താരതമ്യം ചെയ്യാം' : hi ? 'तस्वीरों की तुलना करें' : 'Compare photos and track care' },
    { view:'history', icon: History, label:t.nav.history, hint:ml ? 'മുൻ പരിശോധനകൾ' : hi ? 'पिछली जाँच देखें' : 'Revisit a leaf check' },
    { view:'offline', icon:CloudDownload, label:ml ? 'ഓഫ്‌ലൈനായി ഉപയോഗിക്കാം' : hi ? 'ऑफ़लाइन इस्तेमाल करें' : 'Use offline', hint:ml ? 'വിളകൾ ഡൗൺലോഡ് ചെയ്യുക' : hi ? 'फसलें डाउनलोड करें' : 'Download crops before you go' },
  ] as const;

  return <div className="field-home">
    <div className="field-sky">
      <header className="field-wrap field-head">
        <div className="field-brand"><Leaf size={28}/>LeafSight</div>
        <nav>
          <button onClick={()=>setView('dashboard')}>{t.nav.dashboard}</button>
          <button onClick={()=>setView('diary')}>{tools[0].label}{due > 0 && ` (${due})`}</button>
          <button onClick={()=>setView('agrichat')}><MessageCircle size={17}/> AgriChat</button>
        </nav>
        <div className="flex items-center gap-2"><ThemeToggle className="grid place-items-center w-10 h-10 border border-white/35 rounded-full"/><LanguageSelector compact/></div>
      </header>
      <section className="field-wrap field-hero">
        <Canopy/>
        <div className="field-intro">
          <h1>{ml ? 'വിളയ്ക്ക്' : hi ? 'आपकी फसल' : 'How’s your'} <em>{ml ? 'സുഖമാണോ?' : hi ? 'कैसी है?' : 'crop doing?'}</em></h1>
          <p>{ml ? 'ഒരു ഇലയുടെ ഫോട്ടോ എടുത്ത് രോഗലക്ഷണങ്ങളും അടുത്തതായി ചെയ്യേണ്ട കാര്യങ്ങളും അറിയാം.' : hi ? 'बीमारी के लक्षण और अगले कदम जानने के लिए एक पत्ती की तस्वीर लें।' : 'Take a photo of one leaf to check for signs of disease and see what to do next.'}</p>
          <div className="field-actions">
            <button onClick={()=>setView('scan')}><Camera size={21}/>{ml ? 'ഇല പരിശോധിക്കുക' : locale === 'en' ? 'Scan a leaf' : t.scan.title}</button>
            <button onClick={()=>file.current?.click()}><Images size={19}/>{ml ? 'ചിത്രം ചേർക്കുക' : t.scan.uploadPhoto}</button>
          </div>
          <input hidden type="file" ref={file} accept="image/*" onChange={e=>{
            const photo=e.target.files?.[0];
            if(photo) upload(photo);
            e.target.value='';
          }}/>
          <button className="field-story" onClick={()=>setView('story')}><BookOpen size={16}/>{ml ? '3D കഥ കാണാം' : hi ? 'जाँच कैसे काम करती है' : 'Explore the 3D story'}<ArrowRight size={15}/></button>
        </div>
      </section>
    </div>
    <section className="field-wrap field-body">
      <div className="flex justify-between items-center gap-3 mb-4">
        <h2>{ml ? 'വിള തിരഞ്ഞെടുക്കുക' : locale === 'en' ? 'Choose your crop' : t.crops.selectCrop}</h2>
        {due > 0 && <button className="text-sm font-semibold text-brand" onClick={()=>setView('diary')}>{tools[0].hint} →</button>}
      </div>
      <div className="crop-bed">
        {CROPS_DATA.filter(c=>c.supported).map(c=>
          <button key={c.id} onClick={()=>pickCrop(c.id)}>
            {c.id === "banana" ? <b className="field-banana" aria-hidden="true">{c.icon}</b> : <img src={`/home3d/${c.id}.webp`} alt=""/>}
            <span>{(t.crops[c.id as keyof typeof t.crops] || c.name).replace(/\s*\(.*\)/,'')}</span>
            <ChevronRight size={18}/>
          </button>)}
      </div>
      <div className="field-tools">
        {tools.map(({view,label,hint,icon:Icon})=><button key={view} onClick={()=>setView(view)}>
          <Icon size={23}/><span>{label}<small>{hint}</small></span><ArrowRight size={16}/>
        </button>)}
      </div>
      <button className="field-kvk flex gap-2 items-center py-3 font-semibold" onClick={()=>setView('kvk')}>{getKvkCopy(locale).menu}<ArrowRight size={16}/></button>
    </section>
  </div>;
}
