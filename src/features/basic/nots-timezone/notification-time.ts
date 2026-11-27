import { ref, watchEffect } from 'vue';
import { onNodeDisconnected } from '@src/utils/on-node-disconnected';

interface TimeSource {
  id: string;
  time?: { timestamp?: number } | null;
}
interface Options {
  rowClass: string;
  timeClass: string;
  getAlert: (id: string) => TimeSource | undefined;
  format: (timestamp: number) => string;
  onError: () => void;
}
interface RowState {
  node: HTMLSpanElement;
  id: string | null;
  attached: boolean;
  repairs: number;
  disabled: boolean;
}

// Only owns supplementary nodes; never changes official text, attributes, or events.
export function connectNotificationTimes(root: HTMLElement, options: Options) {
  const states = new Map<HTMLElement, RowState>();
  const revision = ref(0);
  let disposed = false;
  let stopEffect = () => {};
  let reported = false;
  const observer = new MutationObserver(() => revision.value++);
  function report() {
    if (!reported) {
      reported = true;
      options.onError();
    }
  }
  function remove(state: RowState) {
    state.node.remove();
    state.attached = false;
  }
  function stop() {
    if (disposed) {
      return;
    }
    disposed = true;
    observer.disconnect();
    stopEffect();
    for (const state of states.values()) {
      remove(state);
    }
    states.clear();
  }
  function render(row: HTMLElement) {
    let state = states.get(row);
    if (!state) {
      const node = document.createElement('span');
      node.setAttribute('data-rp-nots-timezone', '');
      node.style.display = 'block';
      node.style.fontSize = '10px';
      node.style.whiteSpace = 'normal';
      node.style.pointerEvents = 'none';
      state = { node, id: null, attached: false, repairs: 0, disabled: false };
      states.set(row, state);
    }
    if (state.disabled) {
      return;
    }
    try {
      const id = row.getAttribute('data-prun-id');
      if (state.id !== id) {
        remove(state);
        state.id = id;
      }
      const alert = id ? options.getAlert(id) : undefined;
      const timestamp = alert?.time?.timestamp;
      const times = Array.from(row.getElementsByClassName(options.timeClass));
      const time = times[0];
      if (
        !id ||
        alert?.id !== id ||
        typeof timestamp !== 'number' ||
        !Number.isFinite(timestamp) ||
        Math.abs(timestamp) > 8.64e15 ||
        times.length !== 1 ||
        !(time instanceof HTMLElement) ||
        !time.parentElement ||
        !row.contains(time)
      ) {
        remove(state);
        return;
      }
      // Reject nested notification rows rather than borrowing their time element.
      for (
        let parent: HTMLElement | null = time.parentElement;
        parent && parent !== row;
        parent = parent.parentElement
      ) {
        if (parent.classList.contains(options.rowClass)) {
          remove(state);
          return;
        }
      }
      const text = options.format(timestamp);
      if (!text || text === '--') {
        remove(state);
        return;
      }
      if (
        state.attached &&
        (state.node.parentElement !== time.parentElement || time.nextSibling !== state.node)
      ) {
        state.repairs++;
        if (state.repairs > 2) {
          remove(state);
          state.disabled = true;
          report();
          return;
        }
      }
      if (state.node.textContent !== text) {
        state.node.textContent = text;
      }
      if (time.nextSibling !== state.node) {
        time.after(state.node);
      }
      state.attached = true;
    } catch {
      remove(state);
      state.disabled = true;
      report();
    }
  }
  if (!root.isConnected || !options.rowClass || !options.timeClass) {
    return stop;
  }
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-prun-id', 'class'],
  });
  stopEffect = watchEffect(() => {
    void revision.value;
    if (disposed) {
      return;
    }
    try {
      const rows = new Set(
        Array.from(root.getElementsByClassName(options.rowClass)) as HTMLElement[],
      );
      for (const [row, state] of states) {
        if (!rows.has(row)) {
          remove(state);
          states.delete(row);
        }
      }
      for (const row of rows) {
        render(row);
      }
    } catch {
      report();
      stop();
    }
  });
  if (disposed) {
    stopEffect();
  } else {
    onNodeDisconnected(root, stop);
  }
  return stop;
}
