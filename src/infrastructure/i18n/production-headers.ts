import { getExtensionLocale, t } from './index';
import { L } from '@src/infrastructure/prun-ui/i18n';

const headers = {
  planet: { english: 'Planet', official: () => L.ProductionLines.table.header.planet() },
  efficiency: {
    english: 'Efficiency',
    official: () => L.ProductionLines.table.header.efficiency(),
  },
  slots: { english: 'Slots', official: () => L.ProductionLines.table.header.slots() },
};

export function productionHeaderText(key: keyof typeof headers) {
  const { english, official } = headers[key];
  if (getExtensionLocale() !== 'ja') {
    return english;
  }
  const value = official();
  return value?.trim() && value.trim() !== english ? value : t(`production.${key}`, english);
}

export function translateProductionHeader(text: string) {
  if (getExtensionLocale() !== 'ja') {
    return text;
  }
  for (const key of Object.keys(headers) as (keyof typeof headers)[]) {
    if (text.trim() === headers[key].english) {
      return text.replace(headers[key].english, productionHeaderText(key));
    }
  }
  return text;
}
