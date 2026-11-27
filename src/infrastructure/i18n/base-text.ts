import { getExtensionLocale, t } from './index';
import { L } from '@src/infrastructure/prun-ui/i18n';

export function baseBuildingsText(english = 'Buildings') {
  return officialBaseText('repair.buildings', english, () => L.BuildingRepairAssistant.buildings());
}

export function baseWarehouseText(english = 'WAREHOUSE') {
  return officialBaseText('bases.warehouse', english, () => L.StoreName.warehouse());
}

function officialBaseText(key: string, english: string, official: () => string | undefined) {
  if (getExtensionLocale() !== 'ja') {
    return english;
  }
  const value = official();
  return value && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(value)
    ? value
    : t(key, english);
}

// Translate only known alarm formats at the display boundary, leaving their source data intact.
export function baseAlarmText(reason: string | undefined) {
  if (reason === undefined || getExtensionLocale() !== 'ja') {
    return reason;
  }
  let match = /^Storage full \((weight|volume)\)$/.exec(reason);
  if (match) {
    return translatedAlarm('bases.storageFull', reason, { binding: bindingText(match[1]) });
  }
  match = /^Fills in (\d+d|∞), before next resupply \((\d+d|∞)\)$/.exec(reason);
  if (match) {
    return translatedAlarm('bases.storageFills', reason, {
      days: match[1].replace(/d$/, '日'),
      resupply: match[2].replace(/d$/, '日'),
    });
  }
  match = /^Pickup ready: (.+) fills a (.+) ship \((weight|volume)\)$/.exec(reason);
  if (match) {
    return translatedAlarm('bases.pickupReady', reason, {
      current: match[1],
      size: match[2],
      binding: bindingText(match[3]),
    });
  }
  match =
    /^Pickup ready within 24h: (.+) now, (.+) in 24h - fills a (.+) ship \((weight|volume)\)$/.exec(
      reason,
    );
  if (match) {
    return translatedAlarm('bases.pickupSoon', reason, {
      current: match[1],
      projected: match[2],
      size: match[3],
      binding: bindingText(match[4]),
    });
  }
  return reason;
}

function translatedAlarm(key: string, reason: string, values: Record<string, string>) {
  // Keep the complete English reason if its template has no translation.
  return t(key, reason) === reason ? reason : t(key, reason, values);
}

function bindingText(binding: string) {
  return binding === 'weight' ? t('repair.weight', 'weight') : t('repair.volume', 'volume');
}
