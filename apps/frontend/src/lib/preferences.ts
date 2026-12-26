'use client';

import { useEffect, useState } from 'react';

export type StoreTheme = 'sage' | 'sand' | 'mocha' | 'dark';
export type StoreLang = 'en' | 'ar';

const THEME_KEY = 'shehab_store_theme';
const LANG_KEY = 'shehab_store_lang';

export function normalizeTheme(raw: string | null): StoreTheme {
  if (raw === 'sand' || raw === 'mocha' || raw === 'dark' || raw === 'sage') {
    return raw;
  }
  return 'sage';
}

export function readStoredTheme(): StoreTheme {
  if (typeof window === 'undefined') return 'sage';
  try {
    return normalizeTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return 'sage';
  }
}

export function readStoredLang(): StoreLang {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function applyPreferencesToDom(theme: StoreTheme, lang: StoreLang) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', theme);
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export function setStoreTheme(theme: StoreTheme) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(THEME_KEY, theme);
  applyPreferencesToDom(theme, readStoredLang());
  window.dispatchEvent(new Event('shehab-prefs-changed'));
}

export function setStoreLang(lang: StoreLang) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LANG_KEY, lang);
  applyPreferencesToDom(readStoredTheme(), lang);
  window.dispatchEvent(new Event('shehab-prefs-changed'));
}

export function useStorePreferences(): {
  theme: StoreTheme;
  lang: StoreLang;
  isAr: boolean;
  isDark: boolean;
  setTheme: (theme: StoreTheme) => void;
  toggleTheme: () => void;
  toggleLang: () => void;
} {
  const [theme, setThemeState] = useState<StoreTheme>('sage');
  const [lang, setLang] = useState<StoreLang>('en');

  useEffect(() => {
    const sync = () => {
      const t = readStoredTheme();
      const l = readStoredLang();
      setThemeState(t);
      setLang(l);
      applyPreferencesToDom(t, l);
    };
    sync();
    window.addEventListener('shehab-prefs-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('shehab-prefs-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    theme,
    lang,
    isAr: lang === 'ar',
    isDark: theme === 'dark',
    setTheme: (next: StoreTheme) => setStoreTheme(next),
    toggleTheme: () => setStoreTheme(theme === 'dark' ? 'sage' : 'dark'),
    toggleLang: () => setStoreLang(lang === 'ar' ? 'en' : 'ar'),
  };
}
