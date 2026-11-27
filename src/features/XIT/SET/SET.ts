import { settingsText as s } from '@src/infrastructure/i18n/settings-text';
import PMMG from '@src/features/XIT/SET/PMMG.vue';
import SET from '@src/features/XIT/SET/SET.vue';

xit.add({
  command: ['SET', 'SETTINGS'],
  name: s('REFINED PRUN SETTINGS'),
  description: s('Refined PrUn settings.'),
  optionalParameters: 'Settings Tab Identifier, Feature Identifier (FEAT)',
  component: parameters => {
    switch (parameters[0]?.toUpperCase()) {
      case 'PMMG':
        return PMMG;
      default:
        return SET;
    }
  },
});
