import PLS from '@src/features/XIT/PLS/PLS.vue';
import { t } from '@src/infrastructure/i18n';

xit.add({
  command: ['PLS', 'PLANETS'],
  name: t('planets.title', 'PLANET SETTINGS'),
  description: t('planets.description', 'Per-planet settings for bases you own.'),
  component: () => PLS,
  bufferSize: [700, 400],
});
