import { createConfiguredAbsoluteFormatter } from './format';
import { diffDays } from './time-diff';
import { watchEffectWhileNodeAlive } from './watch';

// Only opted-in absolute ETA labels use this; durations and legacy formatEta stay unchanged.
export function createEtaFormatter() {
  const clock = createConfiguredAbsoluteFormatter({ hour: '2-digit', minute: '2-digit' });
  const full = createConfiguredAbsoluteFormatter({
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  return (from: number, to: number | undefined | null) => {
    if (!validTimestamp(from) || !validTimestamp(to)) {
      return undefined;
    }
    const time = clock(to);
    const days = diffDays(from, to);
    return { time, eta: time + (days > 0 ? ` +${days}d` : ''), tooltip: full(to) };
  };
}

function validTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 8.64e15;
}

// Only set attributes on our own appended node, never replace an official tooltip.
export function bindEtaTooltip(
  owner: Node,
  element: HTMLElement,
  getText: () => string | undefined,
) {
  return watchEffectWhileNodeAlive(owner, () => {
    const text = getText();
    if (text) {
      element.setAttribute('data-tooltip', text);
      element.setAttribute('data-tooltip-position', 'top');
    } else {
      element.removeAttribute('data-tooltip');
      element.removeAttribute('data-tooltip-position');
    }
  });
}
