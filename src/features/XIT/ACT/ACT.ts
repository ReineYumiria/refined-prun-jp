import { actionText } from './action-text';
import './actions/cont-ship/cont-ship';
import './actions/cont-trade/cont-trade';
import './actions/cx-buy/cx-buy';
import './actions/mtra/mtra';
import './actions/refuel/refuel';

import './material-groups/manual/manual';
import './material-groups/paste/paste';
import './material-groups/repair/repair';
import './material-groups/resupply/resupply';

import ACT from '@src/features/XIT/ACT/ACT.vue';

xit.add({
  command: ['ACT', 'ACTION'],
  name: parameters => {
    if (parameters.length === 0) {
      return actionText('ACTION PACKAGES');
    }
    if (parameters[0].toUpperCase() == 'GEN' || parameters[0].toUpperCase() == 'EDIT') {
      return actionText('EDIT ACTION PACKAGE');
    }
    return actionText('EXECUTE ACTION PACKAGE');
  },
  description: 'Allows to automate certain tasks.',
  descriptionKey: 'act.allowsToAutomateCertainTasks',
  optionalParameters: 'GEN and/or Action Name',
  contextItems: parameters => (parameters.length > 0 ? [{ cmd: 'XIT ACT' }] : []),
  component: () => ACT,
});
