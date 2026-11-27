import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyInitialUserData, initialUserData, userData } from '@src/store/user-data';
import {
  exportUserData,
  importUserData,
  downloadBackup,
  fileType,
} from '@src/infrastructure/storage/user-data-serializer';

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  file: undefined as unknown,
  migrate: vi.fn((data: unknown) => data),
}));
vi.mock('@src/utils/json-file', () => ({
  downloadJson: mocks.download,
  uploadJson: (callback: (data: unknown) => void) => callback(mocks.file),
}));
vi.mock('@src/store/user-data-migrations', () => ({ migrateUserData: mocks.migrate }));
vi.mock('@src/infrastructure/storage/user-data-backup', () => ({
  backupUserData: vi.fn(),
  getUserDataBackups: () => [],
}));
vi.mock('@src/infrastructure/prun-api/data/user-data', () => ({ userDataStore: {} }));
vi.mock('@src/infrastructure/shell/config', () => ({ default: {} }));

beforeEach(() => {
  applyInitialUserData();
  mocks.download.mockClear();
  mocks.migrate.mockClear();
  mocks.file = undefined;
});
describe('settings file boundaries', () => {
  it('exports original keys, identifiers and values through a mocked download', () => {
    userData.settings.sidebar = [['自分の名前', 'XIT ACT_Test']];
    userData.settings.disabled = ['cxpo-auto-price'];
    const original = JSON.stringify(userData);
    exportUserData();
    const [json, filename] = mocks.download.mock.calls[0];
    expect(json.type).toBe('rp-user-data');
    expect(JSON.stringify(json.data)).toBe(original);
    expect(filename).toMatch(/^rp-user-data-\d+\.json$/);
    expect(fileType).toBe('rp-user-data');
  });

  it('accepts a legacy backup wrapper and preserves its saved settings before migration', () => {
    const data = structuredClone(initialUserData);
    data.settings.sidebar = [['Custom', 'XIT REP AA-123']];
    data.settings.disabled = ['bbl-hide-book-value'];
    data.settings.defaultChartType = 'ALIGNED';
    mocks.file = { type: 'rp-user-data', data };
    const success = vi.fn();
    importUserData(success);
    expect(mocks.migrate).toHaveBeenCalledWith(data);
    expect(userData.settings.sidebar).toEqual(data.settings.sidebar);
    expect(userData.settings.disabled).toEqual(['bbl-hide-book-value']);
    expect(userData.settings.defaultChartType).toBe('ALIGNED');
    expect(success).toHaveBeenCalledOnce();
  });

  it('rejects another file type without changing any settings', () => {
    const original = JSON.stringify(userData);
    mocks.file = { type: 'other-file', data: {} };
    const success = vi.fn();
    importUserData(success);
    expect(mocks.migrate).not.toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();
    expect(JSON.stringify(userData)).toBe(original);
  });

  it('keeps the backup wrapper and timestamp filename unchanged', () => {
    const data = structuredClone(initialUserData);
    downloadBackup(data, 123456);
    expect(mocks.download).toHaveBeenCalledWith(
      { type: 'rp-user-data', data },
      'rp-user-data-123456.json',
    );
  });
});
