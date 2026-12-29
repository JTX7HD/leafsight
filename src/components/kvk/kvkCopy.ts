/** Words for the "Nearest KVK" screen in English, Hindi and Malayalam; other languages fall back to English. */
import type { Locale } from '../../i18n/types';
import type { LocationError } from '../../utils/location';
import type { KvkPrecision } from '../../services/kvk/kvkService';

export interface KvkCopy {
  menu: string;
  title: string;
  subtitle: string;
  cardTitle: string;
  cardBody: string;
  open: string;
  useLocation: string;
  locating: string;
  orState: string;
  chooseState: string;
  nearest: string;
  inState: (state: string, n: number) => string;
  about: (km: string) => string;
  directions: string;
  precision: Record<KvkPrecision, string>;
  errors: Record<LocationError, string>;
  loadFailed: string;
  retry: string;
  mapFailed: string;
  you: string;
  beforeTitle: string;
  before: string;
  callLabel: string;
  privacy: string;
  source: string;
}

const EN: KvkCopy = {
  menu: 'Nearest KVK',
  title: 'Nearest KVK',
  subtitle: 'A Krishi Vigyan Kendra (KVK) is a farm science centre where experts can look at your plant.',
  cardTitle: 'Find your nearest KVK',
  cardBody: 'Show an expert the leaf before you spend money on treatment.',
  open: 'Find a KVK',
  useLocation: 'Use my location',
  locating: 'Finding you…',
  orState: 'Or choose your state',
  chooseState: 'Choose a state',
  nearest: 'Closest to you',
  inState: (state, n) => `${state}: ${n} listed`,
  about: (km) => `about ${km} km`,
  directions: 'Search in Google Maps',
  precision: {
    exact: 'Exact spot on the map',
    pin: 'Approximate: PIN code area',
    district: 'Approximate: district only',
    none: 'Not on the map',
  },
  errors: {
    denied: 'Location was not allowed. You can choose your state instead.',
    failed: 'Could not find your location. Try again, or choose your state.',
    unsupported: 'This device cannot share its location. Choose your state instead.',
  },
  loadFailed: 'The KVK list did not load. Check your internet and try again.',
  retry: 'Try again',
  mapFailed: 'The map needs internet. The list still works.',
  you: 'You are about here',
  beforeTitle: 'Check before you travel',
  before: 'Most map positions are approximate, distances are in a straight line, and addresses can be out of date. For help by phone, call the free Kisan Call Centre.',
  callLabel: 'Call 1800-180-1551',
  privacy: 'Your location is rounded to about 1 km and saved only on this device. The map pictures come from OpenStreetMap, so its servers can see which area you look at.',
  source: 'Addresses: ICAR list of KVKs, read December 2026. New centres may be missing.',
};

const COPY: Partial<Record<Locale, KvkCopy>> = {
  en: EN,
  hi: {
    menu: 'नज़दीकी KVK',
    title: 'नज़दीकी KVK',
    subtitle: 'कृषि विज्ञान केंद्र (KVK) में विशेषज्ञ आपके पौधे को देखकर सलाह दे सकते हैं।',
    cardTitle: 'अपना नज़दीकी KVK खोजें',
    cardBody: 'इलाज पर पैसा खर्च करने से पहले पत्ती किसी विशेषज्ञ को दिखाएँ।',
    open: 'KVK खोजें',
    useLocation: 'मेरी लोकेशन से खोजें',
    locating: 'लोकेशन ढूँढ रहे हैं…',
    orState: 'या अपना राज्य चुनें',
    chooseState: 'राज्य चुनें',
    nearest: 'आपके सबसे पास',
    inState: (state, n) => `${state}: सूची में ${n}`,
    about: (km) => `लगभग ${km} किमी`,
    directions: 'Google Maps में खोजें',
    precision: {
      exact: 'नक्शे पर सही जगह',
      pin: 'अनुमानित: पिन कोड का इलाका',
      district: 'अनुमानित: सिर्फ़ ज़िला',
      none: 'नक्शे पर नहीं है',
    },
    errors: {
      denied: 'लोकेशन की अनुमति नहीं मिली। आप अपना राज्य चुन सकते हैं।',
      failed: 'आपकी लोकेशन नहीं मिली। फिर कोशिश करें या अपना राज्य चुनें।',
      unsupported: 'यह डिवाइस लोकेशन नहीं बता सकता। अपना राज्य चुनें।',
    },
    loadFailed: 'KVK की सूची नहीं खुली। इंटरनेट जाँचें और फिर कोशिश करें।',
    retry: 'फिर कोशिश करें',
    mapFailed: 'नक्शे के लिए इंटरनेट चाहिए। सूची फिर भी काम करती है।',
    you: 'आप लगभग यहाँ हैं',
    beforeTitle: 'जाने से पहले पता कर लें',
    before: 'नक्शे पर ज़्यादातर जगहें अनुमानित हैं, दूरी सीधी रेखा में है, और पते पुराने हो सकते हैं। फ़ोन पर मदद के लिए मुफ़्त किसान कॉल सेंटर पर कॉल करें।',
    callLabel: '1800-180-1551 पर कॉल करें',
    privacy: 'आपकी लोकेशन लगभग 1 किमी तक गोल करके सिर्फ़ इसी डिवाइस पर रखी जाती है। नक्शे की तस्वीरें OpenStreetMap से आती हैं, इसलिए उसके सर्वर देख सकते हैं कि आप कौन-सा इलाका देख रहे हैं।',
    source: 'पते: ICAR की KVK सूची, दिसंबर 2026 में देखी गई। नए केंद्र छूट सकते हैं।',
  },
  ml: {
    menu: 'അടുത്തുള്ള KVK',
    title: 'അടുത്തുള്ള KVK',
    subtitle: 'കൃഷി വിജ്ഞാന കേന്ദ്രത്തിൽ (KVK) വിദഗ്ധർക്ക് നിങ്ങളുടെ ചെടി നോക്കി ഉപദേശം നൽകാനാകും.',
    cardTitle: 'അടുത്തുള്ള KVK കണ്ടെത്തുക',
    cardBody: 'ചികിത്സയ്ക്ക് പണം ചെലവാക്കും മുമ്പ് ഇല ഒരു വിദഗ്ധനെ കാണിക്കുക.',
    open: 'KVK കണ്ടെത്തുക',
    useLocation: 'എന്റെ ലൊക്കേഷൻ ഉപയോഗിക്കുക',
    locating: 'ലൊക്കേഷൻ കണ്ടെത്തുന്നു…',
    orState: 'അല്ലെങ്കിൽ സംസ്ഥാനം തിരഞ്ഞെടുക്കുക',
    chooseState: 'സംസ്ഥാനം തിരഞ്ഞെടുക്കുക',
    nearest: 'നിങ്ങൾക്ക് ഏറ്റവും അടുത്ത്',
    inState: (state, n) => `${state}: പട്ടികയിൽ ${n}`,
    about: (km) => `ഏകദേശം ${km} കി.മീ.`,
    directions: 'Google Maps-ൽ തിരയുക',
    precision: {
      exact: 'മാപ്പിലെ കൃത്യമായ സ്ഥലം',
      pin: 'ഏകദേശം: പിൻ കോഡ് പ്രദേശം',
      district: 'ഏകദേശം: ജില്ല മാത്രം',
      none: 'മാപ്പിൽ ഇല്ല',
    },
    errors: {
      denied: 'ലൊക്കേഷൻ അനുവദിച്ചില്ല. പകരം സംസ്ഥാനം തിരഞ്ഞെടുക്കാം.',
      failed: 'ലൊക്കേഷൻ കണ്ടെത്താനായില്ല. വീണ്ടും ശ്രമിക്കുക, അല്ലെങ്കിൽ സംസ്ഥാനം തിരഞ്ഞെടുക്കുക.',
      unsupported: 'ഈ ഉപകരണത്തിന് ലൊക്കേഷൻ നൽകാൻ കഴിയില്ല. സംസ്ഥാനം തിരഞ്ഞെടുക്കുക.',
    },
    loadFailed: 'KVK പട്ടിക ലഭിച്ചില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.',
    retry: 'വീണ്ടും ശ്രമിക്കുക',
    mapFailed: 'മാപ്പിന് ഇന്റർനെറ്റ് വേണം. പട്ടിക എന്നാലും പ്രവർത്തിക്കും.',
    you: 'നിങ്ങൾ ഏകദേശം ഇവിടെയാണ്',
    beforeTitle: 'പോകുന്നതിന് മുമ്പ് ഉറപ്പാക്കുക',
    before: 'മാപ്പിലെ മിക്ക സ്ഥാനങ്ങളും ഏകദേശമാണ്, ദൂരം നേർരേഖയിലാണ്, വിലാസങ്ങൾ പഴയതാകാം. ഫോണിൽ സഹായത്തിന് സൗജന്യ കിസാൻ കോൾ സെന്ററിൽ വിളിക്കുക.',
    callLabel: '1800-180-1551 വിളിക്കുക',
    privacy: 'നിങ്ങളുടെ ലൊക്കേഷൻ ഏകദേശം 1 കി.മീ. കൃത്യതയിൽ ഈ ഉപകരണത്തിൽ മാത്രം സൂക്ഷിക്കുന്നു. മാപ്പ് ചിത്രങ്ങൾ OpenStreetMap-ൽ നിന്നാണ്; നിങ്ങൾ നോക്കുന്ന പ്രദേശം അവരുടെ സെർവറുകൾക്ക് കാണാം.',
    source: 'വിലാസങ്ങൾ: ICAR-ന്റെ KVK പട്ടിക, 2026 ഡിസംബറിൽ നോക്കിയത്. പുതിയ കേന്ദ്രങ്ങൾ വിട്ടുപോയിരിക്കാം.',
  },
};

export const getKvkCopy = (locale: Locale): KvkCopy => COPY[locale] ?? EN;
