import xit from '@src/features/XIT/xit-registry';
import { settingsText } from '@src/infrastructure/i18n/settings-text';
import { commandDescription } from '@src/features/XIT/command-description';
import { onNodeDisconnected } from '@src/utils/on-node-disconnected';
import { connectCandidates } from './adapter';
import { createXitCandidates } from './candidates';
import { findCandidateTarget } from './detect';

function onInputReady(element: HTMLElement) {
  if (element.tagName !== 'INPUT') {
    return;
  }
  const input = element as HTMLInputElement;
  const attempt = () => {
    const target = findCandidateTarget(input);
    if (!target) {
      return;
    }
    const connection = connectCandidates(target, query =>
      createXitCandidates(xit.registry, query, settingsText, commandDescription),
    );
    if (!connection) {
      return;
    }
    input.removeEventListener('focus', attempt, true);
    input.removeEventListener('input', attempt, true);
    onNodeDisconnected(input, connection.stop);
  };
  // Retry on a user event if React has not finished attaching the new input yet.
  input.addEventListener('focus', attempt, true);
  input.addEventListener('input', attempt, true);
  onNodeDisconnected(input, () => {
    input.removeEventListener('focus', attempt, true);
    input.removeEventListener('input', attempt, true);
  });
  attempt();
}

function init() {
  subscribe($$(document, C.PanelSelector.input), onInputReady);
}

features.add(
  import.meta.url,
  init,
  'Adds XIT command autocomplete with bilingual description search. Reload after toggling. Uses private React internals.',
);
