import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { LocateFixed, MapPin, Phone, ShieldAlert } from 'lucide-react';
import { useTranslation } from '../../i18n/i18nContext';
import { askLocation, savedLocation, type LatLon, type LocationError } from '../../utils/location';
import { directionsUrl, loadKvks, nearestKvks, type Kvk, type NearKvk } from '../../services/kvk/kvkService';
import { Button, Card, Notice, PageHeader, Pill, SectionTitle } from '../ui/primitives';
import { getKvkCopy } from './kvkCopy';

const KvkMap = lazy(() => import('./KvkMap').catch(() => ({
  default: ({ offlineLabel }: { offlineLabel: string }) => <p role="status" className="rounded-3xl bg-subtle p-6 text-sm text-ink-2 text-center">{offlineLabel}</p>,
})));

const kmText = (km: number) => (km < 10 ? Math.max(1, Math.round(km)) : Math.round(km / 5) * 5).toString();

export function KvkView() {
  const { locale } = useTranslation();
  const c = getKvkCopy(locale);
  const [all, setAll] = useState<Kvk[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [you, setYou] = useState<LatLon | null>(savedLocation);
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<LocationError | null>(null);

  const load = () => {
    setFailed(false);
    loadKvks().then(setAll).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const states = useMemo(() => [...new Set((all ?? []).map((k) => k.state))].sort(), [all]);
  const shown: (Kvk | NearKvk)[] = useMemo(() => {
    if (!all) return [];
    if (state) return all.filter((k) => k.state === state).sort((a, b) => a.place.localeCompare(b.place));
    return you ? nearestKvks(all, you) : [];
  }, [all, state, you]);

  const locate = async () => {
    setBusy(true);
    setError(null);
    try {
      setYou(await askLocation());
      setState('');
    } catch (e) {
      setError(e as LocationError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 pt-8 sm:pt-12 animate-fade-up">
      <PageHeader title={c.title} subtitle={c.subtitle} />

      <div className="flex flex-wrap items-end gap-3 mb-5">
        <Button onClick={locate} disabled={busy}><LocateFixed size={17} /> {busy ? c.locating : c.useLocation}</Button>
        <label className="flex flex-col gap-1 text-[13px] text-ink-2 min-w-0">
          {c.orState}
          <select
            value={state}
            onChange={(e) => { setState(e.target.value); setError(null); }}
            className="h-11 max-w-full px-3 rounded-xl border border-line-strong bg-surface text-ink text-sm"
          >
            <option value="">{c.chooseState}</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-danger">{c.errors[error]}</p>}
      {failed && (
        <Card className="p-5 mb-5 flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-ink">{c.loadFailed}</p>
          <Button size="sm" variant="secondary" onClick={load}>{c.retry}</Button>
        </Card>
      )}

      <Suspense fallback={<div className="h-[300px] sm:h-[420px] rounded-3xl bg-subtle" />}>
        <KvkMap kvks={shown} you={state ? null : you} youLabel={c.you} offlineLabel={c.mapFailed} numbered={!state} />
      </Suspense>

      {shown.length > 0 && (
        <section className="mt-8" aria-live="polite">
          <SectionTitle title={state ? c.inState(state, shown.length) : c.nearest} />
          <ol className="grid md:grid-cols-2 gap-3">
            {shown.map((k, i) => (
              <li key={k.id}>
                <Card className="h-full p-5 flex gap-4">
                  <span className="w-8 h-8 shrink-0 rounded-full bg-brand text-white text-sm font-bold flex items-center justify-center">
                    {state ? <MapPin size={15} /> : i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-ink leading-snug">KVK {k.place}</h3>
                    <p className="text-[13px] text-ink-3">{k.state}{'km' in k && ` · ${c.about(kmText(k.km))}`}</p>
                    <p lang="en" className="mt-2 text-sm text-ink-2 leading-relaxed break-words">{k.address}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <Pill tone={k.precision === 'exact' ? 'brand' : 'neutral'}>{c.precision[k.precision]}</Pill>
                      <a href={directionsUrl(k)} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand underline underline-offset-4">{c.directions}</a>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        </section>
      )}

      <Notice tone="warn" icon={ShieldAlert} title={c.beforeTitle} className="mt-6">
        <p>{c.before}</p>
        <a href="tel:18001801551" className="mt-2 inline-flex items-center gap-1.5 font-semibold underline underline-offset-4"><Phone size={15} /> {c.callLabel}</a>
      </Notice>
      <p className="mt-4 text-[12px] leading-relaxed text-ink-3">
        {c.privacy}{' '}
        <a href="https://icar.org.in/en/krishi-vigyan-kendras" target="_blank" rel="noopener noreferrer" className="underline">{c.source}</a>
      </p>
    </div>
  );
}

/** Small link card used on the dashboard and under a result. */
export function KvkLinkCard({ onOpen, className }: { onOpen: () => void; className?: string }) {
  const { locale } = useTranslation();
  const c = getKvkCopy(locale);
  return (
    <Card as="section" className={`p-5 flex flex-wrap items-center gap-4 ${className ?? ''}`}>
      <span className="w-10 h-10 shrink-0 rounded-2xl bg-brand-soft text-brand flex items-center justify-center"><MapPin size={20} /></span>
      <div className="flex-1 min-w-[180px]">
        <h2 className="font-semibold text-ink leading-snug">{c.cardTitle}</h2>
        <p className="text-sm text-ink-2 mt-0.5">{c.cardBody}</p>
      </div>
      <Button size="sm" variant="secondary" onClick={onOpen}>{c.open}</Button>
    </Card>
  );
}
