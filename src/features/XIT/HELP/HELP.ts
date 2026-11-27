import { settingsText as s } from '@src/infrastructure/i18n/settings-text';
import HELP from './HELP.vue';
import AgentHelp from './AgentHelp.vue';

xit.add({
  command: 'HELP',
  name: s('HELP'),
  description: s('Useful information to get started with Refined PrUn.'),
  optionalParameters: 'Command',
  component: params => {
    switch (params[0]?.toUpperCase()) {
      case 'AGT':
      case 'AGENT':
        return AgentHelp;
      default:
        return HELP;
    }
  },
});
