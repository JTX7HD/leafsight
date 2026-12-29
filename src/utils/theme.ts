/**
 * Light and dark mode. Follows the phone's own setting until the person taps the button, then remembers their choice
 * on this device. index.html applies it before the first paint (same key and colours), so the page never flashes.
 */
import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'leafsight-theme';
const BAR = { light: '#f6f6f2', dark: '#0f1512' };
const system = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

function chosen(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

const current = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme]);
  listeners.forEach((l) => l());
}

system.addEventListener('change', (e) => {
  if (!chosen()) apply(e.matches ? 'dark' : 'light');
});

export function toggleTheme() {
  const next: Theme = current() === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // private mode: lasts until the page closes
  }
  apply(next);
}

export const useTheme = (): Theme =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, current);
