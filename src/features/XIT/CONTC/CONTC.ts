import CONTC from '@src/features/XIT/CONTC/CONTC.vue';
import { t } from '@src/infrastructure/i18n';

xit.add({
  command: ['CONTC'],
  name: () => t('contracts.conditionsTitle', 'PENDING CONTRACT CONDITIONS'),
  description: 'Displays pending contract conditions.',
  contextItems: () => [{ cmd: 'XIT CONTS' }, { cmd: 'CONTS' }, { cmd: 'CONTD' }],
  component: () => CONTC,
});
