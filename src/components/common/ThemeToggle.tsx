import { Moon, Sun } from 'lucide-react';
import { useTranslation } from '../../i18n/i18nContext';
import type { Locale } from '../../i18n/types';
import { toggleTheme, useTheme } from '../../utils/theme';

const LABELS: Partial<Record<Locale, [toDark: string, toLight: string]>> = {
  en: ['Switch to dark mode', 'Switch to light mode'],
  hi: ['डार्क मोड चालू करें', 'लाइट मोड चालू करें'],
  ml: ['ഡാർക്ക് മോഡിലേക്ക് മാറ്റുക', 'ലൈറ്റ് മോഡിലേക്ക് മാറ്റുക'],
};

export function ThemeToggle({ className }: { className?: string }) {
  const { locale } = useTranslation();
  const theme = useTheme();
  const label = (LABELS[locale] ?? LABELS.en!)[theme === 'dark' ? 1 : 0];
  return (
    <button type="button" onClick={toggleTheme} aria-label={label} title={label} className={className}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
