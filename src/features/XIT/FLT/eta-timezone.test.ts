import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { createSSRApp, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { applyInitialUserData, userData } from '@src/store/user-data';
import { initializeDateTimeFormatting, hhmm, formatEta } from '@src/utils/format';
import { userDataStore } from '@src/infrastructure/prun-api/data/user-data';
import TimeCell from './TimeCell.vue';
import Agent from '../AGT/Agent.vue';
const mocks = vi.hoisted(() => ({ arrival: Date.parse('2026-12-31T19:00Z') }));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({
  userDataStore: reactive({ preferredLocale: 'en_GB' }),
}));
vi.mock('@src/infrastructure/prun-api/data/balances', () => ({
  balancesStore: { ownCurrency: { value: 'ICA' } },
}));
vi.mock('@src/utils/dayjs', () => ({
  timestampEachMinute: { value: Date.parse('2026-12-31T18:00Z') },
}));
vi.mock('@src/core/store-id', () => ({ getInvStore: () => undefined }));
vi.mock('@src/infrastructure/prun-api/data/ships', () => ({
  shipsStore: { getById: () => ({ flightId: 'f' }) },
}));
vi.mock('@src/infrastructure/prun-api/data/flights', () => ({
  flightsStore: { getById: () => ({ arrival: { timestamp: mocks.arrival }, destination: {} }) },
}));
vi.mock('@src/infrastructure/prun-ui/buffers', () => ({ showBuffer: vi.fn() }));
vi.mock('@src/infrastructure/prun-api/data/agent-channel', () => ({
  channelIdentifier: 'agent',
  agentChannelStore: { fetched: { value: true }, inaccessible: { value: false } },
}));
vi.mock('@src/infrastructure/prun-ui/agent-channel-messaging', () => ({
  fetchAgentChannel: vi.fn(),
  openAgentChannelWithDraft: vi.fn(),
}));
vi.mock('@src/features/XIT/ACT/agent-sync', () => ({
  agentReadyPackages: {
    value: [
      {
        messageId: 'message',
        pkg: { global: { name: 'Package' } },
        destination: { naturalId: 'P', name: 'Planet' },
        ready: false,
      },
    ],
  },
  getPackageShip: () => ({ flightId: 'f' }),
  isShipAtDestination: () => false,
}));
vi.mock('@src/infrastructure/prun-api/data/addresses', () => ({
  getEntityNaturalIdFromAddress: () => 'P',
}));
vi.mock('@src/components/PrunLink.vue', () => ({ default: { template: '<a><slot /></a>' } }));
vi.mock('@src/components/PrunButton.vue', () => ({
  default: { template: '<button><slot /></button>' },
}));
vi.mock('@src/components/ActionBar.vue', () => ({ default: { template: '<div><slot /></div>' } }));
const from = Date.parse('2026-12-31T18:00Z');
const to = Date.parse('2026-12-31T19:00Z');
beforeEach(() => {
  applyInitialUserData();
  userData.settings.time = '24H';
  userDataStore.preferredLocale = 'en_GB';
  mocks.arrival = to;
  vi.stubGlobal('navigator', { language: 'en-GB' });
});
afterEach(() => vi.unstubAllGlobals());
const render = (component: Component) =>
  renderToString(createSSRApp({ render: () => h(component, { shipId: 's' }) }));
describe.each([
  ['XIT FLT', TimeCell],
  ['AGT', Agent],
] as const)('%s ETA wiring', (_name, component) => {
  it('keeps DEFAULT clock and relative text', async () => {
    initializeDateTimeFormatting();
    const html = await render(component);
    expect(html).toContain(component === TimeCell ? hhmm(to) : formatEta(from, to));
    if (component === TimeCell) {
      expect(html).toContain('1h');
    }
  });
  it.each(['UTC', 'Asia/Tokyo', 'LOCAL'] as const)(
    'renders %s with a full timestamp tooltip',
    async zone => {
      userData.settings.timeZone = zone;
      initializeDateTimeFormatting();
      const html = await render(component);
      const expected = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        ...(zone === 'LOCAL' ? {} : { timeZone: zone }),
      }).format(to);
      expect(html).toContain(expected);
      if (component === TimeCell) {
        expect(html).toContain('1h');
      }
      expect(html).toContain('data-tooltip=');
      if (zone === 'Asia/Tokyo') {
        expect(html).toContain('01/01/2027');
      }
      expect(mocks.arrival).toBe(to);
    },
  );
  it.each([NaN, Infinity])('retains a safe fallback for invalid timestamp %s', async value => {
    mocks.arrival = value;
    initializeDateTimeFormatting();
    const html = await render(component);
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('data-tooltip="--"');
    if (component === Agent) {
      expect(html).toContain('--');
    }
  });
  it.each(['ja_JP', 'en_US'])('inherits %s and the hour format', async locale => {
    userDataStore.preferredLocale = locale;
    userData.settings.time = '12H';
    userData.settings.timeZone = 'UTC';
    initializeDateTimeFormatting();
    const html = await render(component);
    expect(html).toContain(
      new Intl.DateTimeFormat(locale.replace('_', '-'), {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC',
      }).format(to),
    );
  });
});
