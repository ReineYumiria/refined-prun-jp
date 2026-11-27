import { describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import SidebarButtons from './SidebarButtons.vue';
import { userData } from '@src/store/user-data';

const mocks = vi.hoisted(() => ({ showBuffer: vi.fn(), draggable: vi.fn() }));

vi.mock('@src/store/user-data', async () => {
  const { reactive } = await import('vue');
  return {
    userData: reactive({
      settings: {
        sidebar: [
          ['BS', 'BS'],
          ['COM', 'COM'],
          ['CORP', 'CORP'],
          ['CXL', 'CXL'],
          ['FLT', 'FLT'],
          ['INV', 'INV'],
          ['MU', 'MU'],
          ['PROD', 'PROD'],
          ['LEAD', 'LEAD'],
          ['CMDS', 'CMDS'],
          ['CONTS', 'XIT CONTS'],
          ['FIN', 'XIT FIN'],
          ['ACT', 'XIT ACT'],
          ['BURN', 'XIT BURN'],
          ['REP', 'XIT REP'],
          ['SET', 'XIT SET'],
          ['HELP', 'XIT HELP'],
        ],
      },
    }),
  };
});
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: mocks.showBuffer }));
vi.mock('./sidebar-tooltips', () => ({
  getSidebarTooltip: (command: string) => `Tooltip: ${command}`,
}));
vi.mock('@src/features/XIT/CONTS/utils', () => ({ canAcceptContract: () => false }));
vi.mock('@src/infrastructure/prun-api/data/contracts', async () => ({
  contractsStore: { all: (await import('vue')).ref([]) },
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', async () => ({
  C: { Frame: {}, effects: {}, fonts: {}, type: {} },
  prunStyleUpdated: (await import('vue')).ref(false),
}));
vi.mock('vue-draggable-plus', () => ({
  vDraggable: {
    getSSRProps: (binding: { value: unknown }) => {
      mocks.draggable(binding.value);
      return {};
    },
  },
}));

describe('sidebar button wiring', () => {
  it('keeps all 17 tooltips, custom labels, ordering and the saved drag-and-drop array', async () => {
    const sidebar = userData.settings.sidebar;
    sidebar[0][0] = '自分の拠点';
    const saved = JSON.stringify(sidebar);
    const html = await renderToString(createSSRApp(SidebarButtons));
    expect([...html.matchAll(/data-tooltip="([^"]*)"/g)].map(x => x[1])).toEqual(
      sidebar.map(x => `Tooltip: ${x[1]}`),
    );
    expect(html.match(/data-tooltip-position="right"/g)).toHaveLength(17);
    expect(html).toContain('自分の拠点');
    expect(mocks.draggable.mock.calls[0][0][0]).toBe(sidebar);
    expect(JSON.stringify(sidebar)).toBe(saved);
    sidebar.reverse();
    const reordered = await renderToString(createSSRApp(SidebarButtons));
    expect([...reordered.matchAll(/data-tooltip="([^"]*)"/g)].map(x => x[1])).toEqual(
      sidebar.map(x => `Tooltip: ${x[1]}`),
    );
    expect(userData.settings.sidebar).toBe(sidebar);
  });
});
