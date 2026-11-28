import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import vm from 'node:vm';
import ts from 'typescript';
import prepareSource from './refined-prun-prepare.ts?raw';
import startupSource from './refined-prun-startup.ts?raw';
import recoverySource from './refined-prun-recovery.ts?raw';

class Element extends EventTarget {
  values = new Map<string, string>();
  children: Element[] = [];
  parent?: Element;
  dataset: Record<string, string> = {};
  content?: Element;
  onAppend?: (node: Element) => void;
  id = '';
  textContent = '';
  nonce = '';
  async = false;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  sheet = { cssRules: { length: 0 } };
  classList = { contains: () => false };
  constructor(readonly tag: string) {
    super();
    if (tag === 'template') {
      this.content = new Element('fragment');
    }
  }
  get attributes() {
    return [...this.values].map(([name, value]) => ({ name, value }));
  }
  get isConnected(): boolean {
    return this.tag === 'html' || !!this.parent?.isConnected;
  }
  get src() {
    return this.values.get('src') ?? '';
  }
  set src(value: string) {
    this.values.set('src', value);
  }
  get type() {
    return this.values.get('type') ?? '';
  }
  set type(value: string) {
    this.values.set('type', value);
  }
  setAttribute(name: string, value: string) {
    this.values.set(name, value);
  }
  hasAttribute(name: string) {
    return this.values.has(name);
  }
  removeAttribute(name: string) {
    this.values.delete(name);
  }
  appendChild(node: Element) {
    node.parent = this;
    this.children.push(node);
    this.onAppend?.(node);
    return node;
  }
  remove() {
    if (this.parent) {
      this.parent.children = this.parent.children.filter(x => x !== this);
    }
    this.parent = undefined;
  }
  replaceWith(node: Element) {
    const parent = this.parent!;
    parent.children[parent.children.indexOf(this)] = node;
    node.parent = parent;
    this.parent = undefined;
  }
  get firstElementChild() {
    return this.children[0];
  }
  get previousElementSibling() {
    return this.parent?.children[this.parent.children.indexOf(this) - 1];
  }
  after(node: Element) {
    const p = this.parent!;
    p.children.splice(p.children.indexOf(this) + 1, 0, node);
    node.parent = p;
  }
  getElementsByTagName(tag: string) {
    return this.children.filter(x => x.tag === tag);
  }
}

function fixture() {
  const root = new Element('html'),
    head = new Element('head'),
    body = new Element('body');
  root.appendChild(head);
  root.appendChild(body);
  const original = new Element('script');
  original.src = 'https://apex.prosperousuniverse.com/app.js';
  original.nonce = 'nonce';
  original.setAttribute('integrity', 'sha256-fixture');
  head.appendChild(original);
  const document = {
    documentElement: root,
    head,
    body,
    createElement: (tag: string) => new Element(tag),
    getElementById: (id: string) =>
      [...head.children, ...root.children.flatMap(x => x.children)].find(x => x.id === id),
    querySelectorAll: () => head.children.filter(x => x.tag === 'template'),
  };
  const window = {
    addEventListener: vi.fn(),
    postMessage: vi.fn(),
    __refinedPrunEarlyBoot: undefined as EarlyBoot | undefined,
  };
  const observers: { callback: () => void; disconnect: ReturnType<typeof vi.fn> }[] = [];
  const chrome = {
    storage: {
      local: {
        get: vi.fn((): Promise<Record<string, unknown>> => Promise.resolve({})),
        set: vi.fn(),
      },
    },
    runtime: {
      getURL: (file: string) => `chrome-extension://fixture/${file}`,
      getManifest: () => ({ version: '1.2.0' }),
    },
  };
  const context = vm.createContext({
    document,
    window,
    chrome,
    crypto: { getRandomValues: (values: Uint32Array) => values },
    HTMLTemplateElement: class {
      static [Symbol.hasInstance](x: Element) {
        return x.tag === 'template';
      }
    },
    HTMLScriptElement: class {
      static [Symbol.hasInstance](x: Element) {
        return x.tag === 'script';
      }
    },
    URL,
    Event,
    console: { warn: vi.fn() },
    setTimeout,
    clearTimeout,
    MutationObserver: class {
      disconnect = vi.fn();
      observe = vi.fn();
      constructor(callback: () => void) {
        observers.push({ callback, disconnect: this.disconnect });
      }
    },
  });
  const run = (source: string) =>
    vm.runInContext(
      ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } })
        .outputText,
      context,
    );
  head.onAppend = node => {
    if (node.src.endsWith('refined-prun-recovery.js')) {
      run(recoverySource);
    }
  };
  run(prepareSource);
  return {
    document,
    window,
    chrome,
    head,
    root,
    original,
    observers,
    run,
    boot: window.__refinedPrunEarlyBoot!,
  };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
describe('product pre-injection boot', () => {
  it('restores multiple owned scripts and preserves module and async attributes', () => {
    const x = fixture();
    const second = new Element('script');
    second.src = 'https://apex.prosperousuniverse.com/module.js';
    second.type = 'module';
    second.async = true;
    second.setAttribute('crossorigin', 'anonymous');
    x.head.appendChild(second);
    x.observers[0].callback();
    x.boot.fail('test');
    const restored = x.head.children.filter(e => e.src.startsWith('https://apex.'));
    expect(restored).toHaveLength(2);
    expect(restored[1].type).toBe('module');
    expect(restored[1].async).toBe(true);
    expect(restored[1].values.get('crossorigin')).toBe('anonymous');
  });
  it('releases a CSS wait on timeout and ignores a late load callback', async () => {
    const x = fixture();
    x.run(startupSource);
    const container = x.root.children.find(e => e.tag === 'refined-prun')!;
    const css = container.children[0];
    const lateLoad = css.onload!;
    await vi.advanceTimersByTimeAsync(30000);
    lateLoad();
    await vi.advanceTimersByTimeAsync(0);
    expect(x.boot.state).toBe('failed');
    expect(container.isConnected).toBe(false);
    expect(x.window.addEventListener).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('restores owned attributes once after failure and refuses later injection', () => {
    const x = fixture();
    const inject = vi.fn();
    x.boot.fail('test');
    x.boot.fail('test');
    expect(x.boot.state).toBe('failed');
    expect(x.head.children.filter(e => e.src.includes('/app.js'))).toHaveLength(1);
    expect(x.head.children[0].src).toContain('/app.js');
    expect(x.head.children[0].nonce).toBe('nonce');
    expect(x.head.children[0].values.get('integrity')).toBe('sha256-fixture');
    expect(x.boot.handoff(new Element('script') as unknown as HTMLScriptElement, inject)).toBe(
      false,
    );
    expect(inject).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('times out only before handoff', async () => {
    const x = fixture();
    await vi.advanceTimersByTimeAsync(30000);
    expect(x.boot.state).toBe('failed');
    expect(x.head.children[0].src).toContain('/app.js');
  });
  it('hands off synchronously and accepts only the injected element request once', async () => {
    const x = fixture();
    const script = new Element('script');
    expect(x.boot.handoff(script as unknown as HTMLScriptElement, () => {})).toBe(true);
    x.boot.fail('late');
    await vi.advanceTimersByTimeAsync(40000);
    expect(x.boot.state).toBe('handed-off');
    expect(x.head.children[0].hasAttribute('src')).toBe(false);
    script.dispatchEvent(new Event('refined-prun-resume-app'));
    const restored = x.head.children[0];
    script.dispatchEvent(new Event('refined-prun-resume-app'));
    expect(x.head.children[0]).toBe(restored);
    expect(restored.src).toContain('/app.js');
  });
  it('does not recover after an ambiguous synchronous injection exception', () => {
    const x = fixture();
    x.boot.handoff(new Element('script') as unknown as HTMLScriptElement, () => {
      throw Error('append');
    });
    x.boot.fail('late');
    expect(x.boot.state).toBe('handed-off');
    expect(x.head.children[0].hasAttribute('src')).toBe(false);
  });
  it('does not restore removed nodes or capture foreign domains and inline scripts', () => {
    const x = fixture();
    x.original.remove();
    const foreign = new Element('script');
    foreign.src = 'https://apex.prosperousuniverse.com.attacker.invalid/x.js';
    x.head.appendChild(foreign);
    const inline = new Element('script');
    inline.textContent = 'https://example.com/a.js';
    x.head.appendChild(inline);
    x.observers[0].callback();
    x.boot.fail('test');
    expect(x.head.children).toContain(foreign);
    expect(x.head.children).toContain(inline);
    expect(x.head.children.some(e => e.src.includes('/app.js'))).toBe(false);
  });
  it('prevents duplicate startup ownership and repeat prepare', () => {
    const x = fixture();
    expect(x.boot.claim()).toBe(true);
    expect(x.boot.claim()).toBe(false);
    x.run(prepareSource);
    expect(x.window.__refinedPrunEarlyBoot).toBe(x.boot);
    expect(x.observers).toHaveLength(1);
  });
  it('continues restoration when a cleanup throws', () => {
    const x = fixture();
    x.boot.addCleanup(() => {
      throw Error('cleanup');
    });
    x.boot.fail('test');
    expect(x.head.children[0].src).toContain('/app.js');
  });
  it('cleans CSS and prevents saving after CSS failure', async () => {
    const x = fixture();
    x.run(startupSource);
    await Promise.resolve();
    const container = x.root.children.find(e => e.tag === 'refined-prun')!;
    const css = container.children[0];
    css.onerror!();
    await Promise.resolve();
    expect(x.boot.state).toBe('failed');
    expect(container.isConnected).toBe(false);
    expect(css.onload).toBe(null);
    expect(x.window.addEventListener).not.toHaveBeenCalled();
  });
  it('handles storage rejection before CSS finishes', async () => {
    const x = fixture();
    x.chrome.storage.local.get.mockRejectedValue(Error('storage'));
    x.run(startupSource);
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();
    expect(x.boot.state).toBe('failed');
    expect(x.window.addEventListener).not.toHaveBeenCalled();
  });
  it('ignores late settings after timeout', async () => {
    const x = fixture();
    let resolve!: (value: Record<string, unknown>) => void;
    x.chrome.storage.local.get.mockReturnValue(new Promise(r => (resolve = r)));
    x.run(startupSource);
    const container = x.root.children.find(e => e.tag === 'refined-prun')!;
    container.children[0].onload!();
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(30000);
    resolve({});
    await Promise.resolve();
    await Promise.resolve();
    expect(x.boot.state).toBe('failed');
    expect(x.window.addEventListener).not.toHaveBeenCalled();
    expect(container.isConnected).toBe(false);
  });
  it('registers saving only after normal handoff', async () => {
    const x = fixture();
    x.run(startupSource);
    const container = x.root.children.find(e => e.tag === 'refined-prun')!;
    container.children[0].onload!();
    await Promise.resolve();
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(x.boot.state).toBe('handed-off');
    expect(x.window.addEventListener).toHaveBeenCalledTimes(1);
    expect(container.children.some(e => e.tag === 'script')).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
