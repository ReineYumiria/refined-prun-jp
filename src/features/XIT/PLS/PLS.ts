import PLS from '@src/features/XIT/PLS/PLS.vue';
import { t } from '@src/infrastructure/i18n';

xit.add({
  command: ['PLS', 'PLANETS'],
  name: t('planets.title', 'PLANET SETTINGS'),
  description: 'Per-planet settings for bases you own.',
  descriptionKey: 'planets.description',
  component: () => PLS,
  bufferSize: [700, 400],
});
