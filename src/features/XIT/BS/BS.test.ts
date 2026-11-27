import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, type Slots } from 'vue';
import { renderToString } from 'vue/server-renderer';
import BS from './BS.vue';
import BaseRow from './BaseRow.vue';
import { featureDescription } from '../SET/feature-text';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  sites: [] as PrunApi.Site[] | undefined,
  show: vi.fn(),
  storageAlarm: { level: 'red', reason: 'Storage full (weight)' } as {
    level: string;
    reason: string;
    days?: number;
  },
  pickup: { reason: 'Pickup ready: 500t / 400m³ fills a 500/500 ship (weight)' },
  bars: [] as { alarmReason?: string; onClickCmd: string }[],
  buttons: [] as { text: string; click?: (event: MouseEvent) => void }[],
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    ProductionLines: { table: { header: { planet: () => 'Planet' } } },
    BuildingRepairAssistant: { buildings: () => 'Buildings' },
    StoreName: { warehouse: () => 'Warehouse' },
  },
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: {
    all: {
      get value() {
        return mocks.sites;
      },
    },
    getByPlanetNaturalId: () => mocks.sites?.[0],
  },
}));
vi.mock('@src/infrastructure/prun-api/data/storage', () => ({
  storagesStore: { getByAddressableId: () => [{ id: 'store-id' }] },
}));
vi.mock('@src/infrastructure/prun-api/data/warehouses', () => ({
  warehousesStore: { getByEntityNaturalId: () => undefined },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNameFromAddress: () => 'Planet {Name}',
  getEntityNaturalIdFromAddress: () => 'AA-123',
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: mocks.show }));
vi.mock('@src/hooks/use-xit-parameters', () => ({ useXitParameters: () => [] }));
vi.mock('@src/core/planet-natural-id', () => ({
  convertToPlanetNaturalId: (name: string) => name,
}));
vi.mock('@src/store/user-data-tiles', async () => {
  const { ref } = await import('vue');
  return {
    useTileState: (key: string, initial: unknown) =>
      ref(key === 'expandedBurns' ? ['AA-123'] : initial),
  };
});
vi.mock('@src/core/burn', () => ({ getPlanetBurn: () => ({ burn: [] }) }));
vi.mock('@src/features/XIT/BURN/utils', () => ({
  countDays: () => 3.5,
  burnDaysClass: () => ({}),
  formatBurnDays: () => '3.5',
}));
vi.mock('@src/core/repair', () => ({ getPlanetRepairAge: () => 61 }));
vi.mock('@src/core/buildings', () => ({ getRepairOffset: () => 10, getRepairThreshold: () => 60 }));
vi.mock('@src/core/production', () => ({ getPlanetProduction: () => ({ production: [] }) }));
vi.mock('@src/core/storage-analysis', () => ({
  getStorageAlarmLevel: () => mocks.storageAlarm,
  getPickupAlarm: () => mocks.pickup,
}));
vi.mock('@src/utils/dayjs', async () => ({ timestampEachMinute: (await import('vue')).ref(1000) }));
vi.mock('@src/utils/format', () => ({ fixed1: (value: number) => value.toFixed(1) }));
vi.mock('@src/components/planet-context-menu/planet-context-menu', () => ({
  planetContextMenu: { showMenu: vi.fn() },
}));
vi.mock('@src/components/LoadingSpinner.vue', () => ({
  default: { template: '<span>Loading fixture</span>' },
}));
vi.mock('@src/features/XIT/BURN/MaterialList.vue', () => ({
  default: { template: '<tr><td>RAT</td></tr>' },
}));
vi.mock('@src/components/PrunLink.vue', () => ({
  default: {
    props: ['command'],
    template: '<a :data-command="command"><slot /></a>',
  },
}));
vi.mock('@src/components/InvBar.vue', () => ({
  default: {
    props: ['alarmReason', 'onClickCmd'],
    setup: (props: { alarmReason?: string; onClickCmd: string }) => {
      mocks.bars.push(props);
      return () => h('div', { 'data-alarm': props.alarmReason });
    },
  },
}));
vi.mock('@src/components/PrunButton.vue', () => ({
  default: {
    props: ['onClick'],
    setup:
      (props: { onClick?: (event: MouseEvent) => void }, { slots }: { slots: Slots }) =>
      () => {
        const content = slots.default?.();
        mocks.buttons.push({
          text:
            content
              ?.map(x => String(x.children ?? ''))
              .join('')
              .trim() ?? '',
          click: props.onClick,
        });
        return h('button', content);
      },
  },
}));
beforeEach(() => {
  mocks.locale = 'ja';
  mocks.sites = [];
  mocks.show.mockClear();
  mocks.bars = [];
  mocks.buttons = [];
  mocks.storageAlarm = { level: 'red', reason: 'Storage full (weight)' };
});
const rowProps = {
  siteId: 'site-id',
  naturalId: 'AA-123',
  planetName: 'Planet {Name}',
  storeId: 'store-id',
  showCmds: true,
  showBurn: true,
  showProd: true,
  showRepair: true,
  showInv: true,
  showWar: true,
};

describe('XIT BS presentation', () => {
  it.each(['ja', 'en'])('renders empty and unloaded states in %s', async locale => {
    mocks.locale = locale;
    const html = await renderToString(createSSRApp(BS));
    expect(html).toContain(locale === 'ja' ? '惑星' : 'Planet');
    expect(html).toContain(locale === 'ja' ? '倉庫' : 'War');
    expect(html).toContain(locale === 'ja' ? '残存日数' : 'Burn');
    expect(html).toContain(locale === 'ja' ? '経過日数' : 'Rep');
    mocks.sites = undefined;
    expect(await renderToString(createSSRApp(BS))).toContain('Loading fixture');
  });

  it('localizes row controls and expanded BURN headers while retaining identifiers and numbers', async () => {
    const html = await renderToString(createSSRApp(BaseRow, rowProps));
    for (const label of [
      '建物',
      '建設',
      '労働者',
      '専門家',
      '補充',
      '在庫',
      '日次収支',
      '補充必要量',
      '残存日数',
    ]) {
      expect(html).toContain(label);
    }
    expect(html).toContain('Planet {Name}');
    expect(html).toContain('BS AA-123');
    expect(html).toContain('3.5');
    expect(html).toContain('61');
    expect(html).toContain('RAT');
    mocks.buttons.find(x => x.text === '建物')?.click?.({} as MouseEvent);
    expect(mocks.show).toHaveBeenCalledWith('BBL site-id');
    mocks.buttons.find(x => x.text === '建設')?.click?.({} as MouseEvent);
    expect(mocks.show).toHaveBeenCalledWith('BBC AA-123');
  });

  it('retains original English controls and headings', async () => {
    mocks.locale = 'en';
    const html = await renderToString(createSSRApp(BaseRow, rowProps));
    for (const label of [
      'BUILDINGS',
      'CONSTRUCT',
      'WORKFORCE',
      'EXPERTS',
      'RES',
      'Inv',
      'Burn',
      'Need',
      'Days',
    ]) {
      expect(html).toContain(label);
    }
  });

  it('passes translated alarm props and attributes without mutating raw reasons or inventory commands', async () => {
    const original = JSON.stringify([mocks.storageAlarm, mocks.pickup]);
    const html = await renderToString(createSSRApp(BaseRow, rowProps));
    expect(mocks.bars[0].alarmReason).toBe('在庫容量が満杯です（重量）');
    expect(mocks.bars[0].onClickCmd).toBe('INV store-id');
    expect(html).toContain('data-tooltip="集荷可能：500t / 400m³');
    expect(JSON.stringify([mocks.storageAlarm, mocks.pickup])).toBe(original);
    mocks.storageAlarm = {
      level: 'yellow',
      reason: 'Fills in 2d, before next resupply (5d)',
      days: 2,
    };
    const yellow = await renderToString(createSSRApp(BaseRow, rowProps));
    expect(yellow).toContain('data-tooltip="2日で容量に達する');
    expect(yellow).toContain('2.0');
  });

  it('keeps sorting and planet filtering state and commands unchanged', async () => {
    mocks.sites = [{ siteId: 'site-id', address: {} }] as PrunApi.Site[];
    type State = {
      sortKey: { value: string };
      sortDirection: { value: string };
      planetFilter: { value: string };
      filteredBases: { value: unknown[] };
      setSort: (key: string) => void;
    };
    let state!: State;
    await renderToString(
      createSSRApp({
        setup() {
          state = BS.setup!(
            {},
            { expose: () => undefined, emit: () => undefined, attrs: {}, slots: {} },
          ) as unknown as State;
          return () => h('div');
        },
      }),
    );
    expect(state.sortKey.value).toBe('burn');
    state.setSort('name');
    expect(state.sortKey.value).toBe('name');
    expect(state.sortDirection.value).toBe('asc');
    state.setSort('name');
    expect(state.sortDirection.value).toBe('desc');
    state.planetFilter.value = 'AA-123';
    expect(state.filteredBases.value).toHaveLength(1);
    state.planetFilter.value = 'nonexistent';
    expect(state.filteredBases.value).toEqual([]);
  });

  it('keeps SET feature descriptions consistent and their source registration text unchanged', () => {
    expect(
      featureDescription({
        id: 'bs-building-list',
        description: 'BS: Adds a building summary list.',
      }),
    ).toContain('建物');
    expect(
      featureDescription({
        id: 'bs-warehouse-button',
        description: 'BS: Adds a "Warehouse" button.',
      }),
    ).toContain('倉庫');
  });
});
