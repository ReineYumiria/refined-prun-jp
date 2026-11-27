import { getExtensionLocale, t } from '@src/infrastructure/i18n';
import { L, localizationTree, lookupLocalization } from '@src/infrastructure/prun-ui/i18n';

export function productionText(key: string, english: string, official?: () => string | undefined) {
  if (getExtensionLocale() !== 'ja') {
    return english;
  }
  return official?.() ?? t(key, english);
}

export function productionEnumText(
  group: 'EfficiencyFactor' | 'ExpertiseCategory',
  value: string,
  english: string,
) {
  const key = group === 'EfficiencyFactor' ? 'factor' : 'category';
  return productionText(`production.${key}.${value}`, english, () => {
    if (typeof localizationTree?.[group]?.[value] !== 'function') {
      return undefined;
    }
    return group === 'EfficiencyFactor'
      ? lookupLocalization(L.EfficiencyFactor, value)()
      : lookupLocalization(L.ExpertiseCategory, value)();
  });
}
