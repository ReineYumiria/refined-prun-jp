import { describe, expect, it } from 'vitest';
import {
  createAbsoluteTimestampFormatter as formatter,
  normalizeTimeZoneSetting as normalize,
  resolveDisplayTimeZone as zone,
} from './date-time';
const timestamp = Date.parse('2026-12-31T18:00:00Z');
const options = {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
} as const;
describe('absolute date-time foundation', () => {
  it.each(['DEFAULT', 'UTC', 'Asia/Tokyo', 'LOCAL'])('preserves supported setting %s', value =>
    expect(normalize(value)).toBe(value),
  );
  it.each([undefined, null, '', 'JST', 'Europe/Paris', {}, false, 1])(
    'falls back for unknown setting %j',
    value => {
      expect(normalize(value)).toBe('DEFAULT');
      expect(zone(value)).toBeUndefined();
    },
  );
  it('keeps DEFAULT on the exact existing Intl path', () =>
    expect(formatter('ja-JP', { ...options, timeZone: zone('DEFAULT') })(timestamp)).toBe(
      new Intl.DateTimeFormat('ja-JP', options).format(timestamp),
    ));
  it('crosses the year in JST without changing the epoch', () => {
    const before = timestamp;
    expect(formatter('en-GB', { ...options, timeZone: zone('UTC') })(timestamp)).toBe(
      '31/12/2026, 18:00',
    );
    expect(formatter('en-GB', { ...options, timeZone: zone('Asia/Tokyo') })(timestamp)).toBe(
      '01/01/2027, 03:00',
    );
    expect(timestamp).toBe(before);
  });
  it('resolves LOCAL through an injectable host zone rather than the test machine', () => {
    const local = zone('LOCAL', () => 'America/New_York');
    expect(formatter('en-GB', { ...options, timeZone: local })(timestamp)).toBe(
      '31/12/2026, 13:00',
    );
  });
  it('crosses a month in JST', () =>
    expect(
      formatter('en-GB', { ...options, timeZone: 'Asia/Tokyo' })(
        Date.parse('2026-01-31T18:00:00Z'),
      ),
    ).toBe('01/02/2026, 03:00'));
  it.each(['ja-JP', 'en-US'])('preserves locale and hour cycle in %s', locale => {
    for (const hour12 of [true, false, undefined]) {
      const opt = { ...options, timeZone: 'UTC', hour12 };
      expect(formatter(locale, opt)(timestamp)).toBe(
        new Intl.DateTimeFormat(locale, opt).format(timestamp),
      );
    }
  });
  it('handles spring DST without a fixed offset', () => {
    const f = formatter('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/New_York',
    });
    expect(f(Date.parse('2026-03-08T06:59:00Z'))).toBe('01:59');
    expect(f(Date.parse('2026-03-08T07:01:00Z'))).toBe('03:01');
  });
  it('distinguishes repeated fall DST times through the zone label', () => {
    const f = formatter('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/New_York',
      timeZoneName: 'short',
    });
    const first = f(Date.parse('2026-11-01T05:30:00Z'));
    const second = f(Date.parse('2026-11-01T06:30:00Z'));
    expect(first).toContain('01:30');
    expect(second).toContain('01:30');
    expect(first).not.toBe(second);
  });
  it.each([undefined, null, NaN, Infinity, -Infinity, new Date(NaN), 8.64e15 + 1])(
    'does not turn invalid timestamp %s into the current time',
    value => expect(formatter('en-US', options)(value)).toBe('--'),
  );
  it('preserves valid epoch zero and Date objects', () => {
    const date = new Date(timestamp);
    const f = formatter('en-GB', { ...options, timeZone: 'UTC' });
    expect(f(0)).toBe('01/01/1970, 00:00');
    expect(f(date)).toBe(f(timestamp));
    expect(date.getTime()).toBe(timestamp);
  });
  it('allows a caller-specific fallback', () =>
    expect(formatter('en-US', options, 'N/A')(undefined)).toBe('N/A'));
});
