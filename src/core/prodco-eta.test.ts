import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calcNewOrderCompletionDate as calculate } from './prodco-eta';
import { calcCompletionDate } from './production-line';
const now = Date.UTC(2026, 10, 27, 12);
const order = (end?: number, duration?: number) =>
  ({
    completion: end === undefined ? null : { timestamp: now + end },
    duration: duration === undefined ? null : { millis: duration },
  }) as PrunApi.ProductionOrder;
const line = (capacity: number, orders: PrunApi.ProductionOrder[] = []) =>
  ({ capacity, orders }) as PrunApi.ProductionLine;
const template = (duration = 20000) =>
  ({ duration: { millis: duration } }) as PrunApi.ProductionTemplate;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});
afterEach(() => vi.useRealTimers());
describe('JP-B001 new production order ETA', () => {
  it('returns an absolute millisecond timestamp for an empty slot', () =>
    expect(calculate(line(1), template(3600000), 1)).toBe(now + 3600000));
  it('starts immediately when one of multiple slots is free', () =>
    expect(calculate(line(2, [order(10000)]), template(), 1)).toBe(now + 20000));
  it('waits for the occupied single slot', () =>
    expect(calculate(line(1, [order(10000)]), template(), 1)).toBe(now + 30000));
  it('uses the first available slot of a full multi-slot line', () =>
    expect(calculate(line(2, [order(30000), order(10000)]), template(), 1)).toBe(now + 30000));
  it('keeps multiple pending orders ahead of the new order', () =>
    expect(
      calculate(
        line(2, [order(10000), order(30000), order(undefined, 5000), order(undefined, 15000)]),
        template(),
        1,
      ),
    ).toBe(now + 50000));
  it('uses now for pending orders that have a free processing slot', () =>
    expect(
      calculate(
        line(2, [
          order(undefined, 10000),
          order(undefined, 30000),
          order(undefined, 5000),
          order(undefined, 15000),
        ]),
        template(),
        1,
      ),
    ).toBe(now + 50000));
  it('scales the new order duration by order size', () =>
    expect(calculate(line(3), template(10000), 3)).toBe(now + 30000));
  it('agrees with the existing queue estimate for a new pending order', () => {
    const existing = [order(10000, 10000), order(30000, 30000), order(undefined, 5000)];
    const pending = order(undefined, 20000);
    const value = line(2, [...existing, pending]);
    expect(calculate(line(2, existing), template(), 1)).toBe(calcCompletionDate(value, pending));
  });
  it('does not change the input schedule', () => {
    const value = line(1, [order(5000), order(undefined, 10000)]);
    const before = JSON.stringify(value);
    calculate(value, template(), 2);
    expect(JSON.stringify(value)).toBe(before);
  });
  it.each([0, -1, 1.5, NaN, Infinity])('does not estimate invalid capacity %s', capacity =>
    expect(calculate(line(capacity), template(), 1)).toBeUndefined(),
  );
  it.each([0, -1, NaN, Infinity])('does not estimate invalid size %s', size =>
    expect(calculate(line(1), template(), size)).toBeUndefined(),
  );
  it('handles data that has not loaded', () => {
    expect(calculate(undefined, template(), 1)).toBeUndefined();
    expect(calculate(line(1), undefined, 1)).toBeUndefined();
  });
  it('handles missing pending duration and invalid completion', () => {
    expect(calculate(line(1, [order()]), template(), 1)).toBeUndefined();
    expect(calculate(line(1, [order(NaN)]), template(), 1)).toBeUndefined();
  });
  it.each([-1, NaN, Infinity])('handles invalid recipe duration %s', duration =>
    expect(calculate(line(1), template(duration), 1)).toBeUndefined(),
  );
  it('handles invalid current time and date overflow', () => {
    expect(calculate(line(1), template(), 1, NaN)).toBeUndefined();
    expect(calculate(line(1), template(), 1, 8.64e15)).toBeUndefined();
  });
});
