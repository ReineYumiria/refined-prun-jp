import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  actionLogText,
  actionOptions,
  actionStatusText,
  actionText,
  pasteText,
} from './action-text';
import { parseMaterials, parsePaste } from './material-groups/paste/paste-parse';
import { Logger, type LogContent, type LogTag } from './runner/logger';
import { configurableValue } from './shared-types';

const mocks = vi.hoisted(() => ({ locale: 'ja', official: 'Planet' }));
vi.mock('@src/infrastructure/i18n', async () => {
  const { createTranslator } = await import('@src/infrastructure/i18n/create-translator');
  return { t: createTranslator(() => mocks.locale), getExtensionLocale: () => mocks.locale };
});
vi.mock('@src/infrastructure/prun-ui/i18n', () => ({
  L: { ProductionLines: { table: { header: { planet: () => mocks.official } } } },
}));

beforeEach(() => {
  mocks.locale = 'ja';
  mocks.official = 'Planet';
});

describe('ACT display localization', () => {
  it('prefers an official Japanese label and falls back when it is still English', () => {
    expect(actionText('Planet')).toBe('惑星');
    mocks.official = '公式の惑星名';
    expect(actionText('Planet')).toBe('公式の惑星名');
    mocks.locale = 'en';
    expect(actionText('Planet')).toBe('Planet');
  });

  it.each(['en', 'de', 'fr'])('preserves exact English for %s', locale => {
    mocks.locale = locale;
    expect(actionText('CREATE NEW')).toBe('CREATE NEW');
    expect(actionText('Action Package execution completed')).toBe(
      'Action Package execution completed',
    );
  });

  it('falls back without interpreting unknown text or inherited object properties', () => {
    for (const text of ['New upstream label {name}', 'constructor', 'toString', '__proto__']) {
      expect(actionText(text)).toBe(text);
    }
    expect(actionText(undefined)).toBeUndefined();
  });

  it('translates fixed option labels without translating saved sentinel or enum values', () => {
    const options = [configurableValue, 'RAT Cargo', { label: 'Name', value: 'group:Name' }];
    const saved = JSON.stringify(options);
    expect(actionOptions(options)).toEqual([
      { label: '実行時に設定', value: configurableValue },
      'RAT Cargo',
      { label: 'Name', value: 'group:Name' },
    ]);
    expect(actionOptions(['Buy', 'Sell'], true)).toEqual([
      { label: '購入', value: 'Buy' },
      { label: '販売', value: 'Sell' },
    ]);
    expect(
      actionOptions(['All', 'Workforce', 'Production'], true).map(x =>
        typeof x === 'string' ? x : x.value,
      ),
    ).toEqual(['All', 'Workforce', 'Production']);
    expect(JSON.stringify(options)).toBe(saved);
  });

  it('localizes a whitelisted log message only with its expected tag', () => {
    expect(actionLogText('SUCCESS', 'Action Package execution completed')).toBe(
      'アクションパッケージの実行が完了しました',
    );
    expect(actionLogText(null, 'Action Package execution completed')).toBe(
      'Action Package execution completed',
    );
    expect(actionLogText('ACTION', 'Action Package execution completed')).toBe(
      'Action Package execution completed',
    );
    expect(actionLogText('ERROR', '[My {Action}] server error')).toBe('[My {Action}] server error');
    expect(actionLogText('INFO', '{"Name":"Buy"}')).toBe('{"Name":"Buy"}');
  });

  it('keeps the logger data and structured highlighted parts unchanged', () => {
    const messages: { tag: LogTag; message: LogContent }[] = [];
    const logger = new Logger((tag, message) => messages.push({ tag, message }));
    const parts = [{ text: 'Name {raw}', yellow: true }];
    logger.info(parts);
    logger.success('Action Package execution completed');
    const original = JSON.stringify(messages);
    actionLogText(messages[1].tag, messages[1].message as string);
    expect(messages[0].message).toBe(parts);
    expect(JSON.stringify(messages)).toBe(original);
  });

  it('translates fixed statuses while retaining command and user-dependent descriptions', () => {
    expect(actionStatusText('Waiting for action feedback...')).toBe('操作結果を待っています…');
    expect(actionStatusText('Name')).toBe('Name');
    expect(actionStatusText('Open MTRA')).toBe('Open MTRA');
    expect(actionStatusText('Loading draft ABC123...')).toBe('Loading draft ABC123...');
    mocks.locale = 'en';
    expect(actionStatusText('Waiting for action feedback...')).toBe(
      'Waiting for action feedback...',
    );
  });

  it.each([
    ['RAT,0', '有限の正数'],
    ['RAT,1.5', '整数'],
    ['RAT,1,1.2345', '小数部'],
    ['RAT,1,1234', '有効数字'],
    ['RAT', '形式が必要'],
    ['{ticker},1', '不明なticker「{ticker}」'],
    ['RAT,1\nRAT;2', '区切りを統一'],
    ['RAT,1,10\nRAT,2,20', '価格が一致しません'],
  ])('translates parser diagnostics without changing parsed results: %s', (input, japanese) => {
    const resolve = (ticker: string) => (ticker === 'RAT' ? ticker : undefined);
    const result = parsePaste(input, resolve);
    const original = JSON.stringify(result);
    const message = result.fatal ?? result.errors[0].reason;
    expect(pasteText(message)).toContain(japanese);
    mocks.locale = 'en';
    expect(pasteText(message)).toBe(message);
    expect(JSON.stringify(result)).toBe(original);
    expect(parseMaterials(input, resolve)).toBeUndefined();
  });

  it('keeps valid pasted tickers, prices and quantities identical across languages', () => {
    const input = 'RAT,1200,530\nRAT,50,530';
    const resolve = (ticker: string) => (ticker === 'RAT' ? ticker : undefined);
    const japanese = parseMaterials(input, resolve);
    mocks.locale = 'en';
    expect(parseMaterials(input, resolve)).toEqual(japanese);
    expect(japanese).toEqual({ RAT: { quantity: 1250, price: 530 } });
    expect(pasteText('Unrecognized CSV parser error')).toBe('Unrecognized CSV parser error');
  });
});
