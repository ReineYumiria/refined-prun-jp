import { financialText as f } from '@src/features/XIT/FIN/financial-text';
import FINPR from '@src/features/XIT/FIN/FINPR.vue';

xit.add({
  command: ['FINPR'],
  name: () => f('Profitability Report'),
  description: 'Base profitability report.',
  contextItems: () => [
    { cmd: 'XIT FIN' },
    { cmd: 'XIT FINBS' },
    { cmd: 'XIT FINCH' },
    { cmd: 'XIT SET FIN' },
  ],
  component: () => FINPR,
});
