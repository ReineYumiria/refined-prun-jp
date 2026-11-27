import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref, reactive, watchEffect, nextTick } from 'vue';
import { applyInitialUserData, userData } from '@src/store/user-data';
import { initializeDateTimeFormatting, formatEta } from './format';
import { bindEtaTooltip, createEtaFormatter } from './eta-format';
import { userDataStore } from '@src/infrastructure/prun-api/data/user-data';
const mocks = vi.hoisted(() => ({ locale: 'en_GB', owners: [] as unknown[] }));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({
  userDataStore: reactive({ preferredLocale: 'en_GB' }),
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { ownCurrency: { value: 'ICA' } },
}));
vi.mock('./watch', () => ({
  watchEffectWhileNodeAlive: (owner: unknown, effect: () => void) => {
    mocks.owners.push(owner);
    return watchEffect(effect);
  },
}));
const from = Date.parse('2026-12-31T18:00Z');
const to = Date.parse('2027-01-01T19:00Z');
beforeEach(() => {
  applyInitialUserData();
  userData.settings.time = '24H';
  userDataStore.preferredLocale = 'en_GB';
  vi.stubGlobal('navigator', { language: 'en-GB' });
  initializeDateTimeFormatting();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe('selected ETA display formatting', () => {
  it('preserves DEFAULT text and the old day count exactly', () => {
    expect(createEtaFormatter()(from, to)?.eta).toBe(formatEta(from, to));
  });
  it.each(['UTC', 'Asia/Tokyo'] as const)('changes only the absolute clock in %s', zone => {
    userData.settings.timeZone = zone;
    initializeDateTimeFormatting();
    const value = createEtaFormatter()(from, to)!;
    expect(value.time).toBe(zone === 'UTC' ? '19:00' : '04:00');
    expect(value.eta).toBe(value.time + ' +1d');
    expect(value.tooltip).toContain(zone === 'UTC' ? '01/01/2027' : '02/01/2027');
  });
  it('resolves LOCAL without depending on the machine zone', () => {
    const Native = Intl.DateTimeFormat;
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale, options) {
      return new Native(locale, options ?? { timeZone: 'America/New_York' });
    });
    userData.settings.timeZone = 'LOCAL';
    initializeDateTimeFormatting();
    const display = createEtaFormatter()(from, to)!;
    expect(display.time).toBe('14:00');
    vi.restoreAllMocks();
  });
  it.each(['ja_JP', 'en_US'])('keeps locale and hour format in %s', locale => {
    userDataStore.preferredLocale = locale;
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    for (const hour of ['12H', '24H'] as const) {
      userData.settings.time = hour;
      const value = createEtaFormatter()(from, to)!;
      expect(value.time).toBe(
        new Intl.DateTimeFormat(locale.replace('_', '-'), {
          timeZone: 'UTC',
          hour: '2-digit',
          minute: '2-digit',
          hour12: hour === '12H',
        }).format(to),
      );
    }
  });
  it.each(['2026-01-31T23:00Z', '2026-12-31T23:00Z'])(
    'shows the actual completion date across %s',
    iso => {
      userData.settings.timeZone = 'Asia/Tokyo';
      initializeDateTimeFormatting();
      const timestamp = Date.parse(iso);
      const value = createEtaFormatter()(timestamp - 3600000, timestamp)!;
      expect(value.eta).not.toContain('+1d');
      expect(value.tooltip).toContain(iso.includes('01-31') ? '01/02/2026' : '01/01/2027');
      expect(value.tooltip).toMatch(/GMT\+9|JST/);
    },
  );
  it.each([undefined, null, NaN, Infinity, 8.64e15 + 1])('hides invalid target %s', value =>
    expect(createEtaFormatter()(from, value)).toBeUndefined(),
  );
  it('hides invalid current time and never mutates the input', () => {
    const value = to;
    expect(createEtaFormatter()(NaN, to)).toBeUndefined();
    createEtaFormatter()(from, to);
    expect(to).toBe(value);
  });
  it('sets and clears only its own tooltip on reactive updates', async () => {
    const owner = {} as Node;
    const attributes = new Map<string, string>();
    const element = {
      setAttribute: (k: string, v: string) => attributes.set(k, v),
      removeAttribute: (k: string) => attributes.delete(k),
    } as unknown as HTMLElement;
    const text = ref<string | undefined>('date UTC');
    const stop = bindEtaTooltip(owner, element, () => text.value);
    expect(mocks.owners.at(-1)).toBe(owner);
    expect(attributes.get('data-tooltip')).toBe('date UTC');
    expect(attributes.get('data-tooltip-position')).toBe('top');
    text.value = undefined;
    await nextTick();
    expect(attributes.size).toBe(0);
    stop();
  });
});
