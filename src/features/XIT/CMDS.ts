import { settingsText as s } from '@src/infrastructure/i18n/settings-text';
import CMDS from '@src/features/XIT/CMDS.vue';

xit.add({
  command: 'CMDS',
  name: s('XIT COMMANDS'),
  description: s('List of available XIT commands.'),
  component: () => CMDS,
});
