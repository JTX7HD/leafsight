import React, { useRef, useState, useEffect } from 'react';
import { ArrowLeftRight, Plus, CheckCircle2, Circle, Camera, AlertTriangle, CalendarPlus, X, Trash2 } from 'lucide-react';
import type { CropId, FullAnalysisResult } from '../../models/types';
import { CROPS_DATA } from '../../data/cropsData';
import { downloadReminderIcs, getReminderStatus, type CarePlan, type DiaryEntry, type PlantProfile } from '../../services/diary/plantDiaryService';
import { useTranslation } from '../../i18n/i18nContext';
import { getDiaryCopy } from './diaryCopy';

interface PlantDiaryPanelProps {
  now: Date;
  profiles: PlantProfile[];
  carePlans: CarePlan[];
  entries: DiaryEntry[];
  latestScan?: FullAnalysisResult | null;
  selectedPlantId?: string | null;
  storageError?: string | null;
  onSelectPlant: (plantId: string) => void;
  onCreateProfile: (data: { name: string; cropId: CropId; location: string; notes: string }) => PlantProfile;
  onCreateFromScan: (result: FullAnalysisResult, existingPlantId?: string) => void;
  onToggleTask: (planId: string, taskId: string) => void;
  onUpdateReminder: (planId: string, days: number) => void;
  onAddDiaryEntry: (data: { plantId: string; photoUrl: string; notes: string; assessmentLabel?: string; treatment?: string }) => void;
  onDeletePlant: (plantId: string) => void;
  onDeleteEntry: (entryId: string) => void;
}

const SUPPORTED_CROPS = CROPS_DATA.filter((c) => c.supported);
const cropName = (id: string) => (SUPPORTED_CROPS.find((c) => c.id === id)?.name ?? id).replace(/\s*\(.*\)/, '');
const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const daysUntil = (iso: string) => Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));

/** Shrinks a photo to at most 640 px so the diary fits in the phone's storage. */
function readPhoto(file: File, done: (dataUrl: string) => void) {
  const reader = new FileReader();
  reader.onerror = () => done('');
  reader.onloadend = () => {
    if (typeof reader.result !== 'string') return;
    const raw = reader.result;
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 640 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return done(raw);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      done(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => done(raw);
    img.src = raw;
  };
  reader.readAsDataURL(file);
}

const card = 'rounded-3xl border border-line bg-surface p-5 sm:p-6';
const btnPrimary = 'inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-brand text-white text-[13px] font-semibold hover:bg-brand-strong disabled:opacity-40';
const btnSecondary = 'inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-surface border border-line text-ink text-[13px] font-semibold hover:border-brand/40';

export const PlantDiaryPanel: React.FC<PlantDiaryPanelProps> = ({
  now,
  profiles,
  carePlans,
  entries,
  latestScan,
  selectedPlantId,
  storageError,
  onSelectPlant,
  onCreateProfile,
  onCreateFromScan,
  onToggleTask,
  onUpdateReminder,
  onAddDiaryEntry,
  onDeletePlant,
  onDeleteEntry
}) => {
  const { locale } = useTranslation();
  const c = getDiaryCopy(locale);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCrop, setNewCrop] = useState<CropId>('tomato');
  const [photo, setPhoto] = useState('');
  const [note, setNote] = useState('');
  const [treatment,setTreatment] = useState('');
  const [condition,setCondition] = useState('');
  const [reveal,setReveal] = useState(50);
  const [compareLeftId,setCompareLeftId] = useState('');
  const [compareRightId,setCompareRightId] = useState('');
  const version = useRef(0);
  const [loading,setLoading] = useState(false);
  const labels = locale === 'ml'
    ? ['മെച്ചപ്പെട്ടു','അതേപോലെ','മോശമായി','നൽകിയ പരിചരണം','മുമ്പ്','ശേഷം','താരതമ്യം ചെയ്യാൻ നീക്കുക']
    : locale === 'hi' ? ['बेहतर','वही','बदतर','देखभाल या उपचार','पहले','बाद में','तुलना करने के लिए खिसकाएँ']
    : ['Better','Same','Worse','Care or treatment given','Before','After','Slide across the photo to compare dates.'];
  const fileRef = useRef<HTMLInputElement>(null);

  const activePlantId = selectedPlantId && profiles.some((p) => p.id === selectedPlantId)
    ? selectedPlantId
    : profiles[0]?.id || null;
  const activePlant = profiles.find((p) => p.id === activePlantId) || null;
  // Plans and entries are stored newest first.
  const plans = carePlans.filter((cp) => cp.plantId === activePlantId);
  const plan = plans[0]?.isUncertain
    ? {...plans[0], tasks:plans[0].tasks.filter(task=>task.source!=='curated-kb')}
    : plans[0];
  const olderPlans = plans.slice(1);
  const plantEntries = entries.filter((e) => e.plantId === activePlantId).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
  const photos = plantEntries.filter((e) => e.photoUrl);
  const first = photos[photos.length - 1];
  const latest = photos[0];

  useEffect(()=>{
    version.current++;
    setPhoto(''); setNote(''); setCondition(''); setTreatment(''); setLoading(false);
  }, [activePlantId]);
  useEffect(()=>{
    setCompareLeftId(first?.id || '');
    setCompareRightId(latest?.id || '');
    setReveal(50);
  }, [first?.id, latest?.id]);
  const leftEntry = photos.find(e => e.id === compareLeftId);
  const rightEntry = photos.find(e => e.id === compareRightId);
  const photoDate = (e: DiaryEntry) => new Date(e.createdAt).toLocaleString(undefined, {
    day:'numeric',month:'short',hour:'numeric',minute:'2-digit'
  });
  const matchingPlant = activePlant && activePlant.cropId === latestScan?.crop.id ? activePlant : null;
  const latestScanSaved = Boolean(latestScan && entries.some((e) => e.scanId && e.scanId === latestScan.scanId && e.createdAt === latestScan.timestamp));

  const createPlant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = onCreateProfile({ name: newName.trim(), cropId: newCrop, location: '', notes: '' });
    onSelectPlant(created.id);
    setNewName('');
    setShowNewForm(false);
  };

  const saveFollowUp = () => {
    if (!activePlantId || (loading || (!photo && !note.trim() && !condition && !treatment.trim()))) return;
    onAddDiaryEntry({ plantId: activePlantId, photoUrl: photo, notes: note.trim() || (photo ? c.followUpPhoto : ''), treatment: treatment.trim(), assessmentLabel:condition || undefined });
    setCondition(''); setTreatment('');
    setPhoto('');
    setNote('');
  };

  const newPlantForm = (
    <form onSubmit={createPlant} className={`${card} space-y-4`}>
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-ink">{c.newPlant}</h2>
        {profiles.length > 0 && (
          <button type="button" onClick={() => setShowNewForm(false)} aria-label={c.close} className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-2 hover:bg-subtle">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <input
        type="text"
        required
        autoFocus
        placeholder={c.namePlaceholder}
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
        className="w-full h-11 rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-3 focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
      />
      <div className="flex flex-wrap gap-2">
        {SUPPORTED_CROPS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setNewCrop(c.id)}
            className={`h-9 px-3.5 rounded-full text-[13px] font-semibold border transition-colors ${
              newCrop === c.id ? 'bg-brand border-brand text-white' : 'bg-surface border-line text-ink hover:border-brand/40'
            }`}
          >
            {cropName(c.id)}
          </button>
        ))}
      </div>
      <button type="submit" className={`${btnPrimary} w-full sm:w-auto`}>{c.savePlant}</button>
    </form>
  );

  return (
    <div className="max-w-2xl mx-auto px-5 pt-8 sm:pt-12 space-y-5 animate-fade-up">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[28px] sm:text-[34px] leading-[1.1] font-bold text-ink">{c.title}</h1>
          <p className="mt-2 text-[15px] text-ink-2">{c.subtitle}</p>
        </div>
        {profiles.length > 0 && !showNewForm && (
          <button type="button" onClick={() => setShowNewForm(true)} className={btnSecondary}>
            <Plus className="w-4 h-4" /> {c.newPlant}
          </button>
        )}
      </header>

      {storageError && (
        <div className="rounded-xl bg-warn-soft p-3 text-sm text-warn flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{storageError}</span>
        </div>
      )}

      {latestScan && !latestScanSaved && (
        <button
          type="button"
          onClick={() => onCreateFromScan(latestScan, matchingPlant?.id)}
          className="w-full flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 pr-4 text-left hover:border-brand/40"
        >
          <img src={latestScan.imageUrl} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] text-ink-3">{c.latestScan}</span>
            <span className="block text-sm font-semibold text-ink truncate">{latestScan.disease.name}</span>
          </span>
          <span className="text-[13px] font-semibold text-brand shrink-0">
            {matchingPlant ? c.addTo(matchingPlant.name) : c.startCarePlan}
          </span>
        </button>
      )}

      {(showNewForm || profiles.length === 0) && newPlantForm}

      {profiles.length === 0 && !latestScan && (
        <p className="text-center text-sm text-ink-2">{c.checkFirst}</p>
      )}

      {profiles.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPlant(p.id)}
              className={`h-9 px-4 rounded-full text-[13px] font-semibold border whitespace-nowrap transition-colors ${
                p.id === activePlantId ? 'bg-brand border-brand text-white' : 'bg-surface text-ink border-line hover:border-brand/40'
              }`}
            >
              {p.name}
              {carePlans.find(cp=>cp.plantId===p.id && Date.parse(cp.nextCheckAt)<=now.getTime()) && <span className="ml-1" title={c.timeToCheck}>⏰</span>}
            </button>
          ))}
        </div>
      )}

      {activePlant && (
        <>
          {/* Plant, reminder and care steps */}
          <section className={`${card} space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-ink truncate">{activePlant.name}</h2>
                <p className="text-[13px] text-ink-2">
                  {cropName(activePlant.cropId)}
                  {plan ? ` · ${plan.diseaseName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(c.deletePlantConfirm(activePlant.name))) {
                    onDeletePlant(activePlant.id);
                  }
                }}
                aria-label={`${c.deletePlant}: ${activePlant.name}`}
                title={c.deletePlant}
                className="w-9 h-9 shrink-0 rounded-xl border border-line flex items-center justify-center text-ink-2 hover:text-danger hover:border-danger/40 hover:bg-danger-soft"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {!plan ? (
              <p className="text-sm text-ink-2">
                {c.noSteps}
              </p>
            ) : (
              <>
                {(() => {
                  const reminder = getReminderStatus(plan.nextCheckAt,now);
                  return (
                    <div className={`rounded-2xl p-3 flex flex-wrap items-center gap-x-3 gap-y-2 ${reminder.isDue ? 'bg-warn-soft' : 'bg-brand-soft/60'}`}>
                      <span className={`text-sm font-semibold flex-1 min-w-[10rem] ${reminder.isDue ? 'text-warn' : 'text-brand-ink'}`}>
                        {reminder.isDue ? c.timeToCheck : c.nextCheckIn(daysUntil(plan.nextCheckAt))}
                      </span>
                      {reminder.isDue && (
                        <button type="button" onClick={() => onUpdateReminder(plan.id, plan.reminderIntervalDays)} className="h-8 px-3 rounded-lg bg-brand text-white text-[12px] font-semibold hover:bg-brand-strong">
                          {c.checkedToday}
                        </button>
                      )}
                      <label className="flex items-center gap-1.5 text-[12px] text-ink-2">
                        {c.every}
                        <select
                          value={plan.reminderIntervalDays}
                          onChange={(e) => onUpdateReminder(plan.id, Number(e.target.value))}
                          className="h-8 rounded-lg border border-line bg-surface px-1.5 text-[12px] font-semibold text-ink"
                        >
                          {[2, 3, 7].map((d) => <option key={d} value={d}>{c.days(d)}</option>)}
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => downloadReminderIcs(plan, activePlant.name)}
                        aria-label={c.addToCalendarLong}
                        title={c.addToCalendar}
                        className="h-8 w-8 rounded-lg border border-line bg-surface flex items-center justify-center text-ink hover:bg-subtle"
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })()}

                {plan.isUncertain && (
                  <p className="text-[12.5px] text-warn flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    {c.notSure}
                  </p>
                )}

                <div>
                  <p className="text-[12px] font-semibold text-ink-3 mb-1">
                    {c.careSteps(plan.tasks.filter((t) => t.completed).length, plan.tasks.length)}
                  </p>
                  <ul className="divide-y divide-line">
                    {plan.tasks.map((task) => (
                      <li key={task.id}>
                        <button type="button" onClick={() => onToggleTask(plan.id, task.id)} className="w-full text-left flex items-start gap-3 py-2.5 text-sm text-ink">
                          {task.completed
                            ? <CheckCircle2 className="w-5 h-5 text-brand shrink-0" />
                            : <Circle className="w-5 h-5 text-ink-3 shrink-0" />}
                          <span className={task.completed ? 'line-through text-ink-3' : ''}>{task.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {olderPlans.length > 0 && (
                  <details className="text-[13px] text-ink-2">
                    <summary className="cursor-pointer font-semibold">{c.earlierPlans(olderPlans.length)}</summary>
                    <ul className="mt-2 space-y-1">
                      {olderPlans.map((op) => (
                        <li key={op.id}>
                          {shortDate(op.createdAt)} · {op.diseaseName} · {op.tasks.filter((t) => t.completed).length}/{op.tasks.length} {c.done}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            )}
          </section>

          {photos.length > 1 && leftEntry && rightEntry && (
            <section className="rounded-3xl border border-line bg-surface p-4 space-y-3">
              <h3 className="flex gap-2 items-center font-bold"><ArrowLeftRight size={18}/> {c.gettingBetter}</h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {label:labels[4], entry:leftEntry, set:setCompareLeftId},
                  {label:labels[5], entry:rightEntry, set:setCompareRightId}
                ].map(side=><label key={side.label} className="text-sm min-w-0 font-semibold">{side.label}
                  <select className="block mt-1 w-full bg-surface text-ink rounded-xl border border-line px-1 h-10 text-xs font-normal"
                    value={side.entry.id} onChange={e=>side.set(e.target.value)}>
                    {photos.map((photo,i)=><option key={photo.id} value={photo.id}
                      disabled={side.label===labels[4] ? i<=photos.indexOf(rightEntry) : i>=photos.indexOf(leftEntry)}>
                      {photoDate(photo)} · {photos.length-i}
                    </option>)}
                  </select>
                </label>)}
              </div>
              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-subtle focus-within:ring-2 focus-within:ring-brand" dir="ltr">
                <img src={rightEntry.photoUrl} alt="After" className="w-full h-full object-contain" />
                <div className="absolute inset-0 bg-subtle" style={{clipPath:'inset(0 '+(100-reveal)+'% 0 0)'}}>
                  <img src={leftEntry.photoUrl} alt="Before" className="w-full h-full object-contain" />
                </div>
                <span style={{left:reveal+'%'}} className="absolute top-0 bottom-0 border-l-2 border-white drop-shadow">
                  <ArrowLeftRight size={32} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface text-brand p-1.5 rounded-full"/>
                </span>
                <input type="range" min="0" max="100" value={reveal} aria-label={c.gettingBetter}
                  onChange={e=>setReveal(Number(e.target.value))}
                  className="absolute inset-0 h-full w-full opacity-0 cursor-ew-resize" />
              </div>
              <p className="text-xs text-ink-2">{labels[6]}</p>
            </section>
          )}

          {/* Add a follow-up */}
          <section className={`${card} space-y-3`}>
            <h2 className="text-base font-bold text-ink">{c.addFollowUp}</h2>
            <div className="flex flex-wrap gap-2">
              {labels.slice(0,3).map(label=>
                <button key={label} type="button" aria-pressed={condition===label}
                  onClick={()=>setCondition(condition===label?'':label)}
                  className="flex-1 rounded-xl border border-line text-sm px-2 min-h-11 font-semibold aria-pressed:bg-brand aria-pressed:text-white">{label}</button>)}
            </div>
            <label className="block text-sm font-semibold">{labels[3]}
              <input type="text" value={treatment} onChange={e=>setTreatment(e.target.value)}
                className="mt-2 block w-full h-11 px-3 border border-line bg-surface text-ink font-normal rounded-xl" />
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const ticket = ++version.current;
                  setLoading(true);
                  readPhoto(file, url => {
                    if (ticket===version.current) { setPhoto(url); setLoading(false); }
                  });
                }
                e.target.value = '';
              }}
            />
            <div className="flex gap-3 items-start">
              {photo ? (
                <div className="relative shrink-0">
                  <img src={photo} alt={c.newFollowUp} className="w-20 h-20 rounded-xl object-cover border border-line" />
                  <button type="button" onClick={() => setPhoto('')} aria-label={c.removePhoto} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-ink text-white flex items-center justify-center">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} className="w-20 h-20 shrink-0 rounded-xl border border-dashed border-line-strong flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-ink-2 hover:border-brand/40">
                  <Camera className="w-5 h-5" />
                  {c.photo}
                </button>
              )}
              <textarea
                rows={3}
                placeholder={c.notePlaceholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="flex-1 min-w-0 rounded-xl border border-line bg-surface p-3 text-sm text-ink placeholder:text-ink-3 focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
              />
            </div>
            <button type="button" onClick={saveFollowUp} disabled={loading || (!photo && !note.trim() && !condition && !treatment.trim())} className={btnPrimary}>
              {c.saveFollowUp}
            </button>
          </section>

          {/* History */}
          {plantEntries.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-[13px] font-semibold text-ink-3 px-1">{c.history}</h2>
              {plantEntries.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-line bg-surface p-3 flex gap-3 items-center">
                  {entry.photoUrl ? (
                    <img src={entry.photoUrl} alt="" className="w-14 h-14 rounded-xl object-cover border border-line shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-subtle shrink-0" />
                  )}
                  <div className="min-w-0 flex-1 text-[13px]">
                    <p className="font-semibold text-ink">
                      {shortDate(entry.createdAt)}
                      {entry.assessmentLabel ? ` · ${entry.assessmentLabel}` : ''}
                    </p>
                    {entry.treatment && <p className="text-ink break-words">{labels[3]} · {entry.treatment}</p>}
                    {entry.notes && <p className="text-ink-2 break-words">{entry.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(c.deleteEntryConfirm)) onDeleteEntry(entry.id);
                    }}
                    aria-label={c.deleteEntryLong}
                    title={c.deleteEntry}
                    className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-ink-3 hover:text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
};
