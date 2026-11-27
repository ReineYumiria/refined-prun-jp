import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import GAME from './GAME.vue';
import FEAT from './FEAT.vue';
import BFR from './BFR.vue';
import PMMG from './PMMG.vue';
import SET from './SET.vue';
import HELP from '../HELP/HELP.vue';
import AgentHelp from '../HELP/AgentHelp.vue';
import CMDS from '../CMDS.vue';
import { applyInitialUserData, initialUserData, userData } from '@src/store/user-data';
import {
  mergeUserDataBackups,
  validateBackup,
} from '@src/infrastructure/storage/user-data-finmerge';
import { featureDescription } from './feature-text';

dayjs.extend(duration);
const mocks = vi.hoisted(() => ({
  locale: 'ja',
  parameters: [] as string[],
  save: vi.fn(),
  operations: vi.fn(),
  confirmation: undefined as
    | { callback: () => void; message: string; confirmLabel: string }
    | undefined,
  backups: [] as { timestamp: number; data: unknown }[],
  features: [
    {
      id: 'cxpo-auto-price',
      description: 'CXPO: Adds automatic price calculation.',
      advanced: false,
      init: vi.fn(),
    },
    {
      id: 'bbl-hide-book-value',
      description: 'BBL: Hides the "Book value" row.',
      advanced: true,
      init: vi.fn(),
    },
  ],
  commands: [
    {
      command: ['ACT', 'ACTION'],
      description: 'Allows to automate certain tasks.',
      descriptionKey: 'act.allowsToAutomateCertainTasks',
      mandatoryParameters: undefined,
      optionalParameters: 'GEN and/or Action Name',
    },
  ],
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({ L: {} }));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/utils/select-dom', () => ({ $: vi.fn(), _$: vi.fn(), $$: vi.fn(), _$$: vi.fn() }));
vi.mock('@src/components/PrunLink.vue', () => ({
  default: {
    props: ['command'],
    template: '<a :data-command="command"><slot>{{ command }}</slot></a>',
  },
}));
vi.mock('@src/hooks/use-xit-parameters', () => ({ useXitParameters: () => mocks.parameters }));
vi.mock('@src/features/feature-registry', () => ({ default: { registry: mocks.features } }));
vi.mock('@src/features/XIT/xit-registry', () => ({ default: { registry: mocks.commands } }));
vi.mock('@src/infrastructure/prun-api/data/agent-channel', () => ({
  channelIdentifier: 'refined-agent',
}));
vi.mock('@src/infrastructure/prun-ui/tile-overlay', () => ({
  showConfirmationOverlay: (
    _event: Event,
    callback: () => void,
    options: { message: string; confirmLabel: string },
  ) => {
    mocks.confirmation = { callback, ...options };
  },
}));
vi.mock('@src/infrastructure/storage/user-data-serializer', () => ({
  fileType: 'rp-user-data',
  saveUserData: mocks.save,
  downloadBackup: mocks.operations,
  exportUserData: mocks.operations,
  importUserData: mocks.operations,
  resetUserData: mocks.operations,
  restoreBackup: mocks.operations,
}));
vi.mock('@src/infrastructure/storage/user-data-backup', () => ({
  getUserDataBackups: () => mocks.backups,
  deleteUserDataBackup: mocks.operations,
}));
vi.mock('@src/infrastructure/storage/pmmg-import', () => ({
  importPmmgActions: mocks.operations,
  importPmmgFinancialHistory: mocks.operations,
  importPmmgNotes: mocks.operations,
  importPmmgSettings: mocks.operations,
  importPmmgCommandLists: mocks.operations,
}));
vi.mock('@src/utils/format', async () => ({
  hhForXitSet: (await import('vue')).ref(() => '13'),
  ddmmyyyy: () => '01/01/2026',
  hhmm: () => '12:00',
}));
vi.mock('vue-draggable-plus', () => ({ vDraggable: {} }));
vi.mock('./FIN.vue', () => ({ default: { render: () => h('div') } }));
vi.mock('./ACT.vue', () => ({ default: { render: () => h('div') } }));
vi.mock('@src/features/XIT/FIN/financial-text', () => ({
  financialText: () => (mocks.locale === 'ja' ? '財務' : 'Financial'),
}));

const render = (component: Component) => renderToString(createSSRApp(component));
async function setupState<T>(component: Component) {
  let state!: T;
  await render({
    setup() {
      state = (component as { setup: (props: object, context: object) => unknown }).setup(
        {},
        { expose: () => undefined, emit: () => undefined, attrs: {}, slots: {} },
      ) as T;
      return () => h('div');
    },
  });
  return state;
}
beforeEach(() => {
  applyInitialUserData();
  userData.settings.mode = 'BASIC';
  mocks.locale = 'ja';
  mocks.parameters = [];
  mocks.confirmation = undefined;
  mocks.backups = [];
  mocks.operations.mockClear();
  mocks.save.mockClear();
});

describe('settings and help localization', () => {
  it.each([
    [GAME, '外観', 'Appearance'],
    [BFR, 'バッファの既定サイズを変更', 'Override Default Buffer Sizes'],
    [PMMG, 'PMMGファイルをインポート', 'Import PMMG files'],
    [HELP, 'やりたいこと', 'I want to...'],
    [AgentHelp, '初回設定', 'First-time setup'],
    [CMDS, '必須パラメーター', 'Mandatory parameters'],
  ] as const)(
    'renders Japanese and English UI without calling storage operations',
    async (component, japanese, english) => {
      const snapshot = JSON.stringify(userData);
      expect(await render(component)).toContain(japanese);
      mocks.locale = 'en';
      expect(await render(component)).toContain(english);
      expect(JSON.stringify(userData)).toBe(snapshot);
      expect(mocks.operations).not.toHaveBeenCalled();
      expect(mocks.save).not.toHaveBeenCalled();
    },
  );

  it('renders time zone choices in both languages and binds only the stored setting', async () => {
    const state = await setupState<{
      timeZone: { value: string };
      timeZones: { value: { label: string; value: string }[] };
    }>(GAME);
    expect(state.timeZones.value.map(x => x.value)).toEqual([
      'DEFAULT',
      'UTC',
      'Asia/Tokyo',
      'LOCAL',
    ]);
    expect(await render(GAME)).toContain('タイムゾーン');
    expect(await render(GAME)).toContain('ページ再読み込み後');
    state.timeZone.value = 'Asia/Tokyo';
    expect(userData.settings.timeZone).toBe('Asia/Tokyo');
    const saved = JSON.stringify(userData.settings);
    mocks.locale = 'en';
    const html = await render(GAME);
    expect(html).toContain('Time zone');
    expect(html).toContain('Browser local');
    expect(JSON.stringify(userData.settings)).toBe(saved);
    state.timeZone.value = 'invalid';
    expect(userData.settings.timeZone).toBe('DEFAULT');
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it('translates tab labels but keeps tab identifiers and ACT', async () => {
    mocks.parameters = ['FEAT'];
    const html = await render(SET);
    for (const label of ['ゲームプレイ', '機能一覧', '財務', 'バッファ', 'ACT']) {
      expect(html).toContain(label);
    }
    const state = await setupState<{
      tabs: { id: string }[];
      activeTab: { value: { id: string } };
    }>(SET);
    expect(state.tabs.map(x => x.id)).toEqual(['GAME', 'FEAT', 'FIN', 'BFR', 'ACT']);
    expect(state.activeTab.value.id).toBe('FEAT');
  });

  it('preserves BASIC/FULL availability and uses real feature IDs when toggling', async () => {
    type State = {
      available: typeof mocks.features;
      advanced: typeof mocks.features;
      searchQuery: { value: string };
      filtered: { value: typeof mocks.features };
      toggleFeature: (id: string) => void;
    };
    const state = await setupState<State>(FEAT);
    expect(state.available.map(x => x.id)).toEqual(['cxpo-auto-price']);
    expect(state.advanced.map(x => x.id)).toEqual(['bbl-hide-book-value']);
    state.searchQuery.value = '価格の自動計算';
    expect(state.filtered.value.map(x => x.id)).toEqual(['cxpo-auto-price']);
    const mode = userData.settings.mode;
    const disabled = [...userData.settings.disabled];
    state.toggleFeature('cxpo-auto-price');
    expect(userData.settings.disabled).toEqual([...disabled, 'cxpo-auto-price']);
    expect(mocks.save).toHaveBeenCalledOnce();
    state.toggleFeature('cxpo-auto-price');
    expect(userData.settings.disabled).toEqual(disabled);
    expect(userData.settings.mode).toBe(mode);
    expect(mocks.features.every(x => x.init.mock.calls.length === 0)).toBe(true);
    userData.settings.mode = 'FULL';
    const full = await setupState<State>(FEAT);
    expect(full.available).toHaveLength(2);
  });

  it('keeps feature-prefix filtering and the source feature registry intact', async () => {
    mocks.parameters = ['FEAT', 'cxpo'];
    const snapshot = JSON.stringify(mocks.features);
    const html = await render(FEAT);
    expect(html).toContain('注文価格の自動計算');
    expect(html).toContain('cxpo-auto-price');
    expect(html).not.toContain('bbl-hide-book-value');
    expect(JSON.stringify(mocks.features)).toBe(snapshot);
    expect(featureDescription(mocks.features[0])).not.toBe(mocks.features[0].description);
  });

  it('retains default settings and option values while translating their labels', async () => {
    const snapshot = JSON.stringify(userData.settings);
    const html = await render(GAME);
    for (const value of ['SMOOTH', 'ALIGNED', 'RAW', 'DEFAULT', 'CUSTOM']) {
      expect(html).toContain(`value="${value}"`);
    }
    expect(html).toContain('平均足（Smooth）');
    expect(html).toContain('独自設定');
    expect(JSON.stringify(userData.settings)).toBe(snapshot);
    expect(userData.settings.defaultChartType).toBe(initialUserData.settings.defaultChartType);
  });

  it('preserves custom sidebar labels, commands, order and buffer patterns', async () => {
    userData.settings.sidebar = [
      ['自分のボタン', 'XIT ACT_Test'],
      ['Custom {name}', 'PROD'],
    ];
    userData.settings.buffers = [['^PROD.*', 700, 300]];
    const sidebar = JSON.stringify(userData.settings.sidebar);
    const buffers = JSON.stringify(userData.settings.buffers);
    expect(await render(GAME)).toContain('Custom {name}');
    expect(await render(BFR)).toContain('^PROD.*');
    expect(JSON.stringify(userData.settings.sidebar)).toBe(sidebar);
    expect(JSON.stringify(userData.settings.buffers)).toBe(buffers);
  });

  it('localizes confirmation text without resetting or restoring data before approval', async () => {
    const snapshot = JSON.stringify(userData);
    const state = await setupState<{
      confirmResetAllData: (event: Event) => void;
      confirmResetSidebar: (event: Event) => void;
    }>(GAME);
    state.confirmResetAllData(new Event('click'));
    expect(mocks.confirmation?.message).toBe('よろしいですか？');
    expect(mocks.confirmation?.confirmLabel).toBe('確認');
    state.confirmResetSidebar(new Event('click'));
    expect(mocks.operations).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(JSON.stringify(userData)).toBe(snapshot);
  });

  it('preserves exact help commands, private group identifiers and CMDS parameters', async () => {
    const help = await render(AgentHelp);
    expect(help).toContain('refined-agent');
    expect(help).toContain('XIT DSP');
    expect(help).toContain('Auto Offload');
    const source = JSON.stringify(mocks.commands);
    const commands = await render(CMDS);
    expect(commands).toContain('GEN、アクション名、またはその両方');
    expect(commands).toContain('ACT');
    expect(JSON.stringify(mocks.commands)).toBe(source);
  });

  it('renders CMDS descriptions in the current language while retaining English registration text', async () => {
    const before = JSON.stringify(mocks.commands);
    expect(await render(CMDS)).toContain('各種操作をまとめたパッケージを作成・実行します。');
    mocks.locale = 'en';
    expect(await render(CMDS)).toContain('Allows to automate certain tasks.');
    mocks.locale = 'ja';
    expect(await render(CMDS)).toContain('各種操作をまとめたパッケージを作成・実行します。');
    expect(JSON.stringify(mocks.commands)).toBe(before);
  });

  it('preserves backup schema and source settings when merging financial backups in either locale', () => {
    const a = { type: 'rp-user-data', data: structuredClone(initialUserData) };
    const b = { type: 'rp-user-data', data: structuredClone(initialUserData) };
    a.data.settings.sidebar = [['Custom', 'XIT ACT_Test']];
    const originals = JSON.stringify([a, b]);
    const results = [] as string[];
    for (const locale of ['ja', 'en']) {
      mocks.locale = locale;
      expect(validateBackup(a)).toBe(true);
      const merged = mergeUserDataBackups(a, b);
      expect(merged.result.type).toBe('rp-user-data');
      expect(merged.result.data.settings.sidebar).toEqual([['Custom', 'XIT ACT_Test']]);
      expect(merged.result.data.balanceHistory).toEqual({ v1: [], v2: [] });
      results.push(JSON.stringify(merged.result));
    }
    expect(results[0]).toBe(results[1]);
    expect(JSON.stringify([a, b])).toBe(originals);
    expect(validateBackup({ type: 'wrong', data: a.data })).toBe(false);
  });
});
