import { beforeEach, describe, expect, it, vi } from 'vitest';
import { commandDescription } from './command-description';
import { settingsText } from '@src/infrastructure/i18n/settings-text';

const mocks = vi.hoisted(() => ({ locale: 'ja' }));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});

const descriptions = [
  {
    description: 'Allows to automate certain tasks.',
    descriptionKey: 'act.allowsToAutomateCertainTasks',
  },
  { description: 'List of available XIT commands.' },
  { description: 'Useful information to get started with Refined PrUn.' },
  { description: 'Per-planet settings for bases you own.', descriptionKey: 'planets.description' },
  { description: 'Shows the materials to repair buildings.', descriptionKey: 'repair.description' },
  {
    description: 'Executes a repair action package for a planet using XIT REP settings.',
    descriptionKey: 'repair.actionDescription',
  },
  { description: 'Refined PrUn settings.' },
];

beforeEach(() => {
  mocks.locale = 'ja';
});

describe('XIT description resolution', () => {
  it.each(descriptions)('resolves existing translations at display time: $description', source => {
    const original = JSON.stringify(source);
    expect(commandDescription(source)).toBe(commandDescription(source, 'ja'));
    expect(commandDescription(source)).not.toBe(source.description);
    mocks.locale = 'en';
    expect(commandDescription(source)).toBe(source.description);
    expect(commandDescription(source, 'ja')).not.toBe(source.description);
    mocks.locale = 'ja';
    expect(commandDescription(source)).not.toBe(source.description);
    expect(JSON.stringify(source)).toBe(original);
  });

  it('preserves the ACT-specific translation rather than replacing it with another existing wording', () => {
    expect(commandDescription(descriptions[0])).toBe(
      '各種操作をまとめたパッケージを作成・実行します。',
    );
  });

  it('falls back for unknown keys and revised or untranslated descriptions', () => {
    expect(commandDescription({ description: 'Unknown {raw}', descriptionKey: 'missing' })).toBe(
      'Unknown {raw}',
    );
    expect(commandDescription({ description: 'Changed upstream text' })).toBe(
      'Changed upstream text',
    );
    expect(commandDescription({ description: '__proto__' })).toBe('__proto__');
    expect(settingsText(undefined, 'ja')).toBeUndefined();
  });

  it('does not change the active language while resolving explicit language searches', () => {
    const source = descriptions[1];
    expect(commandDescription(source, 'en')).toBe(source.description);
    expect(commandDescription(source)).not.toBe(source.description);
    mocks.locale = 'en';
    expect(commandDescription(source, 'ja')).not.toBe(source.description);
    expect(commandDescription(source)).toBe(source.description);
  });

  it('accepts Japanese locale variants and keeps other locales on the English fallback', () => {
    expect(commandDescription(descriptions[1], 'ja_JP')).toBe(
      commandDescription(descriptions[1], 'ja'),
    );
    expect(commandDescription(descriptions[0], 'ja-JP')).toBe(
      commandDescription(descriptions[0], 'ja'),
    );
    expect(commandDescription(descriptions[0], 'de')).toBe(descriptions[0].description);
  });
});
