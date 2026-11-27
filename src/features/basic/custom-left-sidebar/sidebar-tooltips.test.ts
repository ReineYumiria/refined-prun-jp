import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSidebarTooltip } from './sidebar-tooltips';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  official: {} as Record<string, string | undefined>,
}));

vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});

vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    Frame: {
      toggle: Object.fromEntries(
        [
          'bases',
          'communication',
          'corporation',
          'cx',
          'fleet',
          'inventories',
          'universemap',
          'production',
          'leaderboards',
          'commands',
        ].map(x => [x, { tooltip: () => mocks.official[x] }]),
      ),
    },
    Command: { BS: () => 'Base command', MAT: () => 'Material details' },
  },
  localizationTree: { Command: { BS: () => undefined, MAT: () => undefined, SUBTREE: {} } },
  lookupLocalization: (node: Record<string, () => string>, key: string) => node[key],
}));

vi.mock('@src/features/XIT/xit-registry', () => {
  const descriptors = [
    { command: ['CONTS', 'CONTRACTS'], description: 'Displays active contracts.' },
    { command: ['FIN'], description: 'Basic financial overview and inventory breakdown.' },
    { command: ['ACT', 'ACTION'], description: 'Allows to automate certain tasks.' },
    { command: 'BURN', description: 'Shows the number of days of consumables left.' },
    {
      command: ['REP', 'REPAIR', 'REPAIRS'],
      description: 'Shows the materials to repair buildings.',
    },
    { command: ['SET', 'SETTINGS'], description: 'Refined PrUn settings.' },
    { command: 'HELP', description: 'Useful information to get started with Refined PrUn.' },
    { command: 'CUSTOM', description: 'Untranslated extension description.' },
    {
      command: 'PLS',
      description: 'Per-planet settings for bases you own.',
      descriptionKey: 'planets.description',
    },
  ];
  return {
    default: {
      get: (command: string) =>
        descriptors.find(x =>
          (Array.isArray(x.command) ? x.command : [x.command]).includes(command),
        ),
    },
  };
});

beforeEach(() => {
  mocks.locale = 'ja';
  for (const name of [
    'bases',
    'communication',
    'corporation',
    'cx',
    'fleet',
    'inventories',
    'universemap',
    'production',
    'leaderboards',
    'commands',
  ]) {
    mocks.official[name] = `公式：${name}`;
  }
});

describe('sidebar tooltips', () => {
  it.each([
    ['BS', 'bases'],
    ['COM', 'communication'],
    ['CORP', 'corporation'],
    ['CXL', 'cx'],
    ['FLT', 'fleet'],
    ['INV', 'inventories'],
    ['MU', 'universemap'],
    ['PROD', 'production'],
    ['LEAD', 'leaderboards'],
    ['CMDS', 'commands'],
  ])('reuses the official tooltip for %s', (command, key) => {
    expect(getSidebarTooltip(command)).toBe(`公式：${key}`);
    mocks.official[key] = 'Official English';
    mocks.locale = 'en';
    expect(getSidebarTooltip(command)).toBe('Official English');
  });

  it.each([
    ['XIT CONTS', '進行中の契約を表示します。', 'Displays active contracts.'],
    [
      'XIT FIN',
      '財務の概要と在庫の内訳を表示します。',
      'Basic financial overview and inventory breakdown.',
    ],
    ['XIT ACT', '一部の作業を手順に沿って実行できます。', 'Allows to automate certain tasks.'],
    ['XIT BURN', '消耗品の残存日数を表示します。', 'Shows the number of days of consumables left.'],
    ['XIT REP', '建物の修理に必要な物資を表示します。', 'Shows the materials to repair buildings.'],
    ['XIT SET', 'Refined PrUnの設定です。', 'Refined PrUn settings.'],
    [
      'XIT HELP',
      'Refined PrUnを使い始めるための情報を表示します。',
      'Useful information to get started with Refined PrUn.',
    ],
  ])('describes the actual extension destination %s', (command, japanese, english) => {
    expect(getSidebarTooltip(command)).toBe(japanese);
    mocks.locale = 'en';
    expect(getSidebarTooltip(command)).toBe(english);
  });

  it('resolves aliases and parameters without changing the saved command', () => {
    const button = Object.freeze(['自分のボタン', ' xit action_My_Package ']);
    expect(getSidebarTooltip(button[1])).toBe(getSidebarTooltip('XIT ACT'));
    expect(getSidebarTooltip('XIT CONTRACTS')).toBe(getSidebarTooltip('XIT CONTS'));
    expect(getSidebarTooltip('XIT SETTINGS GAME')).toBe(getSidebarTooltip('XIT SET'));
    expect(button).toEqual(['自分のボタン', ' xit action_My_Package ']);
  });

  it('falls back for custom, unknown and missing official descriptions', () => {
    expect(getSidebarTooltip('XIT CUSTOM')).toBe('Untranslated extension description.');
    expect(getSidebarTooltip('XIT UNKNOWN name')).toBe('XIT UNKNOWN name');
    expect(getSidebarTooltip('UNKNOWN params')).toBe('UNKNOWN params');
    expect(getSidebarTooltip('SUBTREE')).toBe('SUBTREE');
    expect(getSidebarTooltip('MAT RAT')).toBe('Material details');
    mocks.official.bases = undefined;
    expect(getSidebarTooltip('BS')).toBe('Base command');
    expect(getSidebarTooltip('')).toBe('');
  });

  it('resolves custom sidebar command descriptions at display time without a dedicated sidebar key', () => {
    expect(getSidebarTooltip('XIT PLS')).toBe('所有する拠点の惑星別設定です。');
    mocks.locale = 'en';
    expect(getSidebarTooltip('XIT PLS')).toBe('Per-planet settings for bases you own.');
    mocks.locale = 'ja';
    expect(getSidebarTooltip('XIT PLS')).toBe('所有する拠点の惑星別設定です。');
  });
});
