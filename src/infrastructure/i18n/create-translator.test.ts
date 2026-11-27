import { describe, expect, it } from 'vitest';
import { createTranslator, resolveExtensionLocale } from './create-translator';

describe('extension localization', () => {
  it.each(['ja', 'ja-JP', 'ja_JP', 'JA-jp', ' ja '])('recognizes %s', locale => {
    expect(resolveExtensionLocale(locale)).toBe('ja');
  });

  it.each(['en', 'en-US', 'de', 'javanese', '', undefined])('keeps %s in English', locale => {
    expect(resolveExtensionLocale(locale)).toBe('en');
  });

  it('uses the cookie only when the game preference is missing', () => {
    expect(resolveExtensionLocale(undefined, 'ja_JP')).toBe('ja');
    expect(resolveExtensionLocale(' ', 'ja')).toBe('ja');
    expect(resolveExtensionLocale('en', 'ja')).toBe('en');
    expect(resolveExtensionLocale('ja', 'en')).toBe('ja');
  });

  it('falls back to the exact English text for missing keys and non-Japanese locales', () => {
    const english = 'Original English: {braces}, punctuation!\nNext line.';
    expect(createTranslator(() => 'ja')('missing', english)).toBe(english);
    expect(createTranslator(() => 'de')('burn.need', 'Need')).toBe('Need');
    expect(createTranslator(() => 'en')('burn.overall', 'Overall')).toBe('Overall');
    expect(createTranslator(() => 'ja')('toString', english)).toBe(english);
  });

  it('reads the locale when called instead of freezing it during registration', () => {
    let locale = 'en';
    const translate = createTranslator(() => locale);
    expect(translate('burn.need', 'Need')).toBe('Need');
    locale = 'ja';
    expect(translate('burn.need', 'Need')).toBe('補充必要量');
  });

  it('formats values without treating their contents as message syntax', () => {
    const translate = createTranslator(() => 'ja', { message: '{name}：{count}件' });
    const values = Object.freeze({ name: '<name>{unchanged}', count: 0 });
    expect(translate('message', '{name}: {count}', values)).toBe('<name>{unchanged}：0件');
    expect(translate('missing', '{name}: {count}', values)).toBe('<name>{unchanged}: 0');
    expect(values).toEqual({ name: '<name>{unchanged}', count: 0 });
  });
});
