import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkUpdate, startUpdateMonitor, updateRetryKey } from './update-guard';

function manifest(version: string) {
  return { name: 'Refined PrUn JP', manifest_version: 3, version };
}

function storage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      data.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      data.delete(key);
    }),
  };
}
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe('update retry guard', () => {
  it('keeps matching versions and clears only its own record', () => {
    const s = storage();
    s.data.set('user-settings', 'keep');
    s.data.set(updateRetryKey, 'old');
    expect(checkUpdate('1.1.0', manifest('1.1.0'), () => s)).toBe('same');
    expect(s.data.get('user-settings')).toBe('keep');
    expect(s.data.has(updateRetryKey)).toBe(false);
  });
  it('persists the first attempt and blocks the same pair across page instances', () => {
    const s = storage();
    expect(checkUpdate('1.0.0', manifest('1.1.0'), () => s)).toBe('reload');
    expect(s.data.has(updateRetryKey)).toBe(true);
    expect(checkUpdate('1.0.0', manifest('1.1.0'), () => s)).toBe('blocked');
  });
  it('clears after a successful update and permits a later normal update', () => {
    const s = storage();
    const check = (a: string, b: string) => checkUpdate(a, manifest(b), () => s);
    expect(check('1.0.0', '1.1.0')).toBe('reload');
    expect(check('1.1.0', '1.1.0')).toBe('same');
    expect(check('1.1.0', '1.2.0')).toBe('reload');
  });
  it('permits new pairs but caps a continuously changing mismatch at three attempts', () => {
    const s = storage();
    for (const version of ['1.1.0', '1.2.0', '1.3.0']) {
      expect(checkUpdate('1.0.0', manifest(version), () => s)).toBe('reload');
    }
    expect(checkUpdate('1.0.0', manifest('1.4.0'), () => s)).toBe('blocked');
  });
  it('blocks alternating pairs instead of forgetting previous attempts', () => {
    const s = storage();
    const check = (a: string, b: string) => checkUpdate(a, manifest(b), () => s);
    expect(check('1.0.0', '1.1.0')).toBe('reload');
    expect(check('1.1.0', '1.0.0')).toBe('reload');
    expect(check('1.0.0', '1.1.0')).toBe('blocked');
  });
  it.each([
    null,
    {},
    { version: 1 },
    manifest(''),
    manifest('1.0.0-beta'),
    manifest('01.0'),
    manifest('65536'),
    manifest('0.0.0'),
    manifest('1.2.3.4.5'),
  ])('rejects invalid manifest %j without writing', manifest => {
    const s = storage();
    expect(checkUpdate('1.1.0', manifest, () => s)).toBe('invalid');
    expect(s.setItem).not.toHaveBeenCalled();
  });
  it.each([
    { version: '1.1.0' },
    { ...manifest('1.1.0'), name: '' },
    { ...manifest('1.1.0'), manifest_version: 2 },
  ])('rejects malformed manifest structure %j', value => {
    expect(checkUpdate('1.0.0', value, storage)).toBe('invalid');
  });
  it('rejects an invalid runtime version', () =>
    expect(checkUpdate('bad', manifest('1.1.0'), storage)).toBe('invalid'));
  it.each(['access', 'read', 'write', 'silent', 'remove'])(
    'handles storage failure: %s',
    failure => {
      const s = storage();
      if (failure === 'read') {
        s.getItem.mockImplementation(() => {
          throw Error('read');
        });
      }
      if (failure === 'write') {
        s.setItem.mockImplementation(() => {
          throw Error('write');
        });
      }
      if (failure === 'silent') {
        s.setItem.mockImplementation(() => {});
      }
      if (failure === 'remove') {
        s.removeItem.mockImplementation(() => {
          throw Error('remove');
        });
      }
      const get = () => {
        if (failure === 'access') {
          throw Error('access');
        }
        return s;
      };
      expect(checkUpdate('1.0.0', manifest(failure === 'remove' ? '1.0.0' : '1.1.0'), get)).toBe(
        failure === 'remove' ? 'same' : 'blocked',
      );
    },
  );
  it.each(['bad', '{}', '[null]', '[["bad","1.0.0"]]'])(
    'fails closed for malformed records %s',
    raw => {
      const s = storage();
      s.data.set(updateRetryKey, raw);
      expect(checkUpdate('1.0.0', manifest('1.1.0'), () => s)).toBe('blocked');
    },
  );
});

describe('update monitor', () => {
  function setup() {
    vi.useFakeTimers();
    const s = storage();
    const options = {
      current: '1.0.0',
      fetchManifest: vi.fn(async () => manifest('1.1.0')),
      getStorage: () => s,
      notify: vi.fn(),
      reload: vi.fn(),
    };
    return { s, options };
  }
  it('records before scheduling a single reload, even over many poll intervals', async () => {
    const { s, options } = setup();
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(1000);
    expect(s.data.has(updateRetryKey)).toBe(true);
    expect(options.reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2999);
    expect(options.reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10001);
    expect(options.reload).toHaveBeenCalledOnce();
    expect(options.fetchManifest).toHaveBeenCalledOnce();
  });
  it('switches to recovery notice after reloading with the same mismatch', async () => {
    const { options } = setup();
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(4000);
    options.notify.mockClear();
    options.reload.mockClear();
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(10000);
    expect(options.notify).toHaveBeenCalledWith(true, '1.1.0');
    expect(options.reload).not.toHaveBeenCalled();
  });
  it('keeps monitoring matching versions and detects a later update', async () => {
    const { options } = setup();
    options.fetchManifest.mockResolvedValueOnce(manifest('1.0.0'));
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(1000);
    expect(options.notify).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(4000);
    expect(options.reload).toHaveBeenCalledOnce();
  });
  it('never overlaps slow manifest requests', async () => {
    const { options } = setup();
    let resolve!: (x: ReturnType<typeof manifest>) => void;
    options.fetchManifest.mockImplementation(
      () =>
        new Promise(r => {
          resolve = r;
        }),
    );
    const stop = startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(10000);
    expect(options.fetchManifest).toHaveBeenCalledOnce();
    stop();
    resolve(manifest('1.1.0'));
    await vi.advanceTimersByTimeAsync(10000);
    expect(options.reload).not.toHaveBeenCalled();
    expect(options.notify).not.toHaveBeenCalled();
  });
  it('stops on fetch failure without treating it as an update', async () => {
    const { options } = setup();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    options.fetchManifest.mockRejectedValue(Error('network'));
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(10000);
    expect(options.fetchManifest).toHaveBeenCalledOnce();
    expect(options.reload).not.toHaveBeenCalled();
  });
  it('does not reload for invalid manifest data', async () => {
    const { options } = setup();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    options.fetchManifest.mockResolvedValue(manifest('bad'));
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(10000);
    expect(options.notify).not.toHaveBeenCalled();
    expect(options.reload).not.toHaveBeenCalled();
  });
  it('can cancel a scheduled reload', async () => {
    const { options } = setup();
    const stop = startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(1000);
    stop();
    await vi.advanceTimersByTimeAsync(10000);
    expect(options.reload).not.toHaveBeenCalled();
  });
  it('keeps protection when notification rendering fails', async () => {
    const { options } = setup();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    options.notify.mockImplementation(() => {
      throw Error('DOM');
    });
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(4000);
    expect(options.reload).toHaveBeenCalledOnce();
    options.reload.mockClear();
    startUpdateMonitor(options);
    await vi.advanceTimersByTimeAsync(10000);
    expect(options.reload).not.toHaveBeenCalled();
  });
});
