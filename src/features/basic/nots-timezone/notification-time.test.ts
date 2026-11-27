import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive, nextTick } from 'vue';
import { connectNotificationTimes } from './notification-time';
const mocks = vi.hoisted(() => ({ disposals: [] as (() => void)[] }));
vi.mock('@src/utils/on-node-disconnected', () => ({
  onNodeDisconnected: (_root: unknown, stop: () => void) => mocks.disposals.push(stop),
}));
const observers: FakeObserver[] = [];
class Element {
  children: Element[] = [];
  parentElement: Element | null = null;
  style: Record<string, string> = {};
  attrs = new Map<string, string>();
  textContent = '';
  tagName = 'DIV';
  connected = false;
  fail = false;
  get isConnected(): boolean {
    return this.connected || !!this.parentElement?.isConnected;
  }
  get nextSibling() {
    const siblings = this.parentElement?.children ?? [];
    return siblings[siblings.indexOf(this) + 1] ?? null;
  }
  get classList() {
    return {
      contains: (name: string) => (this.attrs.get('class') ?? '').split(' ').includes(name),
    };
  }
  getAttribute(name: string) {
    return this.attrs.get(name) ?? null;
  }
  setAttribute(name: string, value: string) {
    this.attrs.set(name, value);
    notify();
  }
  contains(node: Element): boolean {
    return node === this || this.children.some(x => x.contains(node));
  }
  getElementsByClassName(name: string): Element[] {
    return this.children.flatMap(x => [
      ...(x.classList.contains(name) ? [x] : []),
      ...x.getElementsByClassName(name),
    ]);
  }
  append(node: Element) {
    node.remove();
    this.children.push(node);
    node.parentElement = this;
    notify();
  }
  after(node: Element) {
    if (this.fail) {
      throw Error('insertion failed');
    }
    const parent = this.parentElement!;
    node.remove();
    parent.children.splice(parent.children.indexOf(this) + 1, 0, node);
    node.parentElement = parent;
    notify();
  }
  remove() {
    if (!this.parentElement) {
      return;
    }
    const parent = this.parentElement;
    parent.children.splice(parent.children.indexOf(this), 1);
    this.parentElement = null;
    notify();
  }
}
class FakeObserver {
  active = false;
  pending = false;
  constructor(public callback: () => void) {
    observers.push(this);
  }
  observe() {
    this.active = true;
  }
  disconnect() {
    this.active = false;
  }
}
function notify() {
  for (const observer of observers) {
    if (!observer.active || observer.pending) {
      continue;
    }
    observer.pending = true;
    queueMicrotask(() => {
      observer.pending = false;
      if (observer.active) {
        observer.callback();
      }
    });
  }
}
async function flush() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
    await nextTick();
  }
}
function fixture(id = 'a') {
  const root = new Element();
  root.connected = true;
  const row = new Element();
  row.setAttribute('class', 'row');
  row.setAttribute('data-prun-id', id);
  const time = new Element();
  time.setAttribute('class', 'time');
  time.textContent = '2 hours ago';
  time.setAttribute('data-tooltip', 'official');
  row.append(time);
  root.append(row);
  return { root, row, time };
}
function supplements(row: Element) {
  return row.children.filter(x => x.attrs.has('data-rp-nots-timezone'));
}
const timestamp = Date.parse('2026-12-31T18:00Z');
function setup(f = fixture()) {
  const alerts = reactive<Record<string, { id: string; time?: { timestamp?: number } | null }>>({
    a: { id: 'a', time: { timestamp } },
  });
  const onError = vi.fn();
  const options = {
    rowClass: 'row',
    timeClass: 'time',
    getAlert: (id: string) => alerts[id],
    format: (value: number) => `Full ${value}`,
    onError,
  };
  const stop = connectNotificationTimes(f.root as unknown as HTMLElement, options);
  return { ...f, alerts, onError, options, stop };
}
beforeEach(() => {
  observers.length = 0;
  mocks.disposals.length = 0;
  vi.stubGlobal('HTMLElement', Element);
  vi.stubGlobal('MutationObserver', FakeObserver);
  vi.stubGlobal('document', {
    createElement: () => {
      const node = new Element();
      node.tagName = 'SPAN';
      return node;
    },
  });
});
afterEach(() => {
  for (const dispose of mocks.disposals) {
    dispose();
  }
  for (const observer of observers) {
    observer.disconnect();
  }
  vi.unstubAllGlobals();
});

describe('NOTS local connection', () => {
  it('uses the exact notification ID and preserves official text and tooltip', async () => {
    const f = setup();
    await flush();
    expect(supplements(f.row)).toHaveLength(1);
    expect(supplements(f.row)[0].textContent).toBe(`Full ${timestamp}`);
    expect(f.time.textContent).toBe('2 hours ago');
    expect(f.time.getAttribute('data-tooltip')).toBe('official');
  });
  it('does not insert without a row ID', async () => {
    const f = fixture('');
    setup(f);
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
  });
  it('waits for store data and removes deleted data without polling', async () => {
    const f = setup(fixture('b'));
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
    f.alerts.b = { id: 'b', time: { timestamp } };
    await flush();
    expect(supplements(f.row)).toHaveLength(1);
    delete f.alerts.b;
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
  });
  it('rejects a prefix-store match with a different full ID', async () => {
    const f = setup();
    f.alerts.a.id = 'another';
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
  });
  it.each([NaN, Infinity, -Infinity, 9e15, undefined])(
    'does not display invalid timestamp %s',
    async value => {
      const f = setup();
      f.alerts.a.time = { timestamp: value };
      await flush();
      expect(supplements(f.row)).toHaveLength(0);
    },
  );
  it('handles missing time data', async () => {
    const f = setup();
    f.alerts.a.time = null;
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
  });
  it('updates timestamps without duplicating nodes', async () => {
    const f = setup();
    f.alerts.a.time!.timestamp = timestamp + 60000;
    await flush();
    expect(supplements(f.row)).toHaveLength(1);
    expect(supplements(f.row)[0].textContent).toBe(`Full ${timestamp + 60000}`);
  });
  it('clears old text when a row is reused for another notification', async () => {
    const f = setup();
    f.row.setAttribute('data-prun-id', 'b');
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
    f.alerts.b = { id: 'b', time: { timestamp: timestamp + 1 } };
    await flush();
    expect(supplements(f.row)[0].textContent).toBe(`Full ${timestamp + 1}`);
  });
  it('does not attach to ambiguous or missing time elements', async () => {
    const f = setup();
    const time = new Element();
    time.setAttribute('class', 'time');
    f.row.append(time);
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
    time.remove();
    f.time.remove();
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
  });
  it('does not borrow a nested notification time', async () => {
    const f = fixture();
    const inner = new Element();
    inner.setAttribute('class', 'row');
    inner.append(f.time);
    f.row.append(inner);
    setup(f);
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
  });
  it('handles new rows and cleans removed row nodes', async () => {
    const f = setup();
    const second = fixture();
    f.root.append(second.row);
    await flush();
    expect(supplements(second.row)).toHaveLength(1);
    second.row.remove();
    await flush();
    expect(supplements(second.row)).toHaveLength(0);
  });
  it('keeps independent nodes in multiple buffers', async () => {
    const a = setup();
    const b = setup();
    await flush();
    a.stop();
    expect(supplements(a.row)).toHaveLength(0);
    expect(supplements(b.row)).toHaveLength(1);
  });
  it('cleans watchers and observers on buffer close', async () => {
    const f = setup();
    mocks.disposals[0]();
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
    expect(observers.every(x => !x.active)).toBe(true);
    f.alerts.a.time!.timestamp = timestamp + 1;
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
    f.stop();
  });
  it('recovers from a local redraw but bounds repeated external removal', async () => {
    const f = setup();
    await flush();
    for (let i = 0; i < 3; i++) {
      supplements(f.row)[0].remove();
      await flush();
    }
    expect(supplements(f.row)).toHaveLength(0);
    expect(f.onError).toHaveBeenCalledTimes(1);
    notify();
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
  });
  it('stops only the failing row when insertion fails', async () => {
    const f = fixture();
    f.time.fail = true;
    const data = setup(f);
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
    expect(data.onError).toHaveBeenCalledTimes(1);
    expect(f.time.textContent).toBe('2 hours ago');
  });
  it('removes only its supplement if formatting fails', async () => {
    const f = setup();
    f.options.format = () => {
      throw Error('format failed');
    };
    notify();
    await flush();
    expect(supplements(f.row)).toHaveLength(0);
    expect(f.time.textContent).toBe('2 hours ago');
    expect(f.onError).toHaveBeenCalledTimes(1);
  });
  it('leaves third-party nodes and alert data unchanged', async () => {
    const f = fixture();
    const other = new Element();
    other.textContent = 'other extension';
    f.row.append(other);
    const data = setup(f);
    const before = JSON.stringify(data.alerts);
    await flush();
    data.stop();
    expect(f.row.children).toEqual([f.time, other]);
    expect(JSON.stringify(data.alerts)).toBe(before);
  });
});
