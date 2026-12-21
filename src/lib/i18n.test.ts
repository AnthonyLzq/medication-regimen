import { describe, expect, it } from 'vitest';
import { localeFromPath, LOCALES, MESSAGES, pathForLocale } from './i18n';

describe('locale routing', () => {
  it('uses English on the base route', () => {
    expect(pathForLocale('en')).toBe('/');
    expect(localeFromPath('/')).toBe('en');
  });

  it('sub-routes the other languages', () => {
    expect(pathForLocale('es')).toBe('/es/');
    expect(pathForLocale('pt')).toBe('/pt/');
    expect(localeFromPath('/es/')).toBe('es');
    expect(localeFromPath('/pt')).toBe('pt');
  });

  it('falls back to English for unknown segments', () => {
    expect(localeFromPath('/fr')).toBe('en');
    expect(localeFromPath('/foo/bar')).toBe('en');
  });
});

describe('MESSAGES', () => {
  it('has a complete dictionary for every locale', () => {
    for (const locale of LOCALES) {
      const messages = MESSAGES[locale];
      expect(messages.gantt.titlePrefix.length).toBeGreaterThan(0);
      expect(messages.gantt.sections.morning.length).toBeGreaterThan(0);
      expect(messages.table.invalidHours.length).toBeGreaterThan(0);
      expect(messages.preview.download.length).toBeGreaterThan(0);
    }
  });
});
