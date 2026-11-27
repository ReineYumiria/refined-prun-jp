import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, reactive, ref, defineComponent } from 'vue';
import { renderToString } from 'vue/server-renderer';
import type { ChartData, ChartOptions } from 'chart.js';
import LineChart from '../FINCH/LineChart.vue';
import HistoryChart from '../FINCH/HistoryChart.vue';
import FINBS from '../FINBS/FINBS.vue';
import { createFinancialDateFormatters } from './financial-dates';
import { applyInitialUserData, userData } from '@src/store/user-data';
import { initializeDateTimeFormatting, ddmm, ddmmyyyy, hhmm } from '@src/utils/format';
import { userDataStore } from '@src/infrastructure/prun-api/data/user-data';
import { balanceHistory, lastBalance, previousBalance } from '@src/store/user-data-balance';
import { calcEquity, calcTotalAssets } from '@src/core/balance/balance-sheet-summary';

const mocks = vi.hoisted(() => ({
  plots: [] as { options: ChartOptions<'line'>; data: ChartData<'line'> }[],
  now: Date.parse('2027-01-20T12:00Z'),
}));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({
  userDataStore: reactive({ preferredLocale: 'en_GB' }),
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { ownCurrency: { value: 'ICA' } },
}));
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({ L: {} }));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/core/balance/balance-sheet-live', () => ({
  liveBalanceSheet: ref({ timestamp: mocks.now }),
}));
vi.mock('@src/utils/dayjs', async () => {
  const dayjs = (await import('dayjs')).default;
  dayjs.extend((await import('dayjs/plugin/duration')).default);
  dayjs.extend((await import('dayjs/plugin/isoWeek')).default);
  return { timestampEachMinute: ref(mocks.now) };
});
vi.mock('chartjs-plugin-zoom', () => ({ default: { id: 'zoom' } }));
vi.mock('vue-chartjs', () => ({
  Line: defineComponent({
    props: { options: { type: Object, required: true }, data: { type: Object, required: true } },
    setup(props) {
      mocks.plots.push(props as unknown as (typeof mocks.plots)[number]);
      return () => null;
    },
  }),
}));
vi.mock('../FINBS/BalanceSheetSection.vue', () => ({ default: { render: () => null } }));
vi.mock('@src/store/user-data-tiles', () => ({
  useTileState: (_key: string, value: unknown) => ref(value),
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: vi.fn() }));
const timestamp = Date.parse('2026-12-31T18:00Z');
function configure(zone: UserData.TimeZone) {
  userData.settings.timeZone = zone;
  initializeDateTimeFormatting();
}
async function plot(xdata = [timestamp, timestamp + 1000], ydata = [100, 200]) {
  await renderToString(createSSRApp(LineChart, { xdata, ydata, pan: true, zoom: true }));
  return mocks.plots.at(-1)!;
}
function title(options: ChartOptions<'line'>, value: unknown) {
  return options.plugins!.tooltip!.callbacks!.title!.call(
    {} as never,
    [{ parsed: { x: value } }] as never,
  );
}
function tick(options: ChartOptions<'line'>, value: number) {
  return options.scales!.x!.ticks!.callback!.call({} as never, value, 0, []);
}
function full(value: number, zone?: string, locale = 'en-GB', hour12 = false) {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone: zone,
    hour12,
  }).format(value);
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(mocks.now);
  vi.stubGlobal('navigator', { language: 'en-GB' });
  applyInitialUserData();
  userData.settings.time = '24H';
  userDataStore.preferredLocale = 'en_GB';
  userData.balanceHistory.v1 = [
    [timestamp - 7 * 86400000, 50, 20, 10],
    [timestamp, 100, 40, 20],
  ];
  mocks.plots.length = 0;
  configure('DEFAULT');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('financial date callbacks', () => {
  it('preserves DEFAULT axis and tooltip strings exactly', async () => {
    const { options } = await plot();
    expect(tick(options, timestamp)).toBe(ddmm(timestamp));
    expect(title(options, timestamp)).toBe(`${hhmm(timestamp)} ${ddmmyyyy(timestamp)}`);
    expect(options.plugins!.tooltip!.callbacks!.afterBody!.call({} as never, [])).toBeUndefined();
  });
  it.each(['UTC', 'Asia/Tokyo', 'LOCAL'] as const)('formats only labels in %s', async zone => {
    const Native = Intl.DateTimeFormat;
    if (zone === 'LOCAL') {
      vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale, options) {
        return new Native(locale, options ?? { timeZone: 'America/New_York' });
      });
    }
    configure(zone);
    const resolved = zone === 'LOCAL' ? 'America/New_York' : zone;
    const { options } = await plot();
    expect(tick(options, timestamp)).toBe(
      new Native('en-GB', { month: '2-digit', day: '2-digit', timeZone: resolved }).format(
        timestamp,
      ),
    );
    expect(title(options, timestamp)).toBe(full(timestamp, resolved));
    expect(options.plugins!.tooltip!.callbacks!.afterBody!.call({} as never, [])).toContain(
      'accounting periods',
    );
  });
  it.each(['ja_JP', 'en_US'])('uses %s with 12H and 24H', locale => {
    userDataStore.preferredLocale = locale;
    for (const clock of ['12H', '24H'] as const) {
      userData.settings.time = clock;
      configure('Asia/Tokyo');
      expect(createFinancialDateFormatters().tooltipTitle(timestamp)).toBe(
        full(timestamp, 'Asia/Tokyo', locale.replace('_', '-'), clock === '12H'),
      );
      expect(createFinancialDateFormatters().snapshotTooltip(timestamp)).toContain(
        locale === 'ja_JP' ? '記録時刻' : 'Recorded at',
      );
    }
  });
  it.each(['2026-11-30T18:00Z', '2026-12-31T18:00Z', '2027-01-01T18:00Z'])(
    'handles calendar rollover %s',
    text => {
      configure('Asia/Tokyo');
      const value = Date.parse(text);
      expect(createFinancialDateFormatters().tooltipTitle(value)).toBe(full(value, 'Asia/Tokyo'));
    },
  );
  it.each(['2026-03-08T06:59Z', '2026-03-08T07:01Z', '2026-11-01T05:59Z', '2026-11-01T06:01Z'])(
    'handles local DST boundary %s',
    text => {
      const Native = Intl.DateTimeFormat;
      vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale, options) {
        return new Native(locale, options ?? { timeZone: 'America/New_York' });
      });
      configure('LOCAL');
      const value = Date.parse(text);
      expect(createFinancialDateFormatters().tooltipTitle(value)).toBe(
        full(value, 'America/New_York'),
      );
    },
  );
  it.each([undefined, NaN, Infinity, -Infinity, 9e15])(
    'safely rejects invalid timestamp %s',
    value => {
      configure('UTC');
      const dates = createFinancialDateFormatters();
      expect(dates.tooltipTitle(value)).toBeUndefined();
      expect(dates.snapshotTooltip(value)).toBeUndefined();
      expect(dates.axisLabel(value as number)).toBe('--');
    },
  );
  it('keeps the applied setting until page initialization runs again', () => {
    configure('UTC');
    userData.settings.timeZone = 'Asia/Tokyo';
    expect(createFinancialDateFormatters().tooltipTitle(timestamp)).toBe(full(timestamp, 'UTC'));
  });
});

describe('financial data and period preservation', () => {
  it('keeps chart coordinates, duplicate labels, datasets, scales and zoom bounds unchanged', async () => {
    const x = [timestamp, timestamp + 1000, timestamp + 2000];
    const y = [100, -10, 0];
    const original = JSON.stringify({ x, y });
    const baseline = await plot(x, y);
    const data = JSON.stringify(baseline.data);
    const options = JSON.stringify(baseline.options);
    for (const zone of ['UTC', 'Asia/Tokyo', 'LOCAL'] as const) {
      configure(zone);
      const current = await plot(x, y);
      expect(JSON.stringify(current.data)).toBe(data);
      expect(JSON.stringify(current.options)).toBe(options);
      expect(current.data.labels).toEqual(x);
      expect(current.data.datasets[0].data).toEqual(y);
    }
    expect(JSON.stringify({ x, y })).toBe(original);
  });
  it('keeps actual history selection, daily series, assets and equity identical for all zones', async () => {
    const saved = JSON.stringify(userData.balanceHistory);
    const expected = JSON.stringify({
      history: balanceHistory.value,
      last: lastBalance.value,
      previous: previousBalance.value,
      values: balanceHistory.value.map(x => [calcTotalAssets(x), calcEquity(x)]),
    });
    const series: string[] = [];
    for (const zone of ['DEFAULT', 'UTC', 'Asia/Tokyo', 'LOCAL'] as const) {
      configure(zone);
      await renderToString(createSSRApp(HistoryChart));
      series.push(JSON.stringify(mocks.plots.at(-1)!.data));
      expect(
        JSON.stringify({
          history: balanceHistory.value,
          last: lastBalance.value,
          previous: previousBalance.value,
          values: balanceHistory.value.map(x => [calcTotalAssets(x), calcEquity(x)]),
        }),
      ).toBe(expected);
    }
    expect(new Set(series).size).toBe(1);
    expect(JSON.stringify(userData.balanceHistory)).toBe(saved);
  });
  it('keeps FINBS period headings while exposing zone-aware recording timestamps', async () => {
    const oldLast = ddmmyyyy(lastBalance.value!.timestamp);
    const oldPrevious = ddmmyyyy(previousBalance.value!.timestamp);
    for (const zone of ['DEFAULT', 'UTC', 'Asia/Tokyo', 'LOCAL'] as const) {
      configure(zone);
      const html = await renderToString(createSSRApp(FINBS));
      expect(html).toContain(oldLast);
      expect(html).toContain(oldPrevious);
      expect(html).toContain(
        createFinancialDateFormatters()
          .snapshotTooltip(lastBalance.value!.timestamp)!
          .split('\n')[0],
      );
    }
  });
  it('keeps missing FINBS history placeholders without inventing timestamps', async () => {
    userData.balanceHistory.v1 = [];
    configure('Asia/Tokyo');
    const html = await renderToString(createSSRApp(FINBS));
    expect(html).toContain('Last Period');
    expect(html).toContain('Previous Period');
    expect(html).not.toContain('data-tooltip=');
  });
});
