import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, reactive, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import ProductionOrdersTable from './ProductionOrdersTable.vue';
import ConditionRow from '../CONTC/ConditionRow.vue';
import CONTC from '../CONTC/CONTC.vue';
import type { PlatformProduction } from '@src/core/production';
import { applyInitialUserData, userData } from '@src/store/user-data';
import { initializeDateTimeFormatting } from '@src/utils/format';
import { userDataStore } from '@src/infrastructure/prun-api/data/user-data';

const mocks = vi.hoisted(() => ({
  now: Date.parse('2026-12-31T18:00Z'),
  active: undefined as unknown as { value: PrunApi.Contract[] },
}));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({
  userDataStore: reactive({ preferredLocale: 'en_GB' }),
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { ownCurrency: { value: 'ICA' } },
}));
vi.mock('@src/utils/dayjs', async () => {
  const dayjs = (await import('dayjs')).default;
  dayjs.extend((await import('dayjs/plugin/duration')).default);
  return { timestampEachMinute: ref(mocks.now), timestampEachSecond: ref(mocks.now) };
});
vi.mock('@src/infrastructure/prun-api/data/contracts', () => ({
  contractsStore: { fetched: ref(true), active: (mocks.active = ref<PrunApi.Contract[]>([])) },
  isFactionContract: () => false,
}));
vi.mock('@src/infrastructure/fio/cx', () => ({ calcMaterialAmountPrice: vi.fn() }));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: {} }));
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({ L: {} }));
vi.mock('@src/components/MaterialIcon.vue', () => ({ default: { template: '<span />' } }));
vi.mock('../CONTC/ContractLink.vue', () => ({ default: { template: '<a>Contract</a>' } }));
vi.mock('../CONTC/ConditionText.vue', () => ({ default: { template: '<span>Condition</span>' } }));
vi.mock('@src/infrastructure/prun-ui/utils/fulfill-condition', () => ({
  fulfillCondition: vi.fn(),
}));

dayjs.extend(duration);
const target = mocks.now + 3600000;
function order(timestamp: number | undefined = target, extra = {}) {
  return {
    recipeId: 'recipe',
    outputs: [{ material: { ticker: 'RAT' }, amount: 2 }],
    started: { timestamp: mocks.now },
    halted: false,
    completion: timestamp === undefined ? null : { timestamp },
    ...extra,
  } as PrunApi.ProductionOrder;
}
function line(orders = [order()], queuedOrders: PrunApi.ProductionOrder[] = []) {
  return { orders, queuedOrders, inactiveCapacity: 0 } as PlatformProduction;
}
function condition(extra = {}) {
  return {
    id: 'condition',
    status: 'PENDING',
    type: 'PAYMENT',
    party: 'SELF',
    dependencies: [],
    ...extra,
  } as unknown as PrunApi.ContractCondition;
}
function contract(conditions = [condition()]) {
  return {
    id: 'contract',
    localId: 'C',
    party: 'SELF',
    date: { timestamp: mocks.now },
    conditions,
  } as unknown as PrunApi.Contract;
}
const renderProd = (productionLine = line()) =>
  renderToString(createSSRApp({ render: () => h(ProductionOrdersTable, { productionLine }) }));
const renderCondition = (deadline: number = target, item = condition()) =>
  renderToString(
    createSSRApp({
      render: () =>
        h(ConditionRow, {
          deadline,
          condition: item,
          contract: contract([item]),
          showFulfill: false,
        }),
    }),
  );
function full(timestamp: number, zone: string | undefined, locale = 'en-GB', hour12 = false) {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone: zone,
    hour12,
  }).format(timestamp);
}
beforeEach(() => {
  applyInitialUserData();
  userData.settings.time = '24H';
  userDataStore.preferredLocale = 'en_GB';
  mocks.active.value = [];
  vi.stubGlobal('navigator', { language: 'en-GB' });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each(['PROD', 'CONTC'] as const)('%s absolute date supplement', screen => {
  it.each(['DEFAULT', 'UTC', 'Asia/Tokyo', 'LOCAL'] as const)(
    'shows %s while keeping the original relative text',
    async zone => {
      const Native = Intl.DateTimeFormat;
      if (zone === 'LOCAL') {
        vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale, options) {
          return new Native(locale, options ?? { timeZone: 'America/New_York' });
        });
      }
      userData.settings.timeZone = zone;
      initializeDateTimeFormatting();
      const html = await (screen === 'PROD' ? renderProd() : renderCondition());
      const expected = full(
        target,
        zone === 'DEFAULT' ? undefined : zone === 'LOCAL' ? 'America/New_York' : zone,
      );
      expect(html).toContain(expected);
      expect(html).toContain(`data-tooltip="${expected}"`);
      expect(html).toContain(screen === 'PROD' ? 'in 60m' : '1h 0m');
    },
  );
  it.each(['ja_JP', 'en_US'])('respects %s and both clock formats', async locale => {
    userDataStore.preferredLocale = locale;
    userData.settings.timeZone = 'Asia/Tokyo';
    for (const clock of ['12H', '24H'] as const) {
      userData.settings.time = clock;
      initializeDateTimeFormatting();
      const html = await (screen === 'PROD' ? renderProd() : renderCondition());
      expect(html).toContain(full(target, 'Asia/Tokyo', locale.replace('_', '-'), clock === '12H'));
    }
  });
  it.each(['2026-11-30T18:00Z', '2026-12-31T18:00Z', '2027-01-01T18:00Z'])(
    'shows the real date across boundaries: %s',
    async timestamp => {
      const value = Date.parse(timestamp);
      userData.settings.timeZone = 'Asia/Tokyo';
      initializeDateTimeFormatting();
      const html = await (screen === 'PROD'
        ? renderProd(line([order(value)]))
        : renderCondition(value));
      expect(html).toContain(full(value, 'Asia/Tokyo'));
    },
  );
  it.each([NaN, Infinity, -Infinity, 9e15])('does not format invalid timestamp %s', async value => {
    initializeDateTimeFormatting();
    const html = await (screen === 'PROD'
      ? renderProd(line([order(value)]))
      : renderCondition(value));
    expect(html).not.toContain('data-tooltip=');
  });
});

describe('production states and data preservation', () => {
  it('keeps all distinct completions in a stacked bucket without changing quantities', async () => {
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    const data = line([order(target), order(target + 60000), order(target)]);
    const before = JSON.stringify(data);
    const html = await renderProd(data);
    expect(html).toContain('x3');
    expect(html).toContain('>6</td>');
    expect(html.match(/data-tooltip=/g)).toHaveLength(2);
    expect(html).toContain(full(target, 'UTC'));
    expect(html).toContain(full(target + 60000, 'UTC'));
    expect(JSON.stringify(data)).toBe(before);
  });
  it('deduplicates identical displayed minutes without duplicate Vue keys', async () => {
    initializeDateTimeFormatting();
    const html = await renderProd(line([order(target), order(target + 1000)]));
    expect(html.match(/data-tooltip=/g)).toHaveLength(1);
  });
  it('does not invent a completion for queued or halted orders', async () => {
    initializeDateTimeFormatting();
    const html = await renderProd(
      line([], [order(target, { started: null }), order(target, { halted: true })]),
    );
    expect(html).toContain('Queued');
    expect(html).not.toContain('data-tooltip=');
  });
  it('keeps inactive and missing-completion states', async () => {
    initializeDateTimeFormatting();
    const data = line([order(target, { completion: null })]);
    data.inactiveCapacity = 1;
    const html = await renderProd(data);
    expect(html).toContain('Error');
    expect(html).toContain('Inactive');
    expect(html).not.toContain('data-tooltip=');
  });
  it('keeps Finishing for a passed completion', async () => {
    initializeDateTimeFormatting();
    const html = await renderProd(line([order(mocks.now - 1000)]));
    expect(html).toContain('Finishing...');
    expect(html).toContain('data-tooltip=');
  });
});

describe('contract deadlines and states', () => {
  it('keeps expired indication and shows its actual deadline', async () => {
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    const html = await renderCondition(mocks.now - 1000, condition({ status: 'VIOLATED' }));
    expect(html).toMatch(/<td>\s*-\s*<div/);
    expect(html).toContain(full(mocks.now - 1000, 'UTC'));
  });
  it('keeps infinity when there is no deadline', async () => {
    initializeDateTimeFormatting();
    const html = await renderCondition(Infinity);
    expect(html).toContain('∞');
    expect(html).not.toContain('data-tooltip=');
  });
  it('does not add a date for a fulfilled condition', async () => {
    initializeDateTimeFormatting();
    expect(await renderCondition(target, condition({ status: 'FULFILLED' }))).not.toContain(
      'data-tooltip=',
    );
  });
  it('uses each model-derived condition deadline rather than a contract-wide date', async () => {
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    const first = condition({ id: 'a', deadline: { timestamp: target } });
    const second = condition({
      id: 'b',
      dependencies: ['a'],
      deadlineDuration: { millis: 3600000 },
    });
    const third = condition({
      id: 'c',
      status: 'FULFILLED',
      deadline: { timestamp: target + 7200000 },
    });
    const fourth = condition({ id: 'd', deadline: { timestamp: target + 10800000 } });
    const data = contract([first, second, third, fourth]);
    mocks.active.value = [data];
    const before = JSON.stringify(data);
    const html = await renderToString(createSSRApp(CONTC));
    // Dependency gating hides the second condition until the first is fulfilled.
    expect(html).toContain(full(target, 'UTC'));
    expect(html).toContain(full(target + 10800000, 'UTC'));
    expect(html).not.toContain(full(target + 7200000, 'UTC'));
    first.status = 'FULFILLED';
    mocks.active.value = [structuredClone(data)];
    const next = await renderToString(createSSRApp(CONTC));
    expect(next).toContain(full(target + 3600000, 'UTC'));
    first.status = 'PENDING' as PrunApi.ContractCondition['status'];
    expect(JSON.stringify(data)).toBe(before);
  });
});
