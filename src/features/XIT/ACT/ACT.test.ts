import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, type Component, type Slots } from 'vue';
import { renderToString } from 'vue/server-renderer';
import ActionPackageList from './ActionPackageList.vue';
import EditActionPackage from './EditActionPackage.vue';
import CreateActionPackage from './CreateActionPackage.vue';
import RenameActionPackage from './RenameActionPackage.vue';
import ImportActionPackage from './ImportActionPackage.vue';
import Quickstart from './Quickstart.vue';
import ExecuteActionPackage from './ExecuteActionPackage.vue';
import LogWindow from './LogWindow.vue';
import TradeEditor from './actions/cont-trade/Edit.vue';
import ShipEditor from './actions/cont-ship/Edit.vue';
import ResupplyEditor from './material-groups/resupply/Edit.vue';
import PasteConfigure from './material-groups/paste/Configure.vue';
import ActSettings from '../SET/ACT.vue';
import { configurableValue } from './shared-types';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  packages: [] as UserData.ActionPackageData[],
  operations: vi.fn(),
  runner: vi.fn(),
  confirmations: [] as { message: string; confirmLabel: string }[],
  buttons: [] as { text: string; click?: (event: Event) => void; disabled?: boolean }[],
  inputs: [] as { value?: string; update?: (value: string) => void }[],
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: { ProductionLines: { table: { header: { planet: () => 'Planet' } } } },
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/store/user-data', () => ({
  userData: {
    get actionPackages() {
      return mocks.packages;
    },
    settings: { burn: { resupply: 10 }, noBuy: ['RAT'] },
  },
}));
vi.mock('@src/infrastructure/prun-ui/tile-overlay', () => ({
  showTileOverlay: mocks.operations,
  showErrorOverlay: mocks.operations,
  showConfirmationOverlay: (
    _event: Event,
    _confirm: () => void,
    options: { message: string; confirmLabel: string },
  ) => mocks.confirmations.push(options),
}));
vi.mock('@src/utils/json-file', () => ({
  downloadJson: mocks.operations,
  uploadJson: mocks.operations,
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: mocks.operations }));
vi.mock('@src/hooks/use-tile', () => ({ useTile: () => ({}) }));
vi.mock('./runner/action-runner', () => ({
  ActionRunner: class {
    constructor() {
      mocks.runner();
    }
  },
}));
vi.mock('vue-draggable-plus', () => ({ vDraggable: {} }));
vi.mock('./act-registry', () => ({
  act: {
    getActionInfo: () => undefined,
    getMaterialGroupInfo: () => undefined,
    getActionTypes: () => ['MTRA', 'CONT Trade'],
    getMaterialGroupTypes: () => ['Resupply', 'Paste'],
  },
}));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({ sitesStore: { all: { value: [] } } }));
vi.mock('@src/infrastructure/prun-api/data/warehouses', () => ({
  warehousesStore: { all: { value: [{ address: 'ANT' }] } },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNameFromAddress: (address: string) => address,
  getEntityNaturalIdFromAddress: (address: string) => address,
  getLocationLineFromAddress: () => ({ type: 'STATION' }),
}));
vi.mock('@src/infrastructure/prun-api/data/storage', () => ({ storagesStore: {} }));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { currencies: { value: ['AIC'] } },
}));
vi.mock('@src/infrastructure/prun-api/data/materials', () => ({
  materialsStore: { getByTicker: (ticker: string) => (ticker === 'RAT' ? { ticker } : undefined) },
}));
vi.mock('./actions/utils', () => ({
  serializeStorage: () => 'ANT Warehouse',
  deserializeStorage: () => undefined,
}));
vi.mock('./actions/cont-locations', async () => {
  const { ref } = await import('vue');
  return { useContLocations: () => ref(['ANT']) };
});
vi.mock('./material-groups/paste/paste', () => ({
  resolveTicker: (ticker: string) => (ticker === 'RAT' ? ticker : undefined),
}));
vi.mock('@src/components/PrunLink.vue', () => ({
  default: { props: ['command'], template: '<span :data-command="command"><slot /></span>' },
}));
vi.mock('@src/components/forms/TextInput.vue', async () => {
  const { h } = await import('vue');
  return {
    default: {
      props: ['modelValue', 'onUpdate:modelValue'],
      setup:
        (props: { modelValue?: string; 'onUpdate:modelValue'?: (value: string) => void }) => () => {
          mocks.inputs.push({ value: props.modelValue, update: props['onUpdate:modelValue'] });
          return h('input', { value: props.modelValue });
        },
    },
  };
});
vi.mock('@src/components/PrunButton.vue', async () => {
  const { h } = await import('vue');
  return {
    default: {
      props: ['disabled', 'onClick'],
      setup:
        (
          props: { disabled?: boolean; onClick?: (event: Event) => void },
          { slots }: { slots: Slots },
        ) =>
        () => {
          const children = slots.default?.();
          const text =
            children
              ?.map(x => String(x.children ?? ''))
              .join('')
              .trim() ?? '';
          mocks.buttons.push({ text, click: props.onClick, disabled: props.disabled });
          return h('button', { disabled: props.disabled }, children);
        },
    },
  };
});

function pkg(): UserData.ActionPackageData {
  return {
    global: { name: 'Name {Package}' },
    groups: [
      { name: 'Name', type: 'Resupply', planet: configurableValue, days: configurableValue },
    ],
    actions: [
      {
        name: 'Buy',
        type: 'CONT Trade',
        group: 'Name',
        contTradeType: 'SELLING',
        contLocation: 'ANT',
        currency: 'AIC',
        daysToFulfill: 3,
      },
    ],
  };
}
function render(component: Component, props = {}) {
  return renderToString(createSSRApp(component, props));
}
beforeEach(() => {
  mocks.locale = 'ja';
  mocks.packages = [];
  mocks.operations.mockClear();
  mocks.runner.mockClear();
  mocks.confirmations = [];
  mocks.buttons = [];
  mocks.inputs = [];
});

describe('ACT screens and shared forms', () => {
  it('translates empty list and quickstart without opening buffers', async () => {
    const html = await render(ActionPackageList);
    expect(html).toContain('アクションパッケージがありません。');
    expect(html).toContain('クイックスタート');
    mocks.locale = 'en';
    expect(await render(ActionPackageList)).toContain('No action packages.');
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it('keeps package names and command parameters while translating delete confirmation', async () => {
    const value = pkg();
    mocks.packages = [value];
    const saved = JSON.stringify(value);
    const html = await render(ActionPackageList);
    expect(html).toContain('Name {Package}');
    expect(html).toContain('XIT ACT_Name_{Package}');
    mocks.buttons.find(x => x.text === '削除')?.click?.(new Event('click'));
    expect(mocks.confirmations[0]).toEqual({
      message: 'アクションパッケージ「Name {Package}」を削除しますか？',
      confirmLabel: '削除',
    });
    expect(JSON.stringify(value)).toBe(saved);
    expect(mocks.packages).toEqual([value]);
  });

  it('retains English package contents and export data when rendering the editor', async () => {
    const value = pkg();
    const saved = JSON.stringify(value);
    const html = await render(EditActionPackage, { pkg: value });
    expect(html).toContain('物資グループ');
    expect(html).toContain('CONT Trade');
    expect(html).toContain('Resupply');
    expect(html).toContain('Name {Package}');
    expect(JSON.stringify(value)).toBe(saved);
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it.each([
    [
      CreateActionPackage,
      { onCreate: () => undefined },
      'アクションパッケージを作成',
      'Create Action Package',
    ],
    [
      RenameActionPackage,
      { pkg: pkg() },
      'アクションパッケージの名前を変更',
      'Rename Action Package',
    ],
    [
      ImportActionPackage,
      { onImport: () => undefined },
      'アクションパッケージをインポート',
      'Import Action Package',
    ],
    [Quickstart, {}, 'クイックスタート', 'Quickstart'],
    [ActSettings, {}, 'CX購入の除外物資', 'CX Buy Exclusions'],
  ])(
    'renders Japanese and original English management controls',
    async (component, props, japanese, english) => {
      expect(await render(component, props)).toContain(japanese);
      mocks.locale = 'en';
      expect(await render(component, props)).toContain(english);
      expect(mocks.operations).not.toHaveBeenCalled();
    },
  );

  it('keeps import modes TEXT/FILE and translates their labels only', async () => {
    const html = await render(ImportActionPackage, { onImport: () => undefined });
    expect(html).toContain('value="TEXT"');
    expect(html).toContain('value="FILE"');
    expect(html).toContain('JSONを貼り付け');
    expect(html).toContain('JSONファイルを選択');
  });

  it.each(['ja', 'en'])(
    'exports the same legacy package through a mocked file boundary in %s',
    async locale => {
      mocks.locale = locale;
      const value = pkg();
      const saved = JSON.stringify(value);
      await render(EditActionPackage, { pkg: value });
      mocks.buttons
        .find(x => x.text === (locale === 'ja' ? 'エクスポート' : 'EXPORT'))
        ?.click?.(new Event('click'));
      expect(mocks.operations).toHaveBeenCalledOnce();
      const [exported, filename] = mocks.operations.mock.calls[0];
      expect(JSON.stringify(exported)).toBe(saved);
      expect(filename).toMatch(/^Name_\{Package\}-\d+\.json$/);
      expect(JSON.stringify(value)).toBe(saved);
    },
  );

  it.each(['ja', 'en'])(
    'imports legacy JSON unchanged without file or game operations in %s',
    async locale => {
      mocks.locale = locale;
      const onImport = vi.fn();
      const value = pkg();
      const saved = JSON.stringify(value);
      await render(ImportActionPackage, { onImport });
      mocks.inputs[0].update?.(saved);
      mocks.buttons
        .find(x => x.text === (locale === 'ja' ? 'インポート' : 'IMPORT'))
        ?.click?.(new Event('click'));
      expect(onImport).toHaveBeenCalledWith(value);
      expect(JSON.stringify(onImport.mock.calls[0][0])).toBe(saved);
      expect(mocks.operations).not.toHaveBeenCalled();
    },
  );

  it('preserves rejection of invalid JSON without invoking import or a file operation', async () => {
    const onImport = vi.fn();
    await render(ImportActionPackage, { onImport });
    const importButton = mocks.buttons.find(x => x.text === 'インポート');
    for (const invalid of ['', '{broken', '{"actions":[]}']) {
      mocks.inputs[0].update?.(invalid);
      importButton?.click?.(new Event('click'));
    }
    expect(onImport).not.toHaveBeenCalled();
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it.each([TradeEditor, ShipEditor, ResupplyEditor])(
    'preserves legacy form values and user group names',
    async component => {
      const value = pkg();
      value.actions[0].contOrigin = 'ANT';
      value.actions[0].contDest = configurableValue;
      const saved = JSON.stringify(value);
      const html = await render(component, {
        pkg: value,
        action: value.actions[0],
        group: value.groups[0],
      });
      expect(html).toContain('実行時に設定');
      expect(html).toContain('value="Configure on Execution"');
      if (component === TradeEditor) {
        expect(html).toContain('value="Sell" selected');
        expect(html).toContain('販売');
        expect(html).toContain('value="Name"');
        expect(html).toContain('value="AIC"');
      }
      expect(JSON.stringify(value)).toBe(saved);
    },
  );

  it('translates shared execution controls without executing an action', async () => {
    const value = pkg();
    const saved = JSON.stringify(value);
    const html = await render(ExecuteActionPackage, { pkg: value });
    expect(html).toContain('Name {Package}');
    expect(html).toContain('「実行」で開始します');
    expect(html).toContain('プレビュー');
    expect(mocks.runner).toHaveBeenCalledOnce();
    expect(mocks.operations).not.toHaveBeenCalled();
    expect(JSON.stringify(value)).toBe(saved);
  });

  it('renders translated log tags and fixed messages while preserving raw details', async () => {
    const messages = [
      { tag: 'SUCCESS', message: 'Action Package execution completed' },
      { tag: null, message: 'Name {Package}' },
      { tag: 'INFO', message: [{ text: 'RAT', yellow: true }, { text: '{"type":"MTRA"}' }] },
      { tag: 'ERROR', message: 'Error: external server error {raw}' },
    ];
    const saved = JSON.stringify(messages);
    const html = await render(LogWindow, { messages, scrolling: false });
    expect(html).toContain('成功:');
    expect(html).toContain('アクションパッケージの実行が完了しました');
    expect(html).toContain('Name {Package}');
    expect(html).toContain('Error: external server error {raw}');
    expect(html).toContain('&quot;type&quot;:&quot;MTRA&quot;');
    expect(JSON.stringify(messages)).toBe(saved);
  });

  it('renders Paste errors and summaries without changing paste text or parser conditions', async () => {
    const config = { materials: '{unknown},1' };
    const html = await render(PasteConfigure, { data: { type: 'Paste' }, config });
    expect(html).toContain('1行中1行にエラーがあります');
    expect(html).toContain('不明なticker「{unknown}」');
    expect(html).toContain('行 1');
    expect(config.materials).toBe('{unknown},1');
    mocks.locale = 'en';
    const english = await render(PasteConfigure, { data: { type: 'Paste' }, config });
    expect(english).toContain('1 of 1 rows have errors');
    expect(english).toContain('unknown ticker');
  });
});
