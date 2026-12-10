import React, { createContext, useContext, useMemo } from 'react';
import { useQuiz } from '../context/QuizContext';
import {
  type Locale,
  type TranslationKey,
  resolveLocale,
  translate,
} from './translations';

interface I18nContextValue {
  locale: Locale;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

/**
 * Provides the active locale (derived from Settings, where 'auto' follows the
 * device language) and a `t()` translator. Must sit inside QuizProvider.
 */
export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { settings } = useQuiz();

  const locale: Locale = useMemo(() => {
    if (settings.locale === 'auto') {
      return resolveLocale(
        typeof navigator !== 'undefined' ? navigator.language : 'en',
      );
    }
    return settings.locale;
  }, [settings.locale]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      t: (key, vars) => translate(locale, key, vars),
    }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within an I18nProvider');
  return ctx;
}
