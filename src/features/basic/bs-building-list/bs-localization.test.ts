import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, type Component, type Slots } from 'vue';
import { renderToString } from 'vue/server-renderer';
import BuildingCountSection from './BuildingCountSection.vue';
import {
  baseBuildingsText,
  baseWarehouseText,
  baseAlarmText,
} from '@src/infrastructure/i18n/base-text';
import '../bs-warehouse-button';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  missing: false,
  buildingsLabel: 'Buildings',
  warehouseLabel: 'Warehouse',
  platforms: [] as { module: { reactorTicker: string } }[],
  warehouse: undefined as { storeId: string } | undefined,
  store: undefined as { id: string } | undefined,
  init: undefined as (() => void) | undefined,
  ready: undefined as ((tile: PrunTile) => void) | undefined,
  view: undefined as Component | undefined,
  click: undefined as ((event: MouseEvent) => void) | undefined,
  show: vi.fn(),
  companion: vi.fn(),
  size: vi.fn(),
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  const normal = createTranslator(() => mocks.locale);
  const fallback = createTranslator(() => mocks.locale, {});
  return {
    t: (...args: Parameters<typeof normal>) => (mocks.missing ? fallback : normal)(...args),
    getExtensionLocale: () => mocks.locale,
  };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    BuildingRepairAssistant: { buildings: () => mocks.buildingsLabel },
    StoreName: { warehouse: () => mocks.warehouseLabel },
  },
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: {
    getByPlanetNaturalId: () => ({ platforms: mocks.platforms }),
  },
}));
vi.mock('@src/infrastructure/prun-api/data/warehouses', () => ({
  warehousesStore: {
    getByEntityNaturalId: () => mocks.warehouse,
  },
}));
vi.mock('@src/infrastructure/prun-api/data/storage', () => ({
  storagesStore: {
    getById: () => mocks.store,
  },
}));
vi.mock('@src/features/feature-registry', () => ({
  default: {
    add: (_url: string, init: () => void) => {
      mocks.init = init;
    },
  },
}));
vi.mock('@src/infrastructure/prun-ui/tiles', () => ({
  default: {
    observe: (_command: string, ready: (tile: PrunTile) => void) => {
      mocks.ready = ready;
    },
  },
}));
vi.mock('@src/utils/select-dom', () => ({ $$: () => ({}) }));
vi.mock('@src/utils/observable', () => ({
  subscribe: (_source: unknown, callback: (node: object) => void) => callback({}),
}));
vi.mock('@src/utils/vue-fragment-app', () => ({
  createFragmentApp: (view: Component) => {
    mocks.view = view;
    return { appendTo: () => undefined };
  },
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: mocks.show }));
vi.mock('@src/infrastructure/prun-ui/companion-buffer', () => ({
  openCompanionBuffer: mocks.companion,
}));
vi.mock('@src/infrastructure/prun-ui/buffer-sizes', () => ({
  increaseDefaultBufferSize: mocks.size,
}));
vi.mock('@src/components/BuildingIcon.vue', () => ({
  default: {
    props: ['ticker', 'amount', 'size'],
    template: '<span :data-ticker="ticker" :data-amount="amount" :data-size="size" />',
  },
}));
vi.mock('@src/components/PrunButton.vue', () => ({
  default: {
    props: ['onClick'],
    setup: (props: { onClick: typeof mocks.click }, { slots }: { slots: Slots }) => {
      mocks.click = props.onClick;
      return () => h('button', slots.default?.());
    },
  },
}));
beforeEach(() => {
  mocks.locale = 'ja';
  mocks.missing = false;
  mocks.buildingsLabel = 'Buildings';
  mocks.warehouseLabel = 'Warehouse';
  mocks.platforms = [];
  mocks.store = undefined;
  mocks.warehouse = undefined;
  mocks.view = undefined;
  mocks.click = undefined;
  mocks.show.mockClear();
  mocks.companion.mockClear();
  mocks.size.mockClear();
});

describe('official BS extension additions', () => {
  it('prefers official Japanese labels, falls back from English, and keeps exact English casing', () => {
    expect(baseBuildingsText()).toBe('建物');
    expect(baseWarehouseText()).toBe('倉庫');
    mocks.buildingsLabel = '公式建物';
    mocks.warehouseLabel = '公式倉庫';
    expect(baseBuildingsText()).toBe('公式建物');
    expect(baseWarehouseText()).toBe('公式倉庫');
    mocks.locale = 'en';
    expect(baseBuildingsText()).toBe('Buildings');
    expect(baseBuildingsText('BUILDINGS')).toBe('BUILDINGS');
    expect(baseWarehouseText()).toBe('WAREHOUSE');
    expect(baseWarehouseText('War')).toBe('War');
  });

  it('preserves sorted tickers and building counts across languages', async () => {
    mocks.platforms = ['SME', 'EXT', 'SME', 'FRM'].map(reactorTicker => ({
      module: { reactorTicker },
    }));
    const original = JSON.stringify(mocks.platforms);
    for (const locale of ['ja', 'en']) {
      mocks.locale = locale;
      const html = await renderToString(
        createSSRApp(BuildingCountSection, { naturalId: 'AA-123' }),
      );
      expect(html).toContain(locale === 'ja' ? '建物' : 'Buildings');
      expect(
        [...html.matchAll(/data-ticker="([^"]*)" data-amount="([^"]*)"/g)].map(x => [x[1], x[2]]),
      ).toEqual([
        ['EXT', '1'],
        ['FRM', '1'],
        ['SME', '2'],
      ]);
    }
    expect(JSON.stringify(mocks.platforms)).toBe(original);
  });

  it('renders an empty building list without inventing buildings or commands', async () => {
    const html = await renderToString(createSSRApp(BuildingCountSection, { naturalId: 'AA-123' }));
    expect(html).toContain('建物');
    expect(html).not.toContain('data-ticker');
    expect(mocks.show).not.toHaveBeenCalled();
  });

  it.each([
    [false, false, 'WAR AA-123'],
    [false, true, 'WAR AA-123'],
    [true, false, 'INV 12345678'],
    [true, true, 'INV 12345678'],
  ])(
    'preserves warehouse navigation (inventory=%s, shift=%s)',
    async (hasStore, shift, command) => {
      mocks.warehouse = hasStore ? { storeId: '12345678-rest' } : undefined;
      mocks.store = hasStore ? { id: '12345678-rest' } : undefined;
      mocks.init!();
      expect(mocks.size).toHaveBeenCalledWith('BS', { width: 90 });
      const tile = { parameter: 'AA-123', anchor: {} } as PrunTile;
      mocks.ready!(tile);
      expect(await renderToString(createSSRApp(mocks.view!))).toContain('倉庫');
      mocks.click!({ shiftKey: shift } as MouseEvent);
      if (shift) {
        expect(mocks.companion).toHaveBeenCalledWith(tile, command);
        expect(mocks.show).not.toHaveBeenCalled();
      } else {
        expect(mocks.show).toHaveBeenCalledWith(command);
        expect(mocks.companion).not.toHaveBeenCalled();
      }
      mocks.locale = 'en';
      expect(await renderToString(createSSRApp(mocks.view!))).toContain('WAREHOUSE');
    },
  );

  it('does not add a warehouse button for a BS tile without a parameter', () => {
    mocks.init!();
    mocks.ready!({ parameter: undefined } as PrunTile);
    expect(mocks.view).toBeUndefined();
  });
});

describe('base alarm display adapter', () => {
  it.each([
    ['Storage full (weight)', '在庫容量が満杯です（重量）'],
    ['Storage full (volume)', '在庫容量が満杯です（容積）'],
    ['Fills in 2d, before next resupply (5d)', '2日で容量に達する'],
    ['Fills in 0d, before next resupply (∞)', '次回補充（∞）'],
    ['Pickup ready: 500t / 400m³ fills a 500/500 ship (weight)', '集荷可能：500t / 400m³'],
    [
      'Pickup ready within 24h: 100t / 200m³ now, 500t / 600m³ in 24h - fills a 500/500 ship (volume)',
      '24時間以内に集荷可能',
    ],
  ])('translates a known reason without changing English values: %s', (reason, japanese) => {
    expect(baseAlarmText(reason)).toContain(japanese);
    mocks.locale = 'en';
    expect(baseAlarmText(reason)).toBe(reason);
  });

  it('preserves undefined and unknown upstream formats', () => {
    expect(baseAlarmText(undefined)).toBeUndefined();
    expect(baseAlarmText('New upstream alarm {raw}')).toBe('New upstream alarm {raw}');
  });

  it('falls back to the complete English alarm when its Japanese template is absent', () => {
    mocks.missing = true;
    for (const reason of ['Storage full (weight)', 'Fills in 2d, before next resupply (5d)']) {
      expect(baseAlarmText(reason)).toBe(reason);
    }
  });
});
