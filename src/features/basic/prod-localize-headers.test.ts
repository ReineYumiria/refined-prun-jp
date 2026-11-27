import { beforeEach, describe, expect, it, vi } from 'vitest';
import { localizeProductionHeaders } from './prod-localize-headers';
import {
  productionHeaderText,
  translateProductionHeader,
} from '@src/infrastructure/i18n/production-headers';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  official: { planet: 'Planet', efficiency: 'Efficiency', slots: 'Slots' } as Record<
    string,
    string | undefined
  >,
  update: undefined as (() => void) | undefined,
  stop: undefined as (() => void) | undefined,
  observe: vi.fn(),
  disconnect: vi.fn(),
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    ProductionLines: {
      table: {
        header: {
          planet: () => mocks.official.planet,
          efficiency: () => mocks.official.efficiency,
          slots: () => mocks.official.slots,
        },
      },
    },
  },
}));
vi.mock('@src/utils/on-node-disconnected', () => ({
  onNodeDisconnectedLazy: (_node: Node, stop: () => void) => {
    mocks.stop = stop;
  },
}));
vi.mock('@src/features/feature-registry', () => ({ default: { add: vi.fn() } }));
vi.mock('@src/infrastructure/prun-ui/tiles', () => ({ default: { observe: vi.fn() } }));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({
  C: { ProductionLines: { table: 'production-table' } },
}));

function tableFixture(labels: string[]) {
  const writes: string[] = [];
  const nodes = labels.map(label => {
    let value = label;
    return {
      get textContent() {
        return value;
      },
      set textContent(text: string) {
        value = text;
        writes.push(text);
      },
    };
  });
  const click = vi.fn();
  const headers = nodes.map(node => ({
    onclick: click,
    ownerDocument: {
      createTreeWalker: () => {
        let visited = false;
        return {
          nextNode: () => {
            if (visited) {
              return null;
            }
            visited = true;
            return node;
          },
        };
      },
    },
  }));
  const query = vi.fn((selector: string) => (selector === 'thead th' ? headers : []));
  const table = { querySelectorAll: query } as unknown as Element;
  return { table, nodes, headers, click, query, writes };
}

beforeEach(() => {
  mocks.locale = 'ja';
  mocks.official = { planet: 'Planet', efficiency: 'Efficiency', slots: 'Slots' };
  mocks.update = undefined;
  mocks.stop = undefined;
  mocks.observe.mockClear();
  mocks.disconnect.mockClear();
  vi.stubGlobal('NodeFilter', { SHOW_TEXT: 4 });
  vi.stubGlobal(
    'MutationObserver',
    class {
      constructor(update: () => void) {
        mocks.update = update;
      }
      observe = mocks.observe;
      disconnect = mocks.disconnect;
    },
  );
});

describe('production header fallback', () => {
  it('falls back for English/missing entries and retains a translated official value', () => {
    expect(productionHeaderText('planet')).toBe('惑星');
    mocks.official.efficiency = undefined;
    expect(productionHeaderText('efficiency')).toBe('効率');
    mocks.official.slots = '公式のスロット';
    expect(productionHeaderText('slots')).toBe('公式のスロット');
    expect(translateProductionHeader('  Planet\n')).toBe('  惑星\n');
    for (const label of ['Queue', 'Order', 'units', 'New Order', 'Planet X', '惑星']) {
      expect(translateProductionHeader(label)).toBe(label);
    }
  });

  it('updates only three header texts, preserves nodes and callbacks, and handles rerendering idempotently', () => {
    const fixture = tableFixture(['Planet', 'Efficiency', 'Slots', 'Queue']);
    const headers = [...fixture.headers];
    localizeProductionHeaders(fixture.table);
    expect(fixture.nodes.map(x => x.textContent)).toEqual(['惑星', '効率', 'スロット', 'Queue']);
    expect(fixture.query).toHaveBeenCalledWith('thead th');
    expect(fixture.headers).toEqual(headers);
    expect(fixture.headers[0].onclick).toBe(fixture.click);
    expect(mocks.observe).toHaveBeenCalledWith(fixture.table, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    expect(fixture.writes).toHaveLength(3);
    mocks.update!();
    expect(fixture.writes).toHaveLength(3);
    fixture.nodes[0].textContent = 'Planet';
    mocks.update!();
    expect(fixture.nodes[0].textContent).toBe('惑星');
    mocks.stop!();
    expect(mocks.disconnect).toHaveBeenCalledOnce();
  });

  it('does not modify or observe English UI', () => {
    mocks.locale = 'en';
    mocks.official.planet = '公式惑星';
    expect(productionHeaderText('planet')).toBe('Planet');
    const fixture = tableFixture(['Planet', 'Efficiency', 'Slots']);
    localizeProductionHeaders(fixture.table);
    expect(fixture.writes).toEqual([]);
    expect(fixture.query).not.toHaveBeenCalled();
    expect(mocks.observe).not.toHaveBeenCalled();
  });
});
