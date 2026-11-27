import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, type Slots } from 'vue';
import { renderToString } from 'vue/server-renderer';
import BurnActWindow from './BurnActWindow.vue';

const mocks = vi.hoisted(() => ({
  locale: 'ja',
  known: true,
  parameters: ['Known'],
  pkg: undefined as UserData.ActionPackageData | undefined,
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale) };
});
vi.mock('@src/hooks/use-xit-parameters', () => ({ useXitParameters: () => mocks.parameters }));
vi.mock('@src/hooks/use-min-buffer-height', () => ({ useMinBufferHeight: vi.fn() }));
vi.mock('@src/infrastructure/prun-api/data/sites', () => ({
  sitesStore: {
    getByPlanetNaturalIdOrName: () => (mocks.known ? { address: 'unchanged' } : undefined),
  },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNameFromAddress: () => 'My {Planet}',
}));
vi.mock('@src/features/XIT/ACT/actions/mtra/offload-package', () => ({
  buildOffloadPackage: vi.fn(),
}));
vi.mock('@src/features/XIT/ACT/material-groups/resupply/bill', () => ({
  computeResupplyBill: vi.fn(),
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({
  C: {
    FormComponent: {},
    forms: {},
    DynamicInput: {},
    RadioItem: {},
    effects: {},
    fonts: {},
    type: {},
  },
}));
vi.mock('@src/features/XIT/ACT/ExecuteActionPackage.vue', async () => {
  const { h } = await import('vue');
  return {
    default: {
      props: ['pkg', 'afterExecute'],
      setup: (props: { pkg: UserData.ActionPackageData }, { slots }: { slots: Slots }) => {
        mocks.pkg = props.pkg;
        return () => h('div', slots.extra?.());
      },
    },
  };
});

beforeEach(() => {
  mocks.locale = 'ja';
  mocks.known = true;
  mocks.parameters = ['Known'];
  mocks.pkg = undefined;
});

describe('BURN resupply presentation', () => {
  it('translates dedicated controls without translating package names, types or references', async () => {
    const japanese = await renderToString(createSSRApp(BurnActWindow));
    expect(japanese).toContain('荷下ろし用JSONを生成');
    expect(japanese).toContain('エージェント');
    expect(mocks.pkg?.global.name).toBe('Burn Resupply: My {Planet}');
    expect(mocks.pkg?.groups[0].type).toBe('Resupply');
    expect(mocks.pkg?.groups[0].name).toBe('Resupply');
    expect(mocks.pkg?.actions[0].group).toBe('Resupply');
    expect(mocks.pkg?.actions.map(x => x.type)).toEqual(['CX Buy', 'MTRA']);
    const saved = JSON.stringify(mocks.pkg);
    mocks.locale = 'en';
    const english = await renderToString(createSSRApp(BurnActWindow));
    expect(english).toContain('Generate Return JSON');
    expect(english).toContain('generate return json');
    expect(english).toContain('Agent');
    expect(english).toContain('agent');
    expect(JSON.stringify(mocks.pkg)).toBe(saved);
  });

  it('keeps missing planet parameters literal and escapes displayed text', async () => {
    mocks.known = false;
    mocks.parameters = ['<planet>{name}'];
    expect(await renderToString(createSSRApp(BurnActWindow))).toContain(
      '惑星「&lt;planet&gt;{name}」が見つかりません。',
    );
    mocks.locale = 'en';
    expect(await renderToString(createSSRApp(BurnActWindow))).toContain(
      'Planet &quot;&lt;planet&gt;{name}&quot; not found.',
    );
    expect(mocks.pkg).toBeUndefined();
  });
});
