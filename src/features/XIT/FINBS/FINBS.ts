import { financialText as f } from '@src/features/XIT/FIN/financial-text';
import FINBS from '@src/features/XIT/FINBS/FINBS.vue';

xit.add({
  command: ['FINBS'],
  name: () => f('Balance Statement'),
  description: 'Balance statement showing your assets and liabilities.',
  contextItems: () => [
    { cmd: 'XIT FIN' },
    { cmd: 'XIT FINPR' },
    { cmd: 'XIT FINCH' },
    { cmd: 'XIT SET FIN' },
  ],
  component: () => FINBS,
});
