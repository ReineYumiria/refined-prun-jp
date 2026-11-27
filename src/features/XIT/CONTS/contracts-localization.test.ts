import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import CONTS from './CONTS.vue';
import CONTC from '../CONTC/CONTC.vue';
import ConditionText from '../CONTC/ConditionText.vue';
import ConditionItem from './ConditionItem.vue';
import './CONTS';
import '../CONTC/CONTC';
import { isFulfillable } from '@src/core/contract-conditions';

interface Entry {
  contract: PrunApi.Contract;
  condition: PrunApi.ContractCondition;
  deadline: number;
  dependencies: PrunApi.ContractCondition[];
}
const mocks = vi.hoisted(() => ({
  locale: 'ja',
  contracts: [] as PrunApi.Contract[],
  current: [] as Entry[],
  later: [] as Entry[],
  partner: [] as Entry[],
  fulfill: vi.fn(),
  titles: {} as Record<string, () => string>,
}));
vi.mock('@src/features/XIT/xit-registry', () => ({
  default: {
    add: (descriptor: { command: string[]; name: () => string }) => {
      mocks.titles[descriptor.command[0]] = descriptor.name;
    },
  },
}));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: {
    Contract: {
      partner: () => 'Partner',
      table: { deadline: () => 'Deadline', condition: () => 'Condition' },
    },
    ContractCondition: { fulfill: () => 'Fulfill' },
  },
  localizationTree: {},
  lookupLocalization: (node: Record<string, () => string>, key: string) => node[key],
}));
vi.mock('@src/infrastructure/prun-ui/prun-css', () => ({ C: new Proxy({}, { get: () => ({}) }) }));
vi.mock('@src/infrastructure/prun-api/data/contracts', () => ({
  contractsStore: {
    all: {
      get value() {
        return mocks.contracts;
      },
    },
    fetched: true,
  },
}));
vi.mock('@src/core/balance/contract-conditions', () => ({
  selfCurrentConditions: {
    get value() {
      return mocks.current;
    },
  },
  selfNonCurrentConditions: {
    get value() {
      return mocks.later;
    },
  },
  partnerCurrentConditions: {
    get value() {
      return mocks.partner;
    },
  },
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  addressesStore: {},
  isSameAddress: () => false,
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { getById: () => ({ amount: 10000 }) },
}));
vi.mock('@src/infrastructure/prun-api/data/ships', () => ({ shipsStore: { all: { value: [] } } }));
vi.mock('@src/infrastructure/prun-api/data/storage', () => ({
  storagesStore: { getByAddressableId: () => [] },
}));
vi.mock('@src/infrastructure/prun-ui/utils/fulfill-condition', () => ({
  fulfillCondition: mocks.fulfill,
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: vi.fn() }));
vi.mock('@src/utils/dayjs', async () => ({ timestampEachSecond: (await import('vue')).ref(0) }));
vi.mock('@src/utils/format', () => ({
  fixed02: (value: number) => String(value),
  createConfiguredAbsoluteFormatter: () => (timestamp: number) => String(timestamp),
}));
vi.mock('@src/components/ShipmentIcon.vue', () => ({ default: { render: () => null } }));
vi.mock('@src/components/MaterialIcon.vue', () => ({ default: { render: () => null } }));
vi.mock('../CONTC/AddressLink.vue', () => ({
  default: { props: ['address'], template: '<span>{{ address.name }}</span>' },
}));

function condition(type: PrunApi.ContractConditionType, party: PrunApi.ContractParty = 'CUSTOMER') {
  return {
    id: `condition-${type}-${party}`,
    type,
    party,
    index: 1,
    status: 'PENDING',
    dependencies: [],
    amount: { amount: 1234, currency: 'AIC' },
    quantity: { amount: 1200, material: { ticker: 'RAT' } },
    pickedUp: { amount: 200 },
    address: { name: 'Planet {X}' },
    repayment: { amount: 20, currency: 'AIC' },
    interest: { amount: 3 },
    destination: { name: 'Destination' },
  } as unknown as PrunApi.ContractCondition;
}
function contract(conditions: PrunApi.ContractCondition[]) {
  return {
    id: 'original-id',
    localId: 'ABC123',
    name: 'My {Contract}',
    party: 'CUSTOMER',
    status: 'CLOSED',
    date: { timestamp: 1 },
    partner: { name: 'Partner NPC', code: 'NPC' },
    conditions,
  } as PrunApi.Contract;
}
beforeEach(() => {
  mocks.locale = 'ja';
  mocks.contracts = [];
  mocks.current = [];
  mocks.later = [];
  mocks.partner = [];
  mocks.fulfill.mockClear();
});

describe('contract screen localization', () => {
  it.each([
    ['PAYMENT', 'Payment'],
    ['PICKUP', 'Pickup'],
    ['DELIVERY', 'Delivery'],
    ['COMEX_PURCHASE_PICKUP', 'Material Pickup'],
    ['PROVISION', 'Provision'],
    ['EXPLORATION', 'Exploration'],
    ['REPUTATION', 'Reputation'],
    ['FULFILL_COUNTRY_CONTRACT', 'Complete Contract'],
    ['BUILDING_CONSTRUCTION', 'Construct Building'],
    ['LOAN_INSTALLMENT', 'Loan Installment'],
  ] as const)('keeps the upstream English %s detail in both languages', async (type, english) => {
    const value = condition(type);
    const parent = contract([value]);
    for (const locale of ['ja', 'en']) {
      mocks.locale = locale;
      const html = await renderToString(
        createSSRApp(ConditionItem, { condition: value, contract: parent }),
      );
      expect(html).toContain(`>${english}</span>`);
      if (type === 'PAYMENT') {
        expect(html).toContain(locale === 'ja' ? 'を履行' : 'Fulfill Payment');
      }
    }
    expect(value.type).toBe(type);
    expect(mocks.fulfill).not.toHaveBeenCalled();
  });

  it('keeps loan installment counts and English detail while CONTC retains Japanese', async () => {
    const pending = condition('LOAN_INSTALLMENT');
    const filled = condition('LOAN_INSTALLMENT');
    filled.id += '-filled';
    filled.status = 'FULFILLED';
    const parent = contract([pending, filled]);
    mocks.contracts = [parent];
    expect(await renderToString(createSSRApp(CONTS))).toContain('1/2 Loan Installment');
    mocks.current = [
      { contract: parent, condition: pending, deadline: Infinity, dependencies: [] },
    ];
    expect(await renderToString(createSSRApp(CONTC))).toContain('23 AICを支払う（自動）');
  });

  it('resolves both screen titles at display time and retains English titles', () => {
    expect(mocks.titles.CONTS()).toBe('進行中の契約');
    expect(mocks.titles.CONTC()).toBe('未履行の契約条件');
    mocks.locale = 'en';
    expect(mocks.titles.CONTS()).toBe('ACTIVE CONTRACTS');
    expect(mocks.titles.CONTC()).toBe('PENDING CONTRACT CONDITIONS');
  });

  it('distinguishes violated self/partner conditions and later conditions without changing the records', async () => {
    const self = condition('PAYMENT');
    self.status = 'VIOLATED';
    const partner = condition('DELIVERY', 'PROVIDER');
    partner.status = 'VIOLATED';
    const later = condition('PICKUP');
    const parent = contract([self, partner, later]);
    mocks.current = [{ contract: parent, condition: self, deadline: Infinity, dependencies: [] }];
    mocks.partner = [
      { contract: parent, condition: partner, deadline: Infinity, dependencies: [] },
    ];
    mocks.later = [{ contract: parent, condition: later, deadline: Infinity, dependencies: [] }];
    const original = JSON.stringify(parent);
    const html = await renderToString(createSSRApp(CONTC));
    expect(html).toContain('違反した条件（自社）');
    expect(html).toContain('違反した条件（取引相手）');
    expect(html).toContain('期限が先の条件');
    expect(JSON.stringify(parent)).toBe(original);
    expect(mocks.fulfill).not.toHaveBeenCalled();
  });

  it('renders Japanese/English headers and empty messages in both screens', async () => {
    expect(await renderToString(createSSRApp(CONTS))).toContain('進行中の契約はありません');
    const japanese = await renderToString(createSSRApp(CONTC));
    expect(japanese).toContain('期限が近い条件（1週間以内）');
    expect(japanese).toContain('未履行の条件はありません');
    mocks.locale = 'en';
    expect(await renderToString(createSSRApp(CONTS))).toContain('No active contracts');
    expect(await renderToString(createSSRApp(CONTC))).toContain('Non-Current Conditions');
  });

  it('preserves self/partner responsibility, fulfillment eligibility, state icons, identifiers and input data', async () => {
    const self = condition('PAYMENT');
    const partner = condition('PICKUP', 'PROVIDER');
    const value = contract([self, partner]);
    mocks.contracts = [value];
    const original = JSON.stringify(value);
    expect(isFulfillable(value, self)).toBe(true);
    expect(isFulfillable(value, partner)).toBe(false);
    const japanese = await renderToString(createSSRApp(CONTS));
    expect(japanese).toContain('相手側');
    expect(japanese).toContain('自分側');
    expect(japanese).toContain('Payment');
    expect(japanese).toContain('Pickup');
    expect(japanese.indexOf('Pickup')).toBeLessThan(japanese.indexOf('Payment'));
    expect(japanese).toContain('My {Contract}');
    expect(japanese).toContain('Partner NPC');
    mocks.current = [{ contract: value, condition: self, deadline: Infinity, dependencies: [] }];
    expect(await renderToString(createSSRApp(CONTC))).toContain('1234 AICを支払う');
    mocks.locale = 'en';
    expect(await renderToString(createSSRApp(CONTC))).toContain('Pay 1234 AIC');
    expect(JSON.stringify(value)).toBe(original);
    expect(mocks.fulfill).not.toHaveBeenCalled();
  });

  it.each([
    ['COMEX_PURCHASE_PICKUP', '1000 RATを受取', 'Pick up 1000 RAT'],
    ['DELIVERY', '1200 RATを納品', 'Deliver 1200 RAT'],
    ['PROVISION', '1200 RATを提供', 'Provision 1200 RAT'],
    ['PAYMENT', '1234 AICを支払う', 'Pay 1234 AIC'],
    ['LOAN_INSTALLMENT', '23 AICを支払う（自動）', 'Pay 23 AIC (auto)'],
  ] as const)(
    'keeps the quantities, currencies and identifiers of %s',
    async (type, japanese, english) => {
      const value = condition(type);
      const original = JSON.stringify(value);
      expect(await renderToString(createSSRApp(ConditionText, { condition: value }))).toContain(
        japanese,
      );
      mocks.locale = 'en';
      expect(await renderToString(createSSRApp(ConditionText, { condition: value }))).toContain(
        english,
      );
      expect(JSON.stringify(value)).toBe(original);
    },
  );

  it.each([
    'PENDING',
    'IN_PROGRESS',
    'PARTLY_FULFILLED',
    'FULFILLMENT_ATTEMPTED',
    'VIOLATED',
    'FULFILLED',
  ] as const)('keeps %s state and its original icon class across languages', async status => {
    const value = condition('PAYMENT');
    value.status = status;
    const parent = contract([value]);
    expect(isFulfillable(parent, value)).toBe(
      ['PENDING', 'PARTLY_FULFILLED', 'FULFILLMENT_ATTEMPTED'].includes(status),
    );
    const japanese = await renderToString(
      createSSRApp(ConditionItem, { condition: value, contract: parent }),
    );
    mocks.locale = 'en';
    const english = await renderToString(
      createSSRApp(ConditionItem, { condition: value, contract: parent }),
    );
    const classes = (html: string) => [...html.matchAll(/class="([^"]*)"/g)].map(x => x[1]);
    expect(classes(japanese)).toEqual(classes(english));
    expect(value.status).toBe(status);
    expect(mocks.fulfill).not.toHaveBeenCalled();
  });
});
