import { describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import CopyButton from './CopyButton.vue';

vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: { Button: {} } }));
vi.mock('@src/hooks/use-clipboard', async () => {
  const { ref } = await import('vue');
  return { useClipboard: () => ({ copied: ref(true), copy: vi.fn() }) };
});

describe('copy button labels', () => {
  it('keeps the existing default text and completion tooltip', async () => {
    const html = await renderToString(
      createSSRApp(CopyButton, { copyFn: () => 'Unchanged output' }),
    );
    expect(html).toContain('COPY');
    expect(html).toContain('data-tooltip="Copied!"');
  });

  it('accepts localized labels only for callers that provide them', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            CopyButton,
            { copyFn: () => 'Unchanged output', copiedTooltip: 'コピーしました！' },
            { default: () => 'コピー' },
          ),
      }),
    );
    expect(html).toContain('コピー');
    expect(html).toContain('data-tooltip="コピーしました！"');
    expect(html).not.toContain('COPY');
  });
});
