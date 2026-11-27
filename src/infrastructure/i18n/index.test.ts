import { describe, expect, it, vi } from 'vitest';
import { t } from './index';

const mocks = vi.hoisted(() => ({
  game: { preferredLocale: undefined as string | undefined },
  cookie: undefined as string | undefined,
}));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({ userDataStore: mocks.game }));
vi.mock('js-cookie', () => ({
  default: { get: (key: string) => (key === 'pu-locale' ? mocks.cookie : undefined) },
}));

describe('game locale integration', () => {
  it('uses the game preference, then the game cookie, then English without writing either', () => {
    mocks.game.preferredLocale = 'ja_JP';
    mocks.cookie = 'en';
    expect(t('burn.need', 'Need')).toBe('補充必要量');
    expect(mocks.game.preferredLocale).toBe('ja_JP');
    expect(mocks.cookie).toBe('en');
    mocks.game.preferredLocale = 'en';
    mocks.cookie = 'ja';
    expect(t('burn.need', 'Need')).toBe('Need');
    mocks.game.preferredLocale = undefined;
    expect(t('burn.need', 'Need')).toBe('補充必要量');
    mocks.cookie = undefined;
    expect(t('burn.need', 'Need')).toBe('Need');
  });
});
