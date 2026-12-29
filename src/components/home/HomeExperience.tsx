/**
 * LeafSight homepage: one real scan, told by one leaf.
 *
 * The page is complete without WebGL (flat SVG leaf, lens and steps). When WebGL2 is there and the
 * visitor has not asked for less motion or less data, a lazily loaded 3D leaf takes over the same slots.
 * UI only: it never runs the models. Its buttons open the real screens.
 */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { Globe, TriangleAlert } from 'lucide-react';
import './home.css';
import { useTranslation } from '../../i18n/i18nContext';
import { DISEASES_KNOWLEDGE_BASE } from '../../data/diseasesData';
import { promptInstall, useInstallState } from '../../utils/installPrompt';
import type { CropId } from '../../models/types';
import { ThemeToggle } from '../common/ThemeToggle';
import { ACCURACY, HOME_CROPS, LEAF_EDGE, REPORTS_URL, SCAN } from './homeContent';
import { getHomeCopy, type HomeCopy } from './homeCopy';
import type { LeafEngine } from './leafEngine';

type HomeTarget = 'scan' | 'kvk' | 'offline' | 'diary' | 'agrichat';

interface HomeProps {
  setView: (view: HomeTarget) => void;
  onPickCrop: (crop: CropId) => void;
  onTryPhoto: (url: string, crop: CropId) => void;
}

const LENS = { x: 655, y: 545, r: 132 };
const WHOLE_LEAF_RADIUS = 1300;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function canUse3D(): boolean {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (reducedMotion() || saveData) return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/* ---------- hero leaf with the lens ---------- */
function HeroLeaf({ h, flat, onAll }: { h: HomeCopy['hero']; flat: boolean; onAll: (on: boolean) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const hole = useRef<SVGCircleElement>(null);
  const rim = useRef<SVGCircleElement>(null);
  const now = useRef({ ...LENS });
  const goal = useRef({ ...LENS });
  const raf = useRef(0);
  const [whole, setWhole] = useState(false);

  const draw = () => {
    for (const c of [hole.current, rim.current]) {
      c?.setAttribute('cx', String(now.current.x));
      c?.setAttribute('cy', String(now.current.y));
      c?.setAttribute('r', String(Math.max(0, now.current.r)));
    }
  };

  const chase = () => {
    cancelAnimationFrame(raf.current);
    const jump = reducedMotion();
    const tick = () => {
      const n = now.current;
      const g = goal.current;
      n.x += (g.x - n.x) * (jump ? 1 : 0.16);
      n.y += (g.y - n.y) * (jump ? 1 : 0.16);
      n.r += (g.r - n.r) * (jump ? 1 : 0.1);
      draw();
      if (Math.abs(g.x - n.x) + Math.abs(g.y - n.y) + Math.abs(g.r - n.r) > 0.4) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  // Flat version: the lens slides in once, then waits on the worst spot.
  useEffect(() => {
    if (!flat) return;
    if (reducedMotion()) {
      draw();
      return;
    }
    const start = performance.now() + 500;
    const slide = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - start) / 2200));
      const e = 1 - (1 - t) ** 4;
      now.current = { x: 190 + (LENS.x - 190) * e, y: 250 + (LENS.y - 250) * e * e, r: LENS.r * Math.min(1, e * 1.6) };
      draw();
      if (t < 1) raf.current = requestAnimationFrame(slide);
    };
    now.current.r = 0;
    draw();
    raf.current = requestAnimationFrame(slide);
    return () => cancelAnimationFrame(raf.current);
  }, [flat]);

  const follow = (e: PointerEvent) => {
    if (!flat || whole || !svg.current) return;
    const box = svg.current.getBoundingClientRect();
    goal.current = { x: ((e.clientX - box.left) / box.width) * 1000, y: ((e.clientY - box.top) / box.height) * 750, r: LENS.r };
    chase();
  };

  const toggle = () => {
    goal.current = whole ? { ...LENS } : { ...goal.current, r: WHOLE_LEAF_RADIUS };
    setWhole(!whole);
    onAll(!whole);
    if (flat) chase();
  };

  return (
    <div className="ls-leaf">
      <svg ref={svg} viewBox="0 0 1000 750" role="img" aria-label={h.leafAlt} onPointerMove={follow} onPointerDown={follow}>
        <defs>
          <clipPath id="ls-edge"><path d={LEAF_EDGE} /></clipPath>
          <clipPath id="ls-hole"><circle ref={hole} cx={LENS.x} cy={LENS.y} r="0" /></clipPath>
        </defs>
        <g clipPath="url(#ls-edge)">
          <image href={SCAN.photo} width="1000" height="750" />
          <g clipPath="url(#ls-hole)"><image href={SCAN.heat} width="1000" height="750" /></g>
          <circle ref={rim} className="ls-rim" cx={LENS.x} cy={LENS.y} r="0" />
        </g>
      </svg>
      <div className="ls-leafnote">
        <p>{h.lens}</p>
        <button type="button" aria-pressed={whole} onClick={toggle}>{whole ? h.backToLens : h.showWhole}</button>
      </div>
    </div>
  );
}

/* ---------- the four steps ---------- */
function Walkthrough({ h, onTry }: { h: HomeCopy; onTry: () => void }) {
  const steps = h.walk.steps;
  const [step, setStep] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) setStep(items.current.indexOf(e.target as HTMLLIElement));
      }),
      { rootMargin: '-55% 0px -40% 0px' },
    );
    items.current.forEach((li) => li && observer.observe(li));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="ls-walk" id="how">
      <h2>{h.walk.title}</h2>
      <div className="ls-walkgrid">
        <div className="ls-stage" data-step={step}>
          <div className="s-anchor" />
          <svg viewBox="0 0 1000 750" role="img" aria-label={steps[step].title}>
            <image href={SCAN.photo} width="1000" height="750" />
            <image className="s-heat" href={SCAN.heat} width="1000" height="750" />
            <path className="s-mask" fillRule="evenodd" d={`M0 0H1000V750H0Z${SCAN.mask}`} />
            <path className="s-line" d={SCAN.mask} pathLength="1" />
            <path className="s-box" d="M14 130V14H130M870 14H986V130M986 594V708H870M130 708H14V594" />
          </svg>
          <dl className="s-bars" aria-hidden={step < 2}>
            {SCAN.classes.map(([name, value]) => (
              <div key={name}>
                <dt>{h.classes[name]}</dt>
                <dd>{value}%</dd>
                <i style={{ '--v': value / 100 } as CSSProperties} />
              </div>
            ))}
          </dl>
        </div>
        <ol className="ls-steps">
          {steps.map((s, i) => (
            <li key={i} ref={(li) => { items.current[i] = li; }} className={i === step ? 'on' : ''}>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <p className="ls-tech">{s.tech}</p>
                {i === steps.length - 1 && <button type="button" className="ls-btn" onClick={onTry}>{h.walk.tryLeaf}</button>}
              </div>
            </li>
          ))}
        </ol>
      </div>
      {/* Labels the 3D leaf carries around; the same facts are in the list above. */}
      <div className="ls-tags" aria-hidden="true">
        <p data-tag>{h.walk.leafTag}</p>
        {SCAN.classes.map(([name, value]) => <p key={name} data-tag><b>{value}%</b>{h.classes[name]}</p>)}
        <p data-tag className="t-peak">{h.walk.peakTag}</p>
      </div>
    </section>
  );
}

const LogoMark = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 15C6.4 7.5 14.6 4.5 21 6.75C19.1 14.25 11.6 18.75 3 15Z" />
    <path d="M3 15L1.6 16.4" />
    <circle cx="12" cy="11.25" r="3.2" />
  </svg>
);

/* ---------- test results ---------- */
function Accuracy({ h }: { h: HomeCopy }) {
  const a = h.accuracy;
  return (
    <section className="ls-acc" id="accuracy">
      <h2>{a.title}</h2>
      <p className="ls-lead">{a.lead}</p>
      <ul>
        {ACCURACY.map(({ crop, tests }) => (
          <li key={crop}>
            <h3>{h.crops.names[crop]}</h3>
            <div className="ls-tests">
              {tests.map((t) => (
                <div key={t.key} className={t.right / t.total < 0.5 ? 'weak' : undefined}>
                  <p><b>{a.score(t.right.toLocaleString('en-IN'), t.total.toLocaleString('en-IN'))}</b> {a.tests[t.key]}</p>
                  <i aria-hidden="true" style={{ '--v': t.right / t.total } as CSSProperties} />
                </div>
              ))}
            </div>
            <p className="ls-accnote">{a.notes[crop]}</p>
          </li>
        ))}
      </ul>
      <p className="ls-accfoot">
        {a.foot} <a href={REPORTS_URL} target="_blank" rel="noreferrer">{a.details}</a>
      </p>
    </section>
  );
}

/* ---------- page ---------- */
export function HomeExperience({ setView, onPickCrop, onTryPhoto }: HomeProps) {
  const { locale, setLocale, supportedLanguages, currentLanguage } = useTranslation();
  const { h, lang } = getHomeCopy(locale);
  const secondName = (id: CropId) => (lang === 'en' ? getHomeCopy('ml').h : getHomeCopy('en').h).crops.names[id];
  const install = useInstallState();
  const [installHint, setInstallHint] = useState(false);
  const [use3D, setUse3D] = useState(canUse3D);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const engine = useRef<LeafEngine | null>(null);
  const source = DISEASES_KNOWLEDGE_BASE['potato-early-blight'].sources?.[0];

  useEffect(() => {
    if (!use3D || !layer.current || !root.current) return;
    let cancelled = false;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    layer.current.appendChild(canvas);
    const page = root.current;
    import('./leafEngine')
      .then(({ createLeafEngine }) => (cancelled ? null : createLeafEngine(canvas, page)))
      .then((e) => {
        if (cancelled) {
          e?.dispose();
          return;
        }
        engine.current = e;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setUse3D(false);
      });
    return () => {
      cancelled = true;
      engine.current?.dispose();
      engine.current = null;
      canvas.remove();
    };
  }, [use3D]);

  // The address bar holds the app's screen (#/scan), so section links scroll without touching it.
  const goTo = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  const onInstall = async () => {
    setInstallHint(false);
    if (install.kind === 'installed') return setView('scan');
    if (install.kind === 'available') {
      await promptInstall();
      return;
    }
    if (install.kind === 'ios') {
      setInstallHint(true);
      return;
    }
    setView('offline');
  };

  return (
    <div ref={root} lang={lang} dir="ltr" className={`ls${use3D ? ' is3d' : ''}${ready ? ' is-ready' : ''}`}>
      <div className="ls-gl" ref={layer} />

      <header className="ls-hero" id="top">
        <nav className="ls-nav" aria-label={h.nav.main}>
          <a className="ls-logo" href="#top" onClick={goTo('top')}><LogoMark />LeafSight</a>
          <a className="ls-navlink" href="#how" onClick={goTo('how')}>{h.nav.how}</a>
          <a className="ls-navlink" href="#crops" onClick={goTo('crops')}>{h.nav.crops}</a>
          <a className="ls-navlink" href="#accuracy" onClick={goTo('accuracy')}>{h.nav.accuracy}</a>
          <a className="ls-navlink" href="#advice" onClick={goTo('advice')}>{h.nav.advice}</a>
          <span className="ls-navend">
            <a className="ls-navlang" href="#languages" lang={locale} onClick={goTo('languages')}><Globe size={18} aria-hidden="true" />{currentLanguage.nativeName}</a>
            <ThemeToggle className="ls-theme" />
          </span>
        </nav>
        <HeroLeaf h={h.hero} flat={!use3D} onAll={(on) => engine.current?.showAll(on)} />
        <div className="ls-ask">
          <h1>{h.hero.title}</h1>
          <p>
            {h.hero.intro[0]}<strong>{h.hero.intro[1]}</strong>{h.hero.intro[2]}
          </p>
          <div className="ls-row">
            <button type="button" className="ls-btn" onClick={() => setView('scan')}>{h.hero.scan}</button>
            <a className="ls-text" href="#how" onClick={goTo('how')}>{h.hero.seeHow}</a>
          </div>
        </div>
      </header>

      <Walkthrough h={h} onTry={() => onTryPhoto(SCAN.scanUrl, SCAN.crop)} />

      <section className="ls-crops" id="crops">
        <h2>{h.crops.title}</h2>
        <p className="ls-lead">{h.crops.lead}</p>
        <ul>
          {HOME_CROPS.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onPickCrop(c.id)}>
                <span className="ls-cname">{h.crops.names[c.id]}<span lang={lang === 'en' ? 'ml' : 'en'}>{secondName(c.id)}</span></span>
                <span className="ls-cknows"><b>{h.crops.recognises}</b>{h.crops.knows[c.id]}</span>
                <span className="ls-cfound"><i>{h.crops.thisLeaf}</i><b>{h.crops.found[c.id]}</b>{h.crops.sure(c.sure)}</span>
                <img src={c.photo} alt={`${h.crops.names[c.id]}: ${h.crops.found[c.id]}`} width="240" height="240" loading="lazy" />
                {c.id === 'chilli' && <span className="ls-cwarn"><TriangleAlert size={20} aria-hidden="true" />{h.crops.chilliWarning}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Accuracy h={h} />

      <section className="ls-advice" id="advice">
        <h2>{h.advice.title}</h2>
        <p className="ls-lead">{h.advice.lead}</p>
        <div className="ls-cols">
          <div>
            <h3>{h.advice.now}</h3>
            <ul>{h.advice.steps.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div>
            <h3>{h.advice.lookFor}</h3>
            <ul>{h.advice.signs.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
        {source && (
          <p className="ls-src">{h.advice.checked(source.publisher)[0]}<a href={source.url} target="_blank" rel="noreferrer">{source.publisher}</a>{h.advice.checked(source.publisher)[1]}</p>
        )}
      </section>

      <section className="ls-lang" id="languages">
        <h2>{h.language.title}</h2>
        <p className="ls-lead">{h.language.lead}</p>
        <ul>
          {supportedLanguages.map((l) => (
            <li key={l.code}>
              <button type="button" lang={l.code} dir={l.dir} title={l.name} aria-label={l.name} aria-pressed={locale === l.code} onClick={() => setLocale(l.code)}>
                {l.nativeName}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="ls-more">
        <h2>{h.more.title}</h2>
        <dl>
          {(['kvk', 'offline', 'diary', 'agrichat'] as const).map((id) => (
            <div key={id}>
              <dt><button type="button" onClick={() => setView(id)}>{h.more.items[id].title}</button></dt>
              <dd>{h.more.items[id].text}</dd>
            </div>
          ))}
        </dl>
        <p className="ls-honest">{h.more.honest}</p>
      </section>

      <section className="ls-end">
        <svg className="ls-endleaf" viewBox="0 0 1000 750" aria-hidden="true">
          <clipPath id="ls-edge2"><path d={LEAF_EDGE} /></clipPath>
          <image href={SCAN.heat} width="1000" height="750" clipPath="url(#ls-edge2)" />
        </svg>
        <h2>{h.end.title}</h2>
        <div className="ls-row">
          <button type="button" className="ls-btn" onClick={() => setView('scan')}>{h.hero.scan}</button>
          <button type="button" className="ls-text" onClick={onInstall}>{install.kind === 'installed' ? h.end.openApp : h.end.install}</button>
        </div>
        {installHint && <p role="status">{h.end.iosHint}</p>}
        <footer>
          <p>{h.footer.project}</p>
          <p>{h.footer.photos}</p>
        </footer>
      </section>
    </div>
  );
}
