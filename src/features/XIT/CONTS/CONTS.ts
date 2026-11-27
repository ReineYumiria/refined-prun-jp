import CONTS from '@src/features/XIT/CONTS/CONTS.vue';
import { t } from '@src/infrastructure/i18n';

xit.add({
  command: ['CONTS', 'CONTRACTS'],
  name: () => t('contracts.title', 'ACTIVE CONTRACTS'),
  description: 'Displays active contracts.',
  contextItems: () => [{ cmd: 'XIT CONTC' }, { cmd: 'CONTS' }, { cmd: 'CONTD' }],
  component: () => CONTS,
});
