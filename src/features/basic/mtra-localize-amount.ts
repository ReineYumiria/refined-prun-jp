import { getExtensionLocale, t } from '@src/infrastructure/i18n';

function init() {
  if (getExtensionLocale() !== 'ja') {
    return;
  }
  const quantity = t('inventory.transferQuantity', 'Amount');
  // Both leaves belong to material transfer, not monetary amounts in other forms.
  applyLocalizationPatch(L.MaterialTransfer.label.amountSlider, () => quantity);
  applyLocalizationPatch(L.MaterialTransfer.label.amount, () => quantity);
}

features.add(import.meta.url, init, 'MTRA: Corrects the Japanese material quantity labels.');
