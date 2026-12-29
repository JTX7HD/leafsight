import { useMemo, useRef, useState } from 'react';
import { Lock, ScanLine } from 'lucide-react';
import type { CropId } from '../../models/types';
import { Button, Card, Notice, PageHeader, Pill } from '../ui/primitives';
import { cn } from '../ui/styles';
import { DEMO_PHOTOS, type DemoPhoto } from './demoPhotos';

/**
 * Hidden gallery of hand-picked demo photos, for showing the app to people.
 * Not in any menu: open it with #/demo, or by tapping the version number 5 times.
 *
 * The passcode only keeps the gallery out of casual view. It is checked in the browser, and the photos
 * are ordinary files under /demo/, so anyone who looks at the app's code or guesses a photo address can see them.
 */
const PASSCODE = '0000';
const UNLOCK_KEY = 'agrivision-demo-unlocked';

const CROP_FILTERS: Array<{ id: CropId | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'tomato', label: 'Tomato' },
  { id: 'potato', label: 'Potato' },
  { id: 'chilli', label: 'Chilli' },
  { id: 'maize', label: 'Maize' },
  { id: 'banana', label: 'Banana' },
];

interface DiseaseGroup { id: string; crop: CropId; answer: string; photos: DemoPhoto[] }

/** One section per crop and disease, in the crop order above; healthy leaves come last in each crop. */
const GROUPS: DiseaseGroup[] = (() => {
  const groups = new Map<string, DiseaseGroup>();
  for (const p of DEMO_PHOTOS) {
    const id = `${p.crop}-${p.answer}`.toLowerCase().replace(/[^a-z]+/g, '-');
    if (!groups.has(id)) groups.set(id, { id, crop: p.crop, answer: p.answer, photos: [] });
    groups.get(id)!.photos.push(p);
  }
  const order = (g: DiseaseGroup) => CROP_FILTERS.findIndex((c) => c.id === g.crop);
  return [...groups.values()].sort((a, b) =>
    order(a) - order(b) || Number(a.answer === 'Healthy') - Number(b.answer === 'Healthy') || a.answer.localeCompare(b.answer));
})();
const cropName = (id: CropId) => CROP_FILTERS.find((c) => c.id === id)!.label;

function isUnlocked(): boolean {
  try {
    return sessionStorage.getItem(UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

export function DemoPhotosView({ onPick }: { onPick: (photo: DemoPhoto) => void }) {
  const [unlocked, setUnlocked] = useState(isUnlocked);
  return unlocked ? <Gallery onPick={onPick} /> : <PasscodeGate onUnlock={() => setUnlocked(true)} />;
}

function PasscodeGate({ onUnlock }: { onUnlock: () => void }) {
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code === PASSCODE) {
      try {
        sessionStorage.setItem(UNLOCK_KEY, '1');
      } catch {
        // private mode: stays unlocked until this screen closes
      }
      onUnlock();
      return;
    }
    setWrong(true);
    setCode('');
    input.current?.focus();
  };

  return (
    <div className="max-w-sm mx-auto px-5 pt-16 sm:pt-24 animate-fade-up">
      <Card className="p-6 sm:p-8 text-center">
        <span className="mx-auto w-12 h-12 rounded-2xl bg-subtle text-ink-2 flex items-center justify-center">
          <Lock size={22} />
        </span>
        <h1 className="mt-4 text-xl font-bold text-ink">Enter passcode</h1>
        <form onSubmit={submit} className="mt-5">
          <input
            ref={input}
            autoFocus
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={8}
            aria-label="Passcode"
            aria-invalid={wrong}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ''));
              setWrong(false);
            }}
            className={cn(
              'w-full h-12 rounded-xl border bg-canvas text-center font-mono text-xl tracking-[0.5em] text-ink outline-none focus:border-ink',
              wrong ? 'border-danger' : 'border-line-strong'
            )}
          />
          {wrong && <p className="mt-2 text-[13px] text-danger" role="alert">Wrong passcode. Try again.</p>}
          <Button type="submit" className="mt-4 w-full" disabled={!code}>
            Open
          </Button>
        </form>
      </Card>
    </div>
  );
}

function Gallery({ onPick }: { onPick: (photo: DemoPhoto) => void }) {
  const [crop, setCrop] = useState<CropId | 'all'>('all');
  const [disease, setDisease] = useState<string | null>(null);
  const inCrop = useMemo(() => GROUPS.filter((g) => crop === 'all' || g.crop === crop), [crop]);
  const groups = disease ? inCrop.filter((g) => g.id === disease) : inCrop;
  const count = groups.reduce((n, g) => n + g.photos.length, 0);

  return (
    <div className="max-w-5xl mx-auto px-5 pt-8 sm:pt-12 animate-fade-up">
      <PageHeader
        eyebrow="Demo photos"
        title="Photos for showing the app"
        subtitle="Tap a photo to load it into the scanner, then tap “Check this leaf”."
      />

      <Notice tone="warn" title="Hand-picked, not a measure of accuracy" className="mb-6">
        The app got each of these photos right when they were chosen, so please don’t present them as how often it is
        right. In our tests it was right on 68 of 98 tomato field photos (121 of 323 from another country), 35 of 52
        potato blight photos, 152 of 200 maize photos and 31 of 81 chilli photos. For banana it was 1,233 of 1,241, but
        only on photos from the same farms it learned from. Avoid scanning healthy potato leaves on a plain background:
        the potato model calls them late blight.
      </Notice>

      <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Filter by crop">
        {CROP_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={crop === f.id}
            onClick={() => { setCrop(f.id); setDisease(null); }}
            className={cn(
              'h-9 px-4 rounded-full border text-[13px] font-semibold transition-colors',
              crop === f.id ? 'bg-brand border-brand text-white' : 'bg-surface border-line text-ink-2 hover:border-brand/40'
            )}
          >
            {f.label}
          </button>
        ))}
        <span className="self-center ml-auto text-[13px] text-ink-3">{count} photos</span>
      </div>

      <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Filter by disease">
        {inCrop.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={disease === g.id}
            onClick={() => setDisease(disease === g.id ? null : g.id)}
            className={cn(
              'min-h-8 px-3 py-1 rounded-full border text-[12.5px] font-medium transition-colors',
              disease === g.id ? 'bg-brand border-brand text-white' : 'bg-surface border-line text-ink-2 hover:border-brand/40'
            )}
          >
            {crop === 'all' ? `${cropName(g.crop)}: ${g.answer}` : g.answer} ({g.photos.length})
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <section key={g.id} className="mb-10" aria-labelledby={`demo-${g.id}`}>
          <h2 id={`demo-${g.id}`} className="mb-3 text-lg font-bold text-ink">
            {g.answer} <span className="font-normal text-ink-3">{cropName(g.crop)}, {g.photos.length} photos</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {g.photos.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => onPick(p)}
                className="group text-left rounded-2xl border border-line bg-surface overflow-hidden hover:border-brand/40 transition-colors"
              >
                <div className="relative aspect-square bg-subtle">
                  <img src={p.url} alt={`${p.answer} (${p.crop})`} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-ink/85 text-white text-[11.5px] font-semibold opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                    <ScanLine size={13} /> Scan
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-[13.5px] font-semibold text-ink leading-snug">
                    {p.answer}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Pill tone={p.setting === 'outdoor' ? 'brand' : 'neutral'}>{p.setting === 'outdoor' ? 'Field' : 'Lab'}</Pill>
                    {p.maySeenInTraining && <Pill tone="warn">May be in training data</Pill>}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-ink-3">{p.source}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
