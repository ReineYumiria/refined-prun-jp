import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { TYPE, type MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { L, loadPrunI18N } from '@src/infrastructure/prun-ui/i18n';
import './mtra-localize-amount';
const mocks = vi.hoisted(() => ({ locale: 'ja', init: undefined as unknown as () => void }));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { getExtensionLocale: () => mocks.locale, t: createTranslator(() => mocks.locale) };
});
vi.mock('@src/features/feature-registry', () => ({
  default: {
    add: (_url: string, init: () => void) => {
      mocks.init = init;
    },
  },
}));
vi.mock('@src/infrastructure/prun-api/data/materials', () => ({
  materialsStore: { all: { value: [] } },
}));
let gameWindow: { PrUn_i18n: Record<string, MessageFormatElement[]> };
function dictionary(label: string): Record<string, MessageFormatElement[]> {
  return {
    'MaterialTransfer.label.amountSlider': [{ type: TYPE.literal, value: label }],
    'MaterialTransfer.label.amount': [{ type: TYPE.literal, value: label }],
    'MaterialTransfer.label.material': [{ type: TYPE.literal, value: 'Material' }],
    'PaymentConditionEditForm.form.amount': [{ type: TYPE.literal, value: '金額' }],
    'ForExPlaceOrderForm.label.amount': [{ type: TYPE.literal, value: '金額' }],
    'ComExPlaceOrderForm.label.amount': [{ type: TYPE.literal, value: 'Amount' }],
  };
}
beforeEach(() => {
  mocks.locale = 'ja';
  gameWindow = { PrUn_i18n: dictionary('金額') };
  vi.stubGlobal('window', gameWindow);
  loadPrunI18N();
});
afterEach(() => vi.unstubAllGlobals());
describe('material transfer Amount translation', () => {
  it.each(['amountSlider', 'amount'] as const)(
    'changes %s through the real shared official AST',
    key => {
      const originalAst = gameWindow.PrUn_i18n[`MaterialTransfer.label.${key}`];
      mocks.init();
      expect(L.MaterialTransfer.label[key]()).toBe('数量');
      expect(gameWindow.PrUn_i18n[`MaterialTransfer.label.${key}`]).toBe(originalAst);
      expect(originalAst).toEqual([{ type: TYPE.literal, value: '数量' }]);
    },
  );
  it('preserves both original Amount labels in English', () => {
    mocks.locale = 'en';
    gameWindow.PrUn_i18n = dictionary('Amount');
    loadPrunI18N();
    const before = JSON.stringify(gameWindow.PrUn_i18n);
    mocks.init();
    expect(L.MaterialTransfer.label.amountSlider()).toBe('Amount');
    expect(L.MaterialTransfer.label.amount()).toBe('Amount');
    expect(JSON.stringify(gameWindow.PrUn_i18n)).toBe(before);
  });
  it('does not change payment, currency exchange, order quantity or unrelated material labels', () => {
    const keys = [
      'PaymentConditionEditForm.form.amount',
      'ForExPlaceOrderForm.label.amount',
      'ComExPlaceOrderForm.label.amount',
      'MaterialTransfer.label.material',
    ];
    const before = keys.map(key => JSON.stringify(gameWindow.PrUn_i18n[key]));
    mocks.init();
    expect(keys.map(key => JSON.stringify(gameWindow.PrUn_i18n[key]))).toEqual(before);
    expect(L.PaymentConditionEditForm.form.amount()).toBe('金額');
    expect(L.ForExPlaceOrderForm.label.amount()).toBe('金額');
  });
  it('changes exactly two namespaced leaves and is idempotent', () => {
    const before = structuredClone(gameWindow.PrUn_i18n);
    mocks.init();
    const changed = Object.keys(before).filter(
      key => JSON.stringify(before[key]) !== JSON.stringify(gameWindow.PrUn_i18n[key]),
    );
    expect(changed.sort()).toEqual([
      'MaterialTransfer.label.amount',
      'MaterialTransfer.label.amountSlider',
    ]);
    const once = JSON.stringify(gameWindow.PrUn_i18n);
    mocks.init();
    expect(JSON.stringify(gameWindow.PrUn_i18n)).toBe(once);
  });
  it('leaves non-Japanese dictionaries unchanged', () => {
    mocks.locale = 'de';
    const before = JSON.stringify(gameWindow.PrUn_i18n);
    mocks.init();
    expect(JSON.stringify(gameWindow.PrUn_i18n)).toBe(before);
  });
});
