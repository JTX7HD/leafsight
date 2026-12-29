/**
 * The "less reliable" warning for chilli. One place, so the result card, PDF report, shared message and homepage agree.
 * Numbers: docs/AUDIT_MOBILE_CHATBOT_MODELS_2026-12-03.md, section 4.2 (31 of 81 right; 25 of the 50 wrong answers above 90%).
 */
import type { Locale } from '../i18n/types';

export interface ChilliNote { title: string; body: string }

const EN: ChilliNote = {
  title: 'Chilli results are less reliable. Please double-check.',
  body: 'In our own check the chilli model was right on only 31 of 81 photos, and half of its wrong answers still looked very sure (above 90%). Ask your local agriculture officer (KVK) before you buy or spray anything.',
};

const COPY: Partial<Record<Locale, ChilliNote>> = {
  en: EN,
  hi: {
    title: 'मिर्च के नतीजे कम भरोसेमंद हैं। कृपया दोबारा जाँच करवाएँ।',
    body: 'हमारी अपनी जाँच में मिर्च का मॉडल 81 में से सिर्फ़ 31 फ़ोटो पर सही था, और उसके आधे गलत जवाब भी बहुत पक्के (90% से ऊपर) दिखे। कुछ भी खरीदने या छिड़कने से पहले अपने कृषि अधिकारी (KVK) से पूछें।',
  },
  ml: {
    title: 'മുളകിന്റെ ഫലങ്ങൾക്ക് വിശ്വാസ്യത കുറവാണ്. ദയവായി വീണ്ടും ഉറപ്പാക്കുക.',
    body: 'ഞങ്ങളുടെ പരിശോധനയിൽ മുളകിന്റെ മോഡൽ 81 ഫോട്ടോകളിൽ 31 എണ്ണത്തിൽ മാത്രമാണ് ശരിയായത്. തെറ്റായ ഉത്തരങ്ങളിൽ പകുതിയും 90 ശതമാനത്തിലധികം ഉറപ്പോടെയാണ് കാണിച്ചത്. എന്തെങ്കിലും വാങ്ങുകയോ തളിക്കുകയോ ചെയ്യുന്നതിന് മുമ്പ് കൃഷി ഓഫീസറോട് (KVK) ചോദിക്കുക.',
  },
};

export const getChilliNote = (locale: Locale): ChilliNote => COPY[locale] ?? EN;
