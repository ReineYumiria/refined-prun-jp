import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createRenderer,
  createSSRApp,
  h,
  nextTick,
  reactive,
  ssrContextKey,
  type Ref,
  type Slots,
} from 'vue';
import { renderToString } from 'vue/server-renderer';
import Quickstart from './Quickstart.vue';

interface Row {
  address: string;
  storeId?: string;
}
const mocks = vi.hoisted(() => ({
  locale: 'ja',
  data: { warehouses: undefined as Row[] | undefined, sites: undefined as Row[] | undefined },
  packages: [] as UserData.ActionPackageData[],
  open: vi.fn(),
  storeAvailable: true,
  button: undefined as { disabled?: boolean; onClick?: () => void } | undefined,
  selects: [] as {
    modelValue?: string;
    options: (string | { label: string; value: string })[];
    'onUpdate:modelValue'?: (value: string) => void;
  }[],
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({ L: {} }));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/store/user-data', () => ({
  userData: {
    settings: { burn: { resupply: 10 } },
    get actionPackages() {
      return mocks.packages;
    },
  },
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: mocks.open }));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: {
    all: {
      get value() {
        return mocks.data.sites;
      },
    },
  },
}));
vi.mock('@src/infrastructure/prun-api/data/warehouses', () => ({
  warehousesStore: {
    all: {
      get value() {
        return mocks.data.warehouses;
      },
    },
    getByEntityNaturalId: (id: string) => mocks.data.warehouses?.find(x => x.address === id),
  },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNameFromAddress: (address: string) => address,
  getEntityNaturalIdFromAddress: (address: string) => address,
  getLocationLineFromAddress: (address: string) => ({
    type: address === 'planetary-warehouse' ? 'PLANET' : 'STATION',
  }),
}));
vi.mock('@src/infrastructure/prun-api/data/storage', () => ({
  storagesStore: {
    getById: (id: string) => (mocks.storeAvailable ? { id } : undefined),
  },
}));
vi.mock('./actions/utils', () => ({ serializeStorage: () => 'ANT Warehouse' }));
vi.mock('@src/components/forms/SelectInput.vue', () => ({
  default: {
    props: ['modelValue', 'options', 'onUpdate:modelValue'],
    setup: (props: (typeof mocks.selects)[number]) => () => {
      mocks.selects.push(props);
      return h('select', { value: props.modelValue });
    },
  },
}));
vi.mock('@src/components/forms/TextInput.vue', () => ({ default: { render: () => h('input') } }));
vi.mock('@src/components/forms/NumberInput.vue', () => ({ default: { render: () => h('input') } }));
vi.mock('@src/components/PrunButton.vue', () => ({
  default: {
    props: ['disabled', 'onClick'],
    setup:
      (props: NonNullable<typeof mocks.button>, { slots }: { slots: Slots }) =>
      () => {
        mocks.button = props;
        return h('button', { disabled: props.disabled }, slots.default?.());
      },
  },
}));

interface TestNode {
  parent: TestNode | null;
  children: TestNode[];
  text: string;
}
const node = (text = ''): TestNode => ({ parent: null, children: [], text });
const renderer = createRenderer<TestNode, TestNode>({
  createElement: () => node(),
  createText: node,
  createComment: node,
  setText: (x, text) => {
    x.text = text;
  },
  setElementText: (x, text) => {
    x.text = text;
  },
  parentNode: x => x.parent,
  nextSibling: x => x.parent?.children[x.parent.children.indexOf(x) + 1] ?? null,
  patchProp: () => undefined,
  insert: (x, parent, anchor) => {
    x.parent = parent;
    const index = anchor ? parent.children.indexOf(anchor) : -1;
    parent.children.splice(index < 0 ? parent.children.length : index, 0, x);
  },
  remove: x => {
    if (x.parent) {
      x.parent.children.splice(x.parent.children.indexOf(x), 1);
    }
  },
});
beforeEach(() => {
  mocks.locale = 'ja';
  mocks.data = reactive({
    warehouses: undefined as Row[] | undefined,
    sites: undefined as Row[] | undefined,
  });
  mocks.packages = [];
  mocks.open.mockClear();
  mocks.button = undefined;
  mocks.selects = [];
  mocks.storeAvailable = true;
});

describe('ACT Quickstart initial rendering', () => {
  it.each(['ja', 'en'])(
    'renders the full form before warehouse data is loaded in %s',
    async locale => {
      mocks.locale = locale;
      const html = await renderToString(createSSRApp(Quickstart));
      expect(html).toContain(locale === 'ja' ? '購入元のCX' : 'CX to Resupply From');
      expect(html).toContain(locale === 'ja' ? '補充日数' : 'Resupply Days');
      expect(mocks.button?.disabled).toBe(true);
      mocks.button?.onClick?.();
      expect(mocks.packages).toEqual([]);
      expect(mocks.open).not.toHaveBeenCalled();
    },
  );

  it.each([{ rows: [] }, { rows: [{ address: 'planetary-warehouse' }] }])(
    'renders when no station warehouse is available: %j',
    async ({ rows }) => {
      mocks.data.warehouses = rows;
      mocks.data.sites = [{ address: 'Planet A' }];
      expect(await renderToString(createSSRApp(Quickstart))).toContain('購入元のCX');
      expect(mocks.button?.disabled).toBe(true);
    },
  );

  it('initializes late data, preserves valid user selections, and clears unavailable choices', async () => {
    let state!: {
      cx: Ref<string | undefined>;
      planet: Ref<string | undefined>;
      canCreate: Ref<boolean>;
      onCreateClick: () => void;
    };
    // Run the real setup in a live effect scope; Vitest compiles SFC templates for SSR.
    const app = renderer.createApp({
      setup() {
        state = Quickstart.setup!(
          {},
          { expose: () => undefined, emit: () => undefined, attrs: {}, slots: {} },
        ) as unknown as typeof state;
        return () => h('div');
      },
    });
    app.provide(ssrContextKey, { modules: new Set() });
    app.mount(node());
    try {
      expect(state.canCreate.value).toBe(false);
      mocks.data.warehouses = [
        { address: 'ANT', storeId: 'warehouse-store' },
        { address: 'BEN', storeId: 'second-store' },
      ];
      mocks.data.sites = [{ address: 'Planet A' }];
      await nextTick();
      expect(state.cx.value).toBe('ANT');
      expect(state.planet.value).toBe('Planet A');
      expect(state.canCreate.value).toBe(true);
      state.cx.value = 'BEN';
      await nextTick();
      mocks.data.warehouses = [...mocks.data.warehouses];
      await nextTick();
      expect(state.cx.value).toBe('BEN');
      mocks.data.warehouses = [];
      await nextTick();
      expect(state.cx.value).toBeUndefined();
      expect(state.canCreate.value).toBe(false);
      state.onCreateClick();
      expect(mocks.packages).toEqual([]);
    } finally {
      app.unmount();
    }
  });

  it('keeps the existing generated package format with valid inputs', async () => {
    mocks.data.warehouses = [{ address: 'ANT', storeId: 'warehouse-store' }];
    mocks.data.sites = [{ address: 'Planet A' }];
    await renderToString(createSSRApp(Quickstart));
    expect(mocks.button?.disabled).toBe(false);
    mocks.button?.onClick?.();
    expect(mocks.packages).toEqual([
      {
        global: { name: 'Base Resupply 10d' },
        groups: [
          { name: 'Resupply', type: 'Resupply', planet: 'Planet A', days: 10, useBaseInv: true },
        ],
        actions: [
          {
            name: 'Buy Missing Materials',
            type: 'CX Buy',
            group: 'Resupply',
            exchange: 'AI1',
            useCXInv: true,
          },
          {
            name: 'Select your ship in the "To" field ↓',
            type: 'MTRA',
            group: 'Resupply',
            origin: 'ANT Warehouse',
            dest: 'Configure on Execution',
          },
        ],
      },
    ]);
    expect(mocks.open).toHaveBeenCalledWith('XIT ACT_Base_Resupply_10d');
  });

  it('does not save a package if the selected warehouse inventory is not available', async () => {
    mocks.data.warehouses = [{ address: 'ANT', storeId: 'warehouse-store' }];
    mocks.data.sites = [{ address: 'Planet A' }];
    mocks.storeAvailable = false;
    await renderToString(createSSRApp(Quickstart));
    mocks.button?.onClick?.();
    expect(mocks.packages).toEqual([]);
    expect(mocks.open).not.toHaveBeenCalled();
  });
});
