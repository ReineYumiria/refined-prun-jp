import { afterEach, describe, expect, it, vi } from 'vitest';
import { showUpdateNotice, updateNoticeText } from './update-notice';
const mocks = vi.hoisted(() => ({ locale: 'ja' }));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});
describe('update recovery translation', () => {
  it.each(['ja', 'en'])('shows versions and recovery instructions in %s', locale => {
    mocks.locale = locale;
    const text = updateNoticeText(true, '1.0.0', '1.1.0');
    expect(text).toContain('1.0.0');
    expect(text).toContain('1.1.0');
    expect(text).toContain('Refined PrUn JP');
    expect(text).toContain(locale === 'ja' ? 'Chromeの拡張機能管理画面' : 'Chrome Extensions');
    expect(updateNoticeText(false, '1.0.0', '1.1.0')).toContain(
      locale === 'ja' ? '3秒' : '3 seconds',
    );
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it('renders a dismissible non-modal notice without official CSS or Vue', () => {
  const nodes: {
    [key: string]: unknown;
    style: { cssText: string };
    children: unknown[];
    remove: ReturnType<typeof vi.fn>;
    append: ReturnType<typeof vi.fn>;
    setAttribute: ReturnType<typeof vi.fn>;
    addEventListener: ReturnType<typeof vi.fn>;
  }[] = [];
  const createElement = () => {
    const node = {
      style: { cssText: '' },
      children: [] as unknown[],
      remove: vi.fn(),
      append: vi.fn((...items: unknown[]) => {
        node.children.push(...items);
      }),
      setAttribute: vi.fn(),
      addEventListener: vi.fn(),
    };
    nodes.push(node);
    return node;
  };
  const body = { append: vi.fn() };
  vi.stubGlobal('document', { getElementById: () => null, createElement, body });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  showUpdateNotice(true, '1.0.0', '1.1.0');
  expect(body.append).toHaveBeenCalledWith(nodes[0]);
  expect(nodes[0].setAttribute).toHaveBeenCalledWith('role', 'status');
  expect(nodes[0].style.cssText).not.toContain('inset:0');
  expect(nodes[1].textContent).toContain('1.0.0');
  const callback = nodes[2].addEventListener.mock.calls[0][1] as () => void;
  callback();
  expect(nodes[0].remove).toHaveBeenCalledOnce();
});
