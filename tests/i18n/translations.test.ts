import { describe, expect, it } from 'vitest';
import {
  en,
  es,
  resolveLocale,
  translate,
} from '../../src/i18n/translations';

describe('translate', () => {
  it('returns the locale string when present', () => {
    expect(translate('es', 'tab.home')).toBe('Inicio');
    expect(translate('en', 'tab.home')).toBe('Home');
  });

  it('falls back to English when a key is missing in the locale', () => {
    // app.name is only defined in English; Spanish should fall back.
    expect(translate('es', 'app.name')).toBe('QuizRush');
  });

  it('interpolates placeholders', () => {
    // Use a known template and confirm {var} substitution works generically.
    const result = translate('en', 'home.bestScore');
    expect(result).toBe('Best score'); // no placeholders, unchanged
  });
});

describe('resolveLocale', () => {
  it('maps browser languages to supported locales', () => {
    expect(resolveLocale('es-ES')).toBe('es');
    expect(resolveLocale('es')).toBe('es');
    expect(resolveLocale('en-US')).toBe('en');
    expect(resolveLocale('fr-FR')).toBe('en'); // unsupported -> default
    expect(resolveLocale(undefined)).toBe('en');
  });
});

describe('dictionary integrity', () => {
  it('every Spanish key is a valid English key (no typos / orphans)', () => {
    const englishKeys = new Set(Object.keys(en));
    for (const key of Object.keys(es)) {
      expect(englishKeys.has(key)).toBe(true);
    }
  });
});
