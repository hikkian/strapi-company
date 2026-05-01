import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getLocales } from '../lib/api';

const FALLBACK_LOCALES = ['en', 'ru'];
const DEFAULT_LOCALE = 'en';
const STORAGE_KEY = 'company-locale';

function getStoredLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? stored.toLowerCase() : '';
  } catch {
    return '';
  }
}

function getPreferredLocale(availableLocales = FALLBACK_LOCALES, currentLocale = '') {
  const stored = getStoredLocale();
  if (stored && availableLocales.includes(stored)) return stored;

  if (currentLocale && availableLocales.includes(currentLocale)) return currentLocale;

  // Try browser language
  const browserLang = navigator.language?.slice(0, 2);
  if (browserLang && availableLocales.includes(browserLang)) return browserLang;

  if (availableLocales.includes(DEFAULT_LOCALE)) return DEFAULT_LOCALE;
  return availableLocales[0] || DEFAULT_LOCALE;
}

const LocaleContext = createContext({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  supportedLocales: FALLBACK_LOCALES,
});

export function LocaleProvider({ children }) {
  const [supportedLocales, setSupportedLocales] = useState(FALLBACK_LOCALES);
  const [locale, setLocaleState] = useState(() => getStoredLocale() || getPreferredLocale(FALLBACK_LOCALES));

  useEffect(() => {
    let isMounted = true;

    async function loadLocales() {
      try {
        const locales = await getLocales();
        if (!isMounted || !Array.isArray(locales) || locales.length === 0) return;

        setSupportedLocales(locales);
        setLocaleState((prevLocale) => {
          return getPreferredLocale(locales, prevLocale);
        });
      } catch {
      }
    }

    loadLocales();
    const intervalId = setInterval(loadLocales, 60000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  const setLocale = useCallback((newLocale) => {
    if (!supportedLocales.includes(newLocale)) return;
    setLocaleState(newLocale);
    try {
      localStorage.setItem(STORAGE_KEY, newLocale);
    } catch {}
  }, [supportedLocales]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, supportedLocales }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
