import { describe, expect, it, vi } from 'vitest';
import { connectCandidates } from './adapter';
import { createXitCandidates } from './candidates';

const create = (input: string) =>
  createXitCandidates([{ command: 'HELP', description: 'Help' }], input);

function fixture() {
  const official = Object.freeze([{ cmd: 'PROD' }]);
  const originalGet = vi.fn(function (this: unknown, ...args: unknown[]) {
    void args;
    return official as unknown;
  });
  const originalRender = vi.fn(function (this: unknown, ...args: unknown[]) {
    return { receiver: this, args };
  });
  const target = {
    _getSuggestions: originalGet as (this: unknown, ...args: unknown[]) => unknown,
    _renderSuggestion: originalRender as (this: unknown, ...args: unknown[]) => unknown,
    _handleChange: vi.fn(),
    _onSubmit: vi.fn(),
    state: { cmd: '', suggestions: [] },
  };
  return { target, official, originalGet, originalRender };
}

describe('two-method XIT adapter', () => {
  it('preserves receiver, all arguments, official result identity, and unrelated methods', () => {
    const f = fixture();
    const keys = Reflect.ownKeys(f.target);
    const state = f.target.state;
    const submit = f.target._onSubmit;
    const change = f.target._handleChange;
    connectCandidates(f.target, create);
    const receiver = {};
    expect(f.target._getSuggestions.call(receiver, 'XI', 42)).toBe(f.official);
    expect(f.originalGet.mock.contexts).toEqual([receiver]);
    expect(f.originalGet).toHaveBeenCalledWith('XI', 42);
    expect(f.target._onSubmit).toBe(submit);
    expect(f.target._handleChange).toBe(change);
    expect(f.target.state).toBe(state);
    expect(Reflect.ownKeys(f.target)).toEqual(keys);
  });

  it('appends without mutating or reordering official candidates', () => {
    const f = fixture();
    connectCandidates(f.target, create);
    const rows = f.target._getSuggestions('XIT') as { cmd: string }[];
    expect(rows.map(x => x.cmd)).toEqual(['PROD', 'XIT HELP']);
    expect(rows[0]).toBe(f.official[0]);
    expect(f.official).toEqual([{ cmd: 'PROD' }]);
    expect(f.target._renderSuggestion(rows[1], { query: 'XIT' })).toBe('XIT HELP | Help');
    expect(f.originalRender).not.toHaveBeenCalled();
  });

  it('deduplicates against official and repeated supplied commands', () => {
    const f = fixture();
    const official = [{ cmd: ' xit help ' }];
    f.originalGet.mockReturnValue(official);
    connectCandidates(f.target, input => [...create(input), ...create(input)]);
    expect(f.target._getSuggestions('XIT')).toBe(official);
  });

  it('delegates rendering of official or foreign objects with exact arguments and receiver', () => {
    const f = fixture();
    connectCandidates(f.target, create);
    const receiver = {};
    const forged = { cmd: 'XIT HELP' };
    const context = { query: 'XIT' };
    expect(f.target._renderSuggestion.call(receiver, forged, context)).toEqual({
      receiver,
      args: [forged, context],
    });
  });

  it('does not hide exceptions thrown by original official functions', () => {
    const f = fixture();
    f.originalGet.mockImplementation(() => {
      throw Error('Official failure');
    });
    connectCandidates(f.target, create);
    expect(() => f.target._getSuggestions('XIT')).toThrow('Official failure');
  });

  it('stops supplementation on generation failure and returns the original result', () => {
    const f = fixture();
    const connection = connectCandidates(f.target, () => {
      throw Error('Extension failure');
    })!;
    expect(f.target._getSuggestions('XIT')).toBe(f.official);
    expect(connection.isStopped()).toBe(true);
    expect(f.target._getSuggestions).toBe(f.originalGet);
    expect(f.target._renderSuggestion).toBe(f.originalRender);
  });

  it('retains safe rendering for previously issued candidates after a later failure', () => {
    const f = fixture();
    let fail = false;
    const connection = connectCandidates(f.target, input => {
      if (fail) {
        throw Error('Later failure');
      }
      return create(input);
    })!;
    const rows = f.target._getSuggestions('XIT') as object[];
    fail = true;
    expect(f.target._getSuggestions('XIT')).toBe(f.official);
    expect(connection.retainsRenderer()).toBe(true);
    expect(f.target._renderSuggestion(rows[1])).toBe('XIT HELP | Help');
    expect(f.target._renderSuggestion(rows[0])).toEqual({ receiver: f.target, args: [rows[0]] });
  });

  it('connects once and cannot be silently re-enabled after stopping', () => {
    const f = fixture();
    const connection = connectCandidates(f.target, create)!;
    const get = f.target._getSuggestions;
    expect(connectCandidates(f.target, () => [])).toBe(connection);
    expect(f.target._getSuggestions).toBe(get);
    connection.stop();
    expect(connectCandidates(f.target, create)).toBe(connection);
    expect(f.target._getSuggestions).toBe(f.originalGet);
  });

  it('handles multiple instances independently and restores descriptors before any candidate exists', () => {
    const a = fixture();
    const b = fixture();
    const descriptor = Object.getOwnPropertyDescriptor(a.target, '_getSuggestions');
    const first = connectCandidates(a.target, create)!;
    const second = connectCandidates(b.target, create)!;
    first.stop();
    expect(Object.getOwnPropertyDescriptor(a.target, '_getSuggestions')).toEqual(descriptor);
    expect(second.isStopped()).toBe(false);
    expect((b.target._getSuggestions('XIT') as object[]).length).toBe(2);
  });

  it('does not restore the renderer after issuing candidates, even if panel state is empty', () => {
    const f = fixture();
    const connection = connectCandidates(f.target, create)!;
    const rows = f.target._getSuggestions('XIT') as object[];
    connection.stop();
    expect(f.target.state.suggestions).toEqual([]);
    expect(f.target._getSuggestions).toBe(f.originalGet);
    expect(connection.retainsRenderer()).toBe(true);
    expect(f.target._renderSuggestion(rows[1])).toBe('XIT HELP | Help');
  });

  it('preserves functions installed by another extension after connection', () => {
    const f = fixture();
    const connection = connectCandidates(f.target, create)!;
    const foreignGet = vi.fn();
    const foreignRender = vi.fn();
    f.target._getSuggestions = foreignGet;
    f.target._renderSuggestion = foreignRender;
    connection.stop();
    expect(f.target._getSuggestions).toBe(foreignGet);
    expect(f.target._renderSuggestion).toBe(foreignRender);
  });

  it('rolls back rendering if installing generation fails', () => {
    const f = fixture();
    let fail = true;
    const proxy = new Proxy(f.target, {
      defineProperty(target, key, descriptor) {
        if (key === '_getSuggestions' && fail) {
          fail = false;
          throw Error('Cannot install');
        }
        return Reflect.defineProperty(target, key, descriptor);
      },
    });
    expect(connectCandidates(proxy, create)).toBeUndefined();
    expect(f.target._getSuggestions).toBe(f.originalGet);
    expect(f.target._renderSuggestion).toBe(f.originalRender);
  });

  it('stops cached callbacks from producing candidates after another extension replaces rendering', () => {
    const f = fixture();
    const connection = connectCandidates(f.target, create)!;
    const cached = f.target._getSuggestions;
    const foreign = vi.fn();
    f.target._renderSuggestion = foreign;
    expect(cached('XIT')).toBe(f.official);
    expect(connection.isStopped()).toBe(true);
    expect(f.target._renderSuggestion).toBe(foreign);
  });

  it('rejects descriptor inspection failures without leaking an exception', () => {
    const proxy = new Proxy(
      {},
      {
        getOwnPropertyDescriptor() {
          throw Error('Unavailable');
        },
      },
    );
    expect(connectCandidates(proxy, create)).toBeUndefined();
  });

  it('rejects accessors, inherited methods, or non-writable methods without modifying them', () => {
    const getter = vi.fn(() => vi.fn());
    const accessor = Object.defineProperty({}, '_getSuggestions', { get: getter });
    expect(connectCandidates(accessor, create)).toBeUndefined();
    expect(getter).not.toHaveBeenCalled();
    expect(connectCandidates(Object.create(fixture().target), create)).toBeUndefined();
    const f = fixture();
    Object.defineProperty(f.target, '_getSuggestions', { writable: false });
    expect(connectCandidates(f.target, create)).toBeUndefined();
    expect(f.target._renderSuggestion).toBe(f.originalRender);
  });

  it('keeps the original non-array result and stops on incompatible return types', () => {
    const f = fixture();
    const result = { suggestions: [] };
    f.originalGet.mockReturnValue(result);
    const connection = connectCandidates(f.target, create)!;
    expect(f.target._getSuggestions('XIT')).toBe(result);
    expect(connection.isStopped()).toBe(true);
  });

  it('delegates safely if another extension freezes the target after connection', () => {
    const f = fixture();
    const connection = connectCandidates(f.target, create)!;
    Object.freeze(f.target);
    expect(() => connection.stop()).not.toThrow();
    expect(f.target._getSuggestions('XIT')).toBe(f.official);
  });
});
