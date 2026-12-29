/**
 * Every word on the homepage. English lives here; Malayalam and Hindi are in homeTranslations.ts, and any other
 * language falls back to English. The 3D leaf reads the page's layout, not its words, so text can change freely.
 */
import type { CropId } from '../../models/types';
import type { Locale } from '../../i18n/types';
import { DISEASES_KNOWLEDGE_BASE } from '../../data/diseasesData';
import type { ScanClass, TestKey } from './homeContent';
import { SCAN } from './homeContent';
import { HOME_HI, HOME_ML } from './homeTranslations';

export interface HomeCopy {
  nav: { how: string; crops: string; accuracy: string; advice: string; main: string };
  hero: {
    title: string;
    /** Text before, inside and after the bold answer. */
    intro: [before: string, answer: string, after: string];
    scan: string;
    seeHow: string;
    leafAlt: string;
    lens: string;
    showWhole: string;
    backToLens: string;
  };
  walk: { title: string; steps: { title: string; text: string; tech: string }[]; tryLeaf: string; leafTag: string; peakTag: string };
  classes: Record<ScanClass, string>;
  crops: {
    title: string;
    lead: string;
    recognises: string;
    thisLeaf: string;
    sure: (percent: string) => string;
    names: Record<CropId, string>;
    found: Record<CropId, string>;
    knows: Record<CropId, string>;
    chilliWarning: string;
  };
  accuracy: {
    title: string;
    lead: string;
    score: (right: string, total: string) => string;
    tests: Record<TestKey, string>;
    notes: Record<CropId, string>;
    foot: string;
    details: string;
  };
  advice: { title: string; lead: string; now: string; lookFor: string; steps: string[]; signs: string[]; checked: (source: string) => [before: string, after: string] };
  language: { title: string; lead: string };
  more: { title: string; items: Record<'kvk' | 'offline' | 'diary' | 'agrichat', { title: string; text: string }>; honest: string };
  end: { title: string; install: string; openApp: string; iosHint: string };
  footer: { project: string; photos: string };
}

const advice = DISEASES_KNOWLEDGE_BASE['potato-early-blight'];

const EN: HomeCopy = {
  nav: { how: 'How it works', crops: 'Crops', accuracy: 'Accuracy', advice: 'Advice', main: 'Main' },
  hero: {
    title: 'What’s wrong with this leaf?',
    intro: [
      'LeafSight looked at this photo and answered ',
      `early blight, ${SCAN.confidence} sure`,
      '. Take a photo of your own leaf and it will tell you what it sees, and what to do about it.',
    ],
    scan: 'Scan a leaf',
    seeHow: 'See how it works',
    leafAlt: 'A potato leaf with brown spots and yellow patches',
    lens: 'Move the lens to see what the AI looked at. Brighter spots counted more.',
    showWhole: 'Show the whole leaf',
    backToLens: 'Back to the lens',
  },
  walk: {
    title: 'What happens to your photo',
    steps: [
      {
        title: 'It finds the leaf',
        text: 'Blurry or dark photos are sent back first. Then the app looks for a leaf and ignores photos that don’t have one.',
        tech: `YOLO11n found this leaf with ${SCAN.leafConfidence} confidence.`,
      },
      {
        title: 'It separates leaf from soil',
        text: 'The leaf is outlined so you can check that the app is looking at the right thing.',
        tech: 'The white line is the outline MobileSAM drew on this photo.',
      },
      {
        title: 'It names the disease',
        text: 'The photo is compared with every condition the app knows for that crop. If two are too close to call, it tells you so.',
        tech: 'MobileNetV3 reads the photo as 224 × 224 dots. Here those 50,176 dots are stacked by how sure it was.',
      },
      {
        title: 'It shows its reasons',
        text: 'The bright areas pushed the answer the most. If they sit on the damage, trust it more. If they sit on the soil, take another photo.',
        tech: 'Grad-CAM heatmap from the same scan.',
      },
    ],
    tryLeaf: 'Scan this same leaf',
    leafTag: `Leaf, ${SCAN.leafConfidence}`,
    peakTag: 'This spot counted most',
  },
  classes: { early: 'Early blight', healthy: 'Healthy', late: 'Late blight' },
  crops: {
    title: 'Five crops it knows',
    lead: 'Each photo below was scanned by LeafSight, and this is what it answered. Choose a crop to scan your own.',
    recognises: 'Recognises',
    thisLeaf: 'This leaf',
    sure: (p) => `${p} sure`,
    names: { tomato: 'Tomato', potato: 'Potato', banana: 'Banana', chilli: 'Chilli', maize: 'Maize' },
    found: { tomato: 'Early blight', potato: 'Early blight', banana: 'Black sigatoka', chilli: 'Powdery mildew', maize: 'Common rust' },
    knows: {
      tomato: 'Bacterial spot, early and late blight, leaf mold, septoria, target spot, spider mites, leaf curl and mosaic viruses',
      potato: 'Early blight and late blight',
      banana: 'Black sigatoka and Panama wilt',
      chilli: 'Leaf curl virus, powdery mildew, anthracnose, cercospora, bacterial spot and nutrient deficiency',
      maize: 'Common rust, northern leaf blight, gray leaf spot, lethal necrosis and streak virus',
    },
    chilliWarning: 'Less reliable: it was right on 31 of 81 test photos. Please double-check with an expert.',
  },
  accuracy: {
    title: 'How accurate is it?',
    lead: 'We gave it photos with known answers and counted how many it got right. Here are the counts, including the weak ones.',
    score: (right, total) => `${right} of ${total}`,
    tests: {
      tomatoField: 'field photos from the web (PlantDoc)',
      tomatoPakistan: 'field photos from Pakistan',
      potatoTanzania: 'farm photos from Tanzania',
      potatoPlantdoc: 'blight photos from the web (PlantDoc)',
      bananaTanzania: 'farm photos from Tanzania',
      maizeChina: 'field photos of two diseases from China',
      chilliMixed: 'photos from five public collections',
    },
    notes: {
      tomato: 'Clear photos on a plain background are much easier: 84 of 84. Labels on the Pakistan photos were not checked by an expert.',
      potato: 'It learned from other photos of the same Tanzania farms, so that test is the easier one. It can mix up early and late blight.',
      banana: 'This looks great, but it learned from the same farms and phones. It has not been tested anywhere else.',
      maize: 'Only common rust and northern leaf blight had independent photos. The other answers are less proven.',
      chilli: 'The weakest crop. Half of its wrong answers still looked very sure, so always double-check chilli.',
    },
    foot: 'A clear, close photo of one leaf in daylight gives it the best chance. Your own field may do better or worse than these tests.',
    details: 'Read the full test reports',
  },
  advice: {
    title: 'Then it tells you what to do',
    lead: 'This is the advice that comes with the potato leaf above.',
    now: 'Do this now',
    lookFor: 'Look for',
    steps: advice.generalManagement,
    signs: advice.commonSymptoms,
    checked: () => ['Checked against ', '.'],
  },
  language: { title: 'Use it in your language', lead: 'Tap a language to switch the app’s menus and buttons.' },
  more: {
    title: 'After the scan',
    items: {
      kvk: { title: 'Find your nearest KVK', text: 'See farm science centres near you on a map, and show an expert the leaf.' },
      offline: { title: 'Work without signal', text: 'Download a crop once and scan it in the field with no internet.' },
      diary: { title: 'Keep a plant diary', text: 'Follow a plant from the first spot, with reminders to check it again.' },
      agrichat: { title: 'Ask AgriChat', text: 'Ask follow-up questions about the result in plain words.' },
    },
    honest: 'LeafSight is a second opinion, not a final diagnosis. It can be wrong, more often on messy field photos than on clear ones. Check with your agriculture officer before you spray.',
  },
  end: {
    title: 'Got a leaf that worries you?',
    install: 'Install the app',
    openApp: 'Open the app',
    iosHint: 'On iPhone or iPad: tap the Share button, then “Add to Home Screen”.',
  },
  footer: {
    project: 'Final-year project, Department of Computer Science and Engineering, Amal Jyothi College of Engineering, 2026.',
    photos: 'Leaf photos: Tanzania farm photos (Zenodo 8286529), Tanzania banana photos (Harvard Dataverse LQUWXW), PlantDoc, Project-AgML, and the Chilli Leaf Disease Classification Dataset (Mendeley).',
  },
};

const COPY: Partial<Record<Locale, HomeCopy>> = { en: EN, ml: HOME_ML, hi: HOME_HI };

/** `lang` is the language the words are really in, so screen readers and fonts match the fallback too. */
export function getHomeCopy(locale: Locale): { h: HomeCopy; lang: Locale } {
  const h = COPY[locale];
  return h ? { h, lang: locale } : { h: EN, lang: 'en' };
}
