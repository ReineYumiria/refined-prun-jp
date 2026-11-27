import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, type Slots } from 'vue';
import { renderToString } from 'vue/server-renderer';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import REP from './REP.vue';
import RepairActWindow from './RepairActWindow.vue';
import PlanetSettings from '../PLS/PLS.vue';
import MaterialPurchaseTable from '@src/components/MaterialPurchaseTable.vue';
import RepairConfigure from '../ACT/material-groups/repair/Configure.vue';
import { repairText } from './localization';
import { createTranslator } from '@src/infrastructure/i18n/create-translator';
import { userData } from '@src/store/user-data';
import type { RepairEntry } from './entries';
import './REP';
import './REPAIRACT';
import '../PLS/PLS';

dayjs.extend(duration);
const day = 86400000;
const now = day * 200;
const mocks = vi.hoisted(() => ({
  locale: 'ja',
  officialBuildings: 'Buildings',
  officialCondition: 'Condition',
  parameters: [] as string[],
  sites: [] as PrunApi.Site[] | undefined,
  buildings: [] as RepairEntry[] | undefined,
  ships: [] as RepairEntry[] | undefined,
  hasShips: false,
  foundPlanet: true,
  pkg: undefined as UserData.ActionPackageData | undefined,
  operations: vi.fn(),
  titles: {} as Record<string, string | ((parameters: string[]) => string)>,
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    BuildingRepairAssistant: { buildings: () => mocks.officialBuildings },
    SectionList: { section: { condition: () => mocks.officialCondition } },
    ProductionLines: { table: { header: { planet: () => 'Planet' } } },
  },
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/features/XIT/xit-registry', () => ({
  default: {
    add: (descriptor: {
      command: string | string[];
      name: string | ((parameters: string[]) => string);
    }) => {
      mocks.titles[
        typeof descriptor.command === 'string' ? descriptor.command : descriptor.command[0]
      ] = descriptor.name;
    },
  },
}));
vi.mock('@src/features/XIT/ACT/actions/cx-buy/cx-buy', () => ({}));
vi.mock('@src/features/XIT/ACT/actions/mtra/mtra', () => ({}));
vi.mock('@src/features/XIT/ACT/material-groups/repair/repair', () => ({}));
vi.mock('@src/hooks/use-xit-parameters', () => ({ useXitParameters: () => mocks.parameters }));
vi.mock('@src/hooks/use-min-buffer-height', () => ({ useMinBufferHeight: () => undefined }));
vi.mock('./entries', () => ({
  getParameterSites: () => mocks.sites,
  getParameterShips: () => (mocks.hasShips ? [{}] : []),
  calculateBuildingEntries: () => mocks.buildings,
  calculateShipEntries: () => mocks.ships,
}));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: {
    all: {
      get value() {
        return mocks.sites;
      },
    },
    getByPlanetNaturalIdOrName: () => (mocks.foundPlanet ? { address: 'Planet {X}' } : undefined),
  },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNameFromAddress: (address: string) => address,
  getEntityNaturalIdFromAddress: () => 'AA-123',
}));
vi.mock('@src/infrastructure/prun-api/data/material-categories', async () => ({
  materialCategoriesStore: { all: (await import('vue')).ref([]) },
}));
vi.mock('@src/infrastructure/fio/cx', () => ({
  calcMaterialAmountPrice: (amount: PrunApi.MaterialAmount) => amount.amount * 7,
  sumMaterialAmountPrice: () => 0,
}));
vi.mock('@src/utils/format', () => ({
  fixed0: (value: number) => value.toFixed(0),
  fixed1: (value: number) => value.toFixed(1),
  fixed2: (value: number) => value.toFixed(2),
  fixed02: (value: number) => String(value),
  percent1: (value: number) => `${(value * 100).toFixed(1)}%`,
  formatCurrency: (value: number) => `${value} ICA`,
}));
vi.mock('@src/utils/dayjs', async () => ({
  timestampEachMinute: (await import('vue')).ref(86400000 * 200),
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: mocks.operations }));
vi.mock('@src/store/user-data', async () => ({
  userData: (await import('vue')).reactive({
    settings: {
      repair: { threshold: 60, offset: 2, planetOverrides: {} },
      burn: { resupply: 10, planetResupply: {}, planetPickup: {} },
    },
  }),
}));
vi.mock('@src/components/MaterialIcon.vue', () => ({
  default: {
    props: ['ticker'],
    template: '<span>{{ ticker }}</span>',
  },
}));
vi.mock('@src/components/LoadingSpinner.vue', () => ({
  default: { template: '<span>Loading fixture</span>' },
}));
vi.mock('@src/components/PrunLink.vue', () => ({
  default: {
    props: ['command'],
    template: '<a :data-command="command"><slot /></a>',
  },
}));
vi.mock('../ACT/ExecuteActionPackage.vue', () => ({
  default: {
    props: ['pkg'],
    setup: (props: { pkg: UserData.ActionPackageData }, { slots }: { slots: Slots }) => {
      mocks.pkg = props.pkg;
      return () => h('div', slots.default?.());
    },
  },
}));

const material = { ticker: 'MCG', weight: 2, volume: 3 } as PrunApi.Material;
function building(ticker = 'PP1', age = 61, condition = 0.65): RepairEntry {
  return {
    ticker,
    target: 'Planet {X}',
    naturalId: 'AA-123',
    lastRepair: now - age * day,
    condition,
    materials: [],
    fullMaterials: [{ material, amount: 180 }],
  };
}
const render = (component: Parameters<typeof createSSRApp>[0], props = {}) =>
  renderToString(createSSRApp(component, props));
beforeEach(() => {
  mocks.locale = 'ja';
  mocks.officialBuildings = 'Buildings';
  mocks.officialCondition = 'Condition';
  mocks.parameters = [];
  mocks.sites = [];
  mocks.buildings = [];
  mocks.ships = [];
  mocks.hasShips = false;
  mocks.foundPlanet = true;
  mocks.pkg = undefined;
  mocks.operations.mockClear();
  userData.settings.repair.threshold = 60;
  userData.settings.repair.offset = 2;
  userData.settings.repair.planetOverrides = {};
  userData.settings.burn.planetResupply = {};
  userData.settings.burn.planetPickup = {};
});

describe('repair display localization', () => {
  it.each(['ja', 'en'])('renders empty targets and empty shopping totals in %s', async locale => {
    mocks.locale = locale;
    const html = await render(REP);
    for (const text of locale === 'ja'
      ? ['購入リスト', '建物', '数量', '費用', '重量', '容積', '合計', '耐久度']
      : ['Shopping Cart', 'Buildings', 'Count', 'Cost', 'Weight', 'Volume', 'Total', 'Condition']) {
      expect(html).toContain(text);
    }
    expect(html).toContain('0 ICA');
    expect(html).toContain('0.00t');
    expect(html).toContain('0.00m³');
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it('keeps loading separate from fetched empty data', async () => {
    mocks.buildings = undefined;
    expect(await render(REP)).toContain('Loading fixture');
    mocks.buildings = [];
    expect(await render(REP)).toContain('購入リスト');
  });

  it('uses official Japanese labels, falls back from English, and leaves English locales unchanged', async () => {
    mocks.officialBuildings = '公式建物';
    mocks.officialCondition = '公式耐久度';
    expect(await render(REP)).toContain('公式耐久度');
    expect(repairText('buildings', 'Buildings', () => mocks.officialBuildings)).toBe('公式建物');
    mocks.officialCondition = 'Condition';
    expect(await render(REP)).toContain('耐久度');
    mocks.locale = 'en';
    expect(repairText('buildings', 'Buildings', () => mocks.officialBuildings)).toBe('Buildings');
    mocks.locale = 'ja';
    expect(repairText('unknown', 'New upstream label')).toBe('New upstream label');
    expect(createTranslator(() => 'ja', {})('repair.cost', 'Cost')).toBe('Cost');
  });

  it('keeps target boundaries, material quantities, costs, units and condition identical in both languages', async () => {
    mocks.buildings = [building(), building('PP2', 58), building('PP3', 57)];
    const saved = JSON.stringify(mocks.buildings);
    for (const locale of ['ja', 'en']) {
      mocks.locale = locale;
      const html = await render(REP);
      expect(html).toContain('PP1');
      expect(html).not.toContain('PP2');
      expect(html).not.toContain('PP3');
      expect(html).toContain('61.0');
      expect(html).toContain('65.0%');
      expect(html).toContain('>63<');
      expect(html).toContain('441 ICA');
      expect(html).toContain('126.00t');
      expect(html).toContain('189.00m³');
    }
    expect(JSON.stringify(mocks.buildings)).toBe(saved);
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it('retains the ship condition boundary and unmodified target names', async () => {
    mocks.hasShips = true;
    mocks.ships = [
      { ...building(), target: 'Ship {Name}', condition: 0.85, materials: [] },
      { ...building(), target: 'Excluded Ship', condition: 0.86, materials: [] },
    ];
    const html = await render(REP);
    expect(html).toContain('（船舶）');
    expect(html).toContain('Ship {Name}');
    expect(html).not.toContain('Excluded Ship');
    expect(html).toContain('85.0%');
  });

  it('retains planet overrides and translates their notice without changing values', async () => {
    mocks.sites = [{ address: 'Planet {X}' }] as unknown as PrunApi.Site[];
    userData.settings.repair.planetOverrides['AA-123'] = { threshold: 80, offset: 3 };
    const saved = JSON.stringify(userData.settings.repair);
    const html = await render(REP);
    expect(html).toContain('XIT PLSの個別設定');
    expect(html).toContain('Planet {X}');
    expect(html).toContain('>80</b>');
    expect(html).toContain('>3</b>');
    expect(JSON.stringify(userData.settings.repair)).toBe(saved);
  });

  it('localizes the entire PLS form and preserves settings', async () => {
    mocks.sites = [{ siteId: 'site', address: 'Planet {X}' }] as unknown as PrunApi.Site[];
    const saved = JSON.stringify(userData.settings);
    const html = await render(PlanetSettings);
    expect(html).toContain('修繕基準日数');
    expect(html).toContain('修繕予定日数');
    expect(html).toContain('XIT REPの既定値（60日）');
    expect(html).toContain('補充目標日数');
    expect(html).toContain('集荷船容量');
    expect(html).toContain('数値欄を空にすると個別設定が解除され');
    expect(html).toContain('惑星');
    expect(html).toContain('貨物容量（重量／容積）');
    expect(html).toContain('XIT SETの既定値（10日）');
    expect(mocks.titles.PLS).toBe('惑星別設定');
    expect(JSON.stringify(userData.settings)).toBe(saved);
  });

  it('keeps original English PLS labels, help and capacity options', async () => {
    mocks.locale = 'en';
    mocks.sites = [{ siteId: 'site', address: 'Planet {X}' }] as unknown as PrunApi.Site[];
    userData.settings.burn.planetPickup['AA-123'] = '1k/3k';
    const html = await render(PlanetSettings);
    for (const text of [
      'Planet',
      'Resupply Days',
      'Pickup',
      'Repair Threshold',
      'Repair Offset',
      'Clear any number field to remove its override',
      'Cargo size (weight / volume)',
      'default (10 days)',
      'default (60 days)',
    ]) {
      expect(html).toContain(text);
    }
    expect(html).toContain('value="1k/3k" selected');
    expect(html).toContain('1kt / 3km³');
    expect(html).toContain('value="500/500"');
    expect(html).not.toContain('修繕基準日数');
    expect(createTranslator(() => 'en')('planets.title', 'PLANET SETTINGS')).toBe(
      'PLANET SETTINGS',
    );
  });

  it('uses the same short repair labels in REP and PLS with Japanese-only additional REP tooltips', async () => {
    mocks.sites = [{ siteId: 'site', address: 'Planet {X}' }] as unknown as PrunApi.Site[];
    const rep = await render(REP);
    const pls = await render(PlanetSettings);
    for (const text of ['修繕基準日数', '修繕予定日数']) {
      expect(rep).toContain(text);
      expect(pls).toContain(text);
    }
    expect(rep).toContain('data-tooltip="建設・最終修繕');
    expect(pls).toContain('対象の抽出と必要資材の見積もり');
    mocks.locale = 'en';
    const english = await render(REP);
    expect(english).toContain('Age Threshold');
    expect(english).toContain('Time Offset');
    expect(english).not.toContain('data-tooltip=');
  });

  it('preserves zero overrides, per-field clearing and defaults through the actual PLS models', async () => {
    mocks.sites = [{ siteId: 'site', address: 'Planet {X}' }] as unknown as PrunApi.Site[];
    let state!: {
      rows: {
        value: {
          resupply: { value: number | undefined };
          pickup: { value: string | undefined };
          repairThreshold: { value: number | undefined };
          repairOffset: { value: number | undefined };
        }[];
      };
    };
    await render({
      setup() {
        state = PlanetSettings.setup!(
          {},
          { expose: () => undefined, emit: () => undefined, slots: {}, attrs: {} },
        ) as unknown as typeof state;
        return () => h('div');
      },
    });
    const row = state.rows.value[0];
    const defaults = {
      threshold: userData.settings.repair.threshold,
      offset: userData.settings.repair.offset,
      resupply: userData.settings.burn.resupply,
    };
    expect(row.repairThreshold.value).toBeUndefined();
    row.repairThreshold.value = 0;
    row.repairOffset.value = 5;
    expect(userData.settings.repair.planetOverrides['AA-123']).toEqual({ threshold: 0, offset: 5 });
    row.repairThreshold.value = undefined;
    expect(userData.settings.repair.planetOverrides['AA-123']).toEqual({ offset: 5 });
    row.repairOffset.value = undefined;
    expect(userData.settings.repair.planetOverrides['AA-123']).toBeUndefined();
    row.resupply.value = 0;
    expect(userData.settings.burn.planetResupply['AA-123']).toBe(0);
    row.resupply.value = undefined;
    expect(userData.settings.burn.planetResupply['AA-123']).toBeUndefined();
    row.pickup.value = '1k/3k';
    expect(userData.settings.burn.planetPickup['AA-123']).toBe('1k/3k');
    row.pickup.value = '';
    expect(userData.settings.burn.planetPickup['AA-123']).toBeUndefined();
    expect({
      threshold: userData.settings.repair.threshold,
      offset: userData.settings.repair.offset,
      resupply: userData.settings.burn.resupply,
    }).toEqual(defaults);
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it('translates PLS empty data separately from loading and falls back for unknown entries', async () => {
    expect(await render(PlanetSettings)).toContain('拠点がありません');
    mocks.locale = 'en';
    expect(await render(PlanetSettings)).toContain('No bases yet');
    mocks.sites = undefined;
    expect(await render(PlanetSettings)).toContain('Loading fixture');
    expect(createTranslator(() => 'ja', {})('planets.pickup', 'Pickup')).toBe('Pickup');
  });

  it('keeps default shared purchase-table labels English without REP slots', async () => {
    const html = await render(MaterialPurchaseTable, { materials: [{ material, amount: 5 }] });
    for (const text of ['Count', 'Cost', 'Weight', 'Volume', 'Actions', 'Total']) {
      expect(html).toContain(text);
    }
    expect(html).not.toContain('費用');
    expect(html).toContain('35 ICA');
  });

  it('keeps the shared purchase list collapsed when requested', async () => {
    const html = await render(MaterialPurchaseTable, {
      materials: [{ material: { ...material, ticker: 'UniqueTicker' }, amount: 5 }],
      collapsible: true,
      collapsedByDefault: true,
    });
    expect(html).not.toContain('UniqueTicker');
    expect(html).toContain('35 ICA');
  });

  it('preserves the generated repair package byte for byte across languages', async () => {
    const snapshots: string[] = [];
    for (const locale of ['ja', 'en']) {
      mocks.locale = locale;
      mocks.parameters = ['AA-123'];
      await render(RepairActWindow);
      snapshots.push(JSON.stringify(mocks.pkg));
      expect(mocks.pkg?.global.name).toBe('Repair: Planet {X}');
      expect(mocks.pkg?.groups[0]).toEqual({
        type: 'Repair',
        name: 'Repair',
        planet: 'Planet {X}',
        days: 'Configure on Execution',
        advanceDays: 'Configure on Execution',
      });
      expect(mocks.pkg?.actions.map(x => x.type)).toEqual(['CX Buy', 'MTRA']);
    }
    expect(snapshots[0]).toBe(snapshots[1]);
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it('escapes a missing planet name and maintains the English message', async () => {
    mocks.foundPlanet = false;
    mocks.parameters = ['<Planet>{X}'];
    expect(await render(RepairActWindow)).toContain('惑星「&lt;Planet&gt;{X}」が見つかりません。');
    mocks.locale = 'en';
    expect(await render(RepairActWindow)).toContain(
      'Planet &quot;&lt;Planet&gt;{X}&quot; not found.',
    );
    expect(mocks.pkg).toBeUndefined();
  });

  it('reuses ACT repair configuration with its existing default calculations', async () => {
    mocks.sites = [];
    const config: { days?: number; advanceDays?: number } = {};
    const data = {
      type: 'Repair',
      planet: 'Planet {X}',
      days: 'Configure on Execution',
      advanceDays: 'Configure on Execution',
    };
    const html = await render(RepairConfigure, { data, config });
    expect(html).toContain('経過日数のしきい値');
    expect(html).toContain('修繕までの日数');
    expect(config).toEqual({ days: 58, advanceDays: 1 });
    expect(mocks.operations).not.toHaveBeenCalled();
  });

  it('localizes registration titles without changing commands or interpolated names', () => {
    expect(mocks.titles.REP).toBe('修繕管理');
    const title = mocks.titles.REPAIRACT as (parameters: string[]) => string;
    expect(title([])).toBe('修繕アクション');
    expect(title(['AA-123'])).toBe('修繕アクション - Planet {X}');
    mocks.locale = 'en';
    expect(title([])).toBe('REPAIR ACTION');
    expect(title(['AA-123'])).toBe('REPAIR ACTION - Planet {X}');
  });
});
