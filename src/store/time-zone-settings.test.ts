import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyInitialUserData, applyUserData, initialUserData, userData } from './user-data';
import { migrateUserData } from './user-data-migrations';
import {
  createConfiguredAbsoluteFormatter,
  initializeDateTimeFormatting,
  ddmm,
  ddmmyyyy,
  formatDenseEta,
  formatEta,
  hhmm,
} from '@src/utils/format';
vi.mock('./user-data-versioned-migrations', () => ({ migrateVersionedUserData: vi.fn() }));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({
  userDataStore: { preferredLocale: 'en_GB' },
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { ownCurrency: { value: 'ICA' } },
}));
beforeEach(() => {
  applyInitialUserData();
  initializeDateTimeFormatting();
  vi.stubGlobal('navigator', { language: 'en-GB' });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe('time zone settings and configured formatters', () => {
  it('starts at DEFAULT without choosing JST for new users', () =>
    expect(initialUserData.settings.timeZone).toBe('DEFAULT'));
  it('migrates old data without named migration history and preserves other settings', () => {
    const data = structuredClone(initialUserData);
    Reflect.deleteProperty(data.settings, 'timeZone');
    data.settings.time = '12H';
    data.settings.disabled = ['other'];
    migrateUserData(data);
    expect(data.settings.timeZone).toBe('DEFAULT');
    expect(data.settings.time).toBe('12H');
    expect(data.settings.disabled).toEqual(['other']);
  });
  it.each(['UTC', 'Asia/Tokyo', 'LOCAL', 'DEFAULT'] as const)(
    'retains explicit %s across JSON save/restore and repeated migration',
    zone => {
      const data = structuredClone(initialUserData);
      data.settings.timeZone = zone;
      const restored = JSON.parse(JSON.stringify(data));
      migrateUserData(restored);
      applyUserData(restored);
      expect(userData.settings.timeZone).toBe(zone);
      migrateUserData(restored);
      expect(restored.settings.timeZone).toBe(zone);
    },
  );
  it.each([undefined, null, '', 'JST', 'Europe/Paris', 1])(
    'normalizes imported invalid setting %j',
    zone => {
      const data = JSON.parse(JSON.stringify(initialUserData));
      data.settings.timeZone = zone;
      migrateUserData(data);
      expect(data.settings.timeZone).toBe('DEFAULT');
    },
  );
  it('does not change the formatter zone until a new factory is created after settings load', () => {
    userData.settings.time = '24H';
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    const options = { hour: '2-digit', minute: '2-digit' } as const;
    const first = createConfiguredAbsoluteFormatter(options);
    const ts = Date.parse('2026-12-31T18:00Z');
    expect(first(ts)).toBe('18:00');
    userData.settings.timeZone = 'Asia/Tokyo';
    expect(first(ts)).toBe('18:00');
    expect(createConfiguredAbsoluteFormatter(options)(ts)).toBe('18:00');
    initializeDateTimeFormatting();
    expect(createConfiguredAbsoluteFormatter(options)(ts)).toBe('03:00');
  });
  it('inherits changes to the existing hour format without changing the saved zone', () => {
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    userData.settings.time = '24H';
    const f = createConfiguredAbsoluteFormatter({ hour: '2-digit', minute: '2-digit' });
    const ts = Date.parse('2026-12-31T18:00Z');
    expect(f(ts)).toBe('18:00');
    userData.settings.time = '12H';
    expect(f(ts)).toBe(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(ts),
    );
    expect(userData.settings.timeZone).toBe('UTC');
  });
  it('does not change legacy ETA, ACT date names, TODO dates or durations', () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse('2026-12-31T18:00Z'));
    const from = Date.now(),
      to = from + 90000000;
    const before = [
      hhmm(to),
      ddmm(),
      ddmmyyyy(from),
      formatEta(from, to),
      formatDenseEta(from, to),
    ];
    userData.settings.timeZone = 'Asia/Tokyo';
    expect([
      hhmm(to),
      ddmm(),
      ddmmyyyy(from),
      formatEta(from, to),
      formatDenseEta(from, to),
    ]).toEqual(before);
    expect(formatEta(from, to)).toContain('+1d');
  });
  it('matches the legacy clock in DEFAULT for valid timestamps', () => {
    userData.settings.time = '24H';
    const ts = Date.parse('2026-12-31T18:00Z');
    expect(createConfiguredAbsoluteFormatter({ hour: '2-digit', minute: '2-digit' })(ts)).toBe(
      hhmm(ts),
    );
  });
});
