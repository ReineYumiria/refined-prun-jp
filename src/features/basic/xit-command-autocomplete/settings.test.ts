import { describe, expect, it, vi } from 'vitest';
import { initialUserData } from '@src/store/user-data';
import { migrateUserData } from '@src/store/user-data-migrations';
import { createXitCandidates } from './candidates';
import { settingsText } from '@src/infrastructure/i18n/settings-text';
import { featureDescription, featureName } from '@src/features/XIT/SET/feature-text';
import { commandDescription } from '@src/features/XIT/command-description';

const mocks = vi.hoisted(() => ({ locale: 'ja' }));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});
vi.mock('@src/store/user-data-versioned-migrations', () => ({
  migrateVersionedUserData: vi.fn(),
}));

const id = 'xit-command-autocomplete';
const migration = '27.11.2026 JP Disable autocomplete PoC initially';
const description =
  'Adds XIT command autocomplete with bilingual description search. Reload after toggling. Uses private React internals.';

function existingData() {
  const data = structuredClone(initialUserData) as Omit<typeof initialUserData, 'migrations'> & {
    migrations?: string[];
  };
  migrateUserData(data);
  data.settings.disabled = ['other-feature'];
  data.migrations = data.migrations!.filter(x => x !== migration);
  return data;
}

describe('autocomplete settings and translations', () => {
  it('starts enabled for new data without adding a new settings key', () => {
    expect(initialUserData.settings.disabled).toEqual([]);
    expect(Object.keys(initialUserData.settings)).not.toContain('autocomplete');
  });

  it('does not disable autocomplete while migrating existing saved data', () => {
    const data = existingData();
    const before = structuredClone(data);
    migrateUserData(data);
    expect(data.settings.disabled).toEqual(['other-feature']);
    expect({ ...data, migrations: undefined }).toEqual({ ...before, migrations: undefined });
    migrateUserData(data);
    expect(data.settings.disabled).toEqual(['other-feature']);
  });

  it('retains an explicitly disabled feature without duplicating it', () => {
    const data = existingData();
    data.settings.disabled.push(id);
    migrateUserData(data);
    expect(data.settings.disabled.filter(x => x === id)).toHaveLength(1);
  });

  it('also handles a first saved file with no named migration list', () => {
    const data = structuredClone(initialUserData);
    data.settings.disabled = ['other-feature'];
    migrateUserData(data);
    expect(data.settings.disabled).toEqual(['other-feature']);
    data.settings.disabled = ['other-feature'];
    migrateUserData(data);
    expect(data.settings.disabled).toEqual(['other-feature']);
  });

  it('reuses existing descriptions and falls back without mutating registration metadata', () => {
    const registry = [{ command: 'CONTS', description: 'Displays active contracts.' }];
    const before = JSON.stringify(registry);
    mocks.locale = 'ja';
    expect(createXitCandidates(registry, 'XIT', settingsText)[0].text).toContain('契約');
    mocks.locale = 'en';
    expect(createXitCandidates(registry, 'XIT', settingsText)[0].text).toBe(
      'XIT CONTS | Displays active contracts.',
    );
    expect(JSON.stringify(registry)).toBe(before);
    mocks.locale = 'ja';
    expect(
      createXitCandidates([{ command: 'NEW', description: 'Unknown' }], 'XIT', settingsText)[0]
        .text,
    ).toBe('XIT NEW | Unknown');
  });

  it('labels the SET entry with bilingual search and private API constraints', () => {
    mocks.locale = 'ja';
    expect(featureName({ id, description })).toBe('XITコマンド入力補完');
    expect(featureDescription({ id, description })).toContain('再読み込み');
    mocks.locale = 'en';
    expect(featureName({ id, description })).toBe('XIT command autocomplete');
    expect(featureDescription({ id, description })).toBe(description);
  });

  it('preserves PoC disabled settings and its historical migration marker', () => {
    const data = existingData();
    data.migrations!.push(migration);
    data.settings.disabled = ['other-feature', id];
    migrateUserData(data);
    expect(data.settings.disabled).toEqual(['other-feature', id]);
    expect(data.migrations).toContain(migration);
  });

  it('searches both descriptions while keeping the active language for display', () => {
    const registry = [{ command: 'PROD', description: 'Dense cross-base production overview.' }];
    mocks.locale = 'ja';
    const ja = createXitCandidates(
      registry,
      'XIT production overview',
      settingsText,
      commandDescription,
    );
    expect(ja[0].candidate.cmd).toBe('XIT PROD');
    expect(ja[0].text).not.toContain('Dense cross-base production overview.');
    mocks.locale = 'en';
    const jpDescription = commandDescription(registry[0], 'ja');
    const en = createXitCandidates(
      registry,
      `XIT ${jpDescription}`,
      settingsText,
      commandDescription,
    );
    expect(en[0].text).toBe('XIT PROD | Dense cross-base production overview.');
  });

  it.each([
    ['XIT SET', ['XIT SET']],
    ['XIT P', ['XIT PLS', 'XIT PROD']],
    ['XIT HELP', ['XIT HELP']],
    ['XIT 生産', ['XIT PROD']],
    ['XIT production', ['XIT PROD']],
    ['XIT ZZZ', []],
    ['XIT', ['XIT FINBS', 'XIT FINCH', 'XIT HELP', 'XIT PLS', 'XIT PROD', 'XIT SET']],
    ['XIT ', ['XIT FINBS', 'XIT FINCH', 'XIT HELP', 'XIT PLS', 'XIT PROD', 'XIT SET']],
  ] as const)(
    'applies exclusive search tiers with existing translations: %s',
    (query, commands) => {
      mocks.locale = 'ja';
      const source = [
        { command: ['SET', 'SETTINGS'], description: 'Refined PrUn settings.' },
        { command: 'HELP', description: 'Useful information to get started with Refined PrUn.' },
        { command: 'PLS', description: 'Per-planet settings for bases you own.' },
        { command: 'PROD', description: 'Dense cross-base production overview.' },
        { command: 'FINBS', description: 'Balance statement showing your assets and liabilities.' },
        { command: 'FINCH', description: 'Financial charts for equity and assets.' },
      ];
      expect(
        createXitCandidates(source, query, settingsText, commandDescription).map(
          x => x.candidate.cmd,
        ),
      ).toEqual(commands);
    },
  );
});
