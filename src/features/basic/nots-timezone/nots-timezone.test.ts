import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { applyInitialUserData, userData } from '@src/store/user-data';
import { initializeDateTimeFormatting } from '@src/utils/format';
import { userDataStore } from '@src/infrastructure/prun-api/data/user-data';
import './nots-timezone';
const mocks = vi.hoisted(() => ({
  init: undefined as unknown as () => void,
  observe: vi.fn(),
  connect: vi.fn(),
  getAlert: vi.fn(),
}));
vi.mock('@src/features/feature-registry', () => ({
  default: {
    add: (_url: string, init: () => void) => {
      mocks.init = init;
    },
  },
}));
vi.mock('@src/infrastructure/prun-ui/tiles', () => ({ default: { observe: mocks.observe } }));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({
  C: { AlertListItem: { container: 'row', time: 'time' } },
}));
vi.mock('@src/infrastructure/prun-api/data/alerts', () => ({
  alertsStore: { getById: mocks.getAlert },
}));
vi.mock('./notification-time', () => ({ connectNotificationTimes: mocks.connect }));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({
  userDataStore: reactive({ preferredLocale: 'en_GB' }),
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { ownCurrency: { value: 'ICA' } },
}));
const timestamp = Date.parse('2026-12-31T18:00Z');
beforeEach(() => {
  applyInitialUserData();
  userData.settings.time = '24H';
  userDataStore.preferredLocale = 'en_GB';
  vi.stubGlobal('navigator', { language: 'en-GB' });
  vi.clearAllMocks();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
function connect(zone: UserData.TimeZone) {
  userData.settings.timeZone = zone;
  initializeDateTimeFormatting();
  mocks.init();
  const ready = mocks.observe.mock.calls[0][1] as (tile: unknown) => void;
  const anchor = {};
  ready({ anchor });
  return { ready, anchor, options: mocks.connect.mock.calls[0][1] };
}
describe('NOTS feature gate and configured formatter', () => {
  it('does not observe or connect in DEFAULT', () => {
    initializeDateTimeFormatting();
    mocks.init();
    expect(mocks.observe).not.toHaveBeenCalled();
    expect(mocks.connect).not.toHaveBeenCalled();
  });
  it('normalizes an unknown setting to DEFAULT without DOM work', () => {
    Object.assign(userData.settings, { timeZone: 'UNKNOWN' });
    initializeDateTimeFormatting();
    mocks.init();
    expect(mocks.observe).not.toHaveBeenCalled();
  });
  it.each(['UTC', 'Asia/Tokyo', 'LOCAL'] as const)(
    'uses the selected %s zone with a full date',
    zone => {
      const Native = Intl.DateTimeFormat;
      if (zone === 'LOCAL') {
        vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale, options) {
          return new Native(locale, options ?? { timeZone: 'America/New_York' });
        });
      }
      const { options } = connect(zone);
      const expected = new Native('en-GB', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZoneName: 'short',
        timeZone: zone === 'LOCAL' ? 'America/New_York' : zone,
      }).format(timestamp);
      expect(options.format(timestamp)).toBe(expected);
      expect(mocks.observe.mock.calls[0][0]).toBe('NOTS');
    },
  );
  it.each(['ja_JP', 'en_US'])('keeps %s and 12H/24H formatting', locale => {
    userDataStore.preferredLocale = locale;
    for (const clock of ['12H', '24H'] as const) {
      mocks.observe.mockClear();
      mocks.connect.mockClear();
      userData.settings.time = clock;
      const { options } = connect('Asia/Tokyo');
      const expected = new Intl.DateTimeFormat(locale.replace('_', '-'), {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: clock === '12H',
        timeZoneName: 'short',
        timeZone: 'Asia/Tokyo',
      }).format(timestamp);
      expect(options.format(timestamp)).toBe(expected);
    }
  });
  it('prevents two connections to one anchor but allows another buffer', () => {
    const { ready, anchor } = connect('UTC');
    ready({ anchor });
    ready({ anchor: {} });
    expect(mocks.connect).toHaveBeenCalledTimes(2);
  });
  it('uses the existing store getter without changing alert data', () => {
    const { options } = connect('UTC');
    const alert = { id: 'original', time: { timestamp }, read: false, seen: false };
    mocks.getAlert.mockReturnValue(alert);
    expect(options.getAlert('original')).toBe(alert);
    expect(alert).toEqual({ id: 'original', time: { timestamp }, read: false, seen: false });
  });
});
