import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref, reactive, watchEffect, type WatchStopHandle } from 'vue';
import { applyInitialUserData, userData } from '@src/store/user-data';
import { initializeDateTimeFormatting, formatEta } from '@src/utils/format';
import { userDataStore } from '@src/infrastructure/prun-api/data/user-data';

type Fixture = {
  id: string;
  textContent: string;
  attributes: Map<string, string>;
  children: Fixture[];
  query: Record<string, Fixture | undefined>;
  lists: Record<string, Fixture[]>;
  closest: () => Fixture;
  append: (value: unknown) => void;
  setAttribute: (key: string, value: string) => void;
  removeAttribute: (key: string) => void;
};
const mocks = vi.hoisted(() => ({
  ready: new Map<string, (tile: unknown) => void>(),
  nodes: [] as { element: Fixture; text: { value: string | undefined } }[],
  stops: [] as WatchStopHandle[],
  to: 0 as number | undefined,
  line: undefined as unknown as PrunApi.ProductionLine,
}));
function node(id = 'order'): Fixture {
  const attributes = new Map<string, string>();
  const result: Fixture = {
    id,
    textContent: '0',
    attributes,
    children: [],
    query: {},
    lists: {},
    closest: () => result,
    append: () => {},
    setAttribute: (k, v) => {
      attributes.set(k, v);
    },
    removeAttribute: k => {
      attributes.delete(k);
    },
  };
  return result;
}
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({
  userDataStore: reactive({ preferredLocale: 'en_GB' }),
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { ownCurrency: ref('ICA') },
}));
vi.mock('@src/features/feature-registry', () => ({
  default: { add: (_path: string, init: () => void) => init() },
}));
vi.mock('@src/infrastructure/prun-ui/tiles', () => ({
  default: {
    observe: (commands: string | string[], ready: (tile: unknown) => void) => {
      for (const command of Array.isArray(commands) ? commands : [commands]) {
        mocks.ready.set(command, ready);
      }
    },
  },
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({
  C: new Proxy(
    {},
    {
      get: (_o, namespace: string) =>
        new Proxy({}, { get: (_o, key: string) => namespace + '.' + key }),
    },
  ),
}));
vi.mock('@src/infrastructure/prun-ui/refined-prun-css', () => ({ applyCssRule: vi.fn() }));
vi.mock('@src/infrastructure/prun-ui/tagger', () => ({ ElementTag: { FLT_ETA_CELL: 'eta-cell' } }));
vi.mock('@src/utils/select-dom', () => ({
  $$: (base: Fixture, key: string) => ({
    subscribe: (callback: (value: Fixture) => void) => {
      for (const value of base.lists[key] ?? []) {
        callback(value);
      }
    },
  }),
  _$: (base: Fixture, key: string) => base.query[key],
  _$$: (base: Fixture, key: string) => base.lists[key] ?? [],
}));
vi.mock('@src/utils/reactive-dom', () => ({
  refTextContent: (element: Fixture) => ref(element.textContent),
  refAttributeValue: () => ref('1'),
}));
vi.mock('@src/infrastructure/prun-ui/attributes', () => ({
  refPrunId: (element: Fixture) => ref(element.id),
}));
vi.mock('@src/utils/reactive-element', () => {
  const create = (_owner: unknown, text: { value: string | undefined }) => {
    const element = node();
    mocks.nodes.push({ element, text });
    return element;
  };
  return { createReactiveSpan: create, createReactiveDiv: create };
});
vi.mock('@src/utils/keep-last', () => ({ keepLast: vi.fn() }));
vi.mock('@src/utils/watch', () => ({
  watchEffectWhileNodeAlive: (_owner: unknown, effect: () => void) => {
    const stop = watchEffect(effect);
    mocks.stops.push(stop);
    return stop;
  },
}));
vi.mock('@src/utils/dayjs', () => ({ timestampEachMinute: ref(Date.parse('2026-12-31T18:00Z')) }));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: { find: () => ({ siteId: 'site' }), getById: () => ({ siteId: 'site' }) },
}));
vi.mock('@src/infrastructure/prun-api/data/production', () => ({
  productionStore: { getById: () => mocks.line, getBySiteId: () => [mocks.line] },
}));
vi.mock('@src/infrastructure/prun-api/data/ships', () => ({
  shipsStore: {
    getById: () => ({ flightId: 'flight' }),
    getByRegistration: () => ({ flightId: 'flight' }),
  },
}));
vi.mock('@src/infrastructure/prun-api/data/flights', () => ({
  flightsStore: {
    getById: () => ({
      arrival: { timestamp: mocks.to },
      segments: [{ arrival: { timestamp: mocks.to } }],
    }),
  },
}));
vi.mock('@src/infrastructure/prun-api/data/flight-plans', () => ({
  flightPlansStore: { getById: () => undefined },
}));
import './flt-arrival-eta';
import './sfc-flight-eta';
import './prod-order-eta';
import './prodq-order-eta';
import './prodco-order-eta';
const now = Date.parse('2026-12-31T18:00Z');
const target = now + 3600000;
beforeEach(() => {
  applyInitialUserData();
  userData.settings.time = '24H';
  userDataStore.preferredLocale = 'en_GB';
  vi.stubGlobal('navigator', { language: 'en-GB' });
  vi.useFakeTimers();
  vi.setSystemTime(now);
  mocks.nodes.length = 0;
  mocks.to = target;
  mocks.line = {
    capacity: 1,
    orders: [{ id: 'order', duration: { millis: 3600000 }, completion: { timestamp: target } }],
    productionTemplates: [{ duration: { millis: 3600000 }, inputFactors: [], outputFactors: [] }],
  } as unknown as PrunApi.ProductionLine;
});
afterEach(() => {
  for (const stop of mocks.stops.splice(0)) {
    stop();
  }
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
function render(command: string) {
  const anchor = node();
  const row = node();
  const slot = node();
  const table = node();
  row.children = Array.from({ length: 6 }, () => node());
  row.children[5] = slot;
  table.lists.tr = [row];
  if (command === 'FLT') {
    const cell = node();
    cell.closest = () => row;
    cell.attributes.set('data-tooltip', 'official');
    anchor.lists['eta-cell'] = [cell];
  }
  if (command === 'SFC') {
    anchor.lists['MissionPlan.table'] = [table];
  }
  if (command === 'PROD') {
    anchor.lists['OrderSlot.container'] = [slot];
  }
  if (command === 'PRODQ') {
    anchor.lists['ProductionQueue.table'] = [table];
  }
  if (command === 'PRODCO') {
    mocks.line.orders = [];
    mocks.line.productionTemplates[0].duration.millis =
      mocks.to === undefined ? NaN : mocks.to - now;
    const form = node();
    form.children = Array.from({ length: 9 }, () => node());
    const dropdown = node();
    const template = node();
    const inputs = node();
    dropdown.query['ProductionLine.template'] = template;
    template.query['ProductionLine.inputs'] = inputs;
    form.children[5].query['DropDownBox.currentItem'] = dropdown;
    form.children[6].query['rc-slider-handle'] = node();
    form.children[8].query['StaticInput.static'] = node();
    anchor.lists['ProductionLine.form'] = [form];
  }
  mocks.ready.get(command)!({ anchor, parameter: 'site' });
  return mocks.nodes[0];
}
describe.each(['FLT', 'SFC', 'PROD', 'PRODQ', 'PRODCO'])('%s ETA wiring', command => {
  it('keeps DEFAULT text including existing parentheses and spacing', () => {
    initializeDateTimeFormatting();
    const value = render(command);
    expect(value.text.value).toBe(
      (['PROD', 'PRODQ'].includes(command) ? '' : ' ') + `(${formatEta(now, target)})`,
    );
    expect(value.element.attributes.get('data-tooltip')).toBe(
      new Intl.DateTimeFormat('en-GB', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZoneName: 'short',
      }).format(target),
    );
  });
  it.each(['UTC', 'Asia/Tokyo', 'LOCAL'] as const)(
    'applies %s to the added clock without modifying source timestamps',
    zone => {
      userData.settings.timeZone = zone;
      initializeDateTimeFormatting();
      const value = render(command);
      const expected = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        ...(zone === 'LOCAL' ? {} : { timeZone: zone }),
      }).format(target);
      expect(value.text.value).toContain(expected);
      expect(mocks.to).toBe(target);
      if (command !== 'PRODCO') {
        expect(mocks.line.orders[0].completion?.timestamp).toBe(target);
      }
    },
  );
  it.each(['ja_JP', 'en_US'])('keeps %s and 12-hour formatting', locale => {
    userDataStore.preferredLocale = locale;
    userData.settings.time = '12H';
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    const value = render(command);
    expect(value.text.value).toContain(
      new Intl.DateTimeFormat(locale.replace('_', '-'), {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC',
      }).format(target),
    );
  });
  it('keeps the elapsed +Nd value and exposes the actual completion date', () => {
    mocks.to = now + 90000000;
    mocks.line.orders[0].completion!.timestamp = mocks.to;
    userData.settings.timeZone = 'Asia/Tokyo';
    initializeDateTimeFormatting();
    const value = render(command);
    expect(value.text.value).toContain('+1d');
    expect(value.element.attributes.get('data-tooltip')).toContain('02/01/2027');
    expect(mocks.to).toBe(now + 90000000);
  });
  it('does not display an invalid timestamp or keep its tooltip', () => {
    mocks.to = NaN;
    mocks.line.orders[0].completion!.timestamp = NaN;
    initializeDateTimeFormatting();
    const value = render(command);
    expect(value.text.value).toBeUndefined();
    expect(value.element.attributes.has('data-tooltip')).toBe(false);
  });
});
