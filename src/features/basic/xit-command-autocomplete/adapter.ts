import type { CandidateEntry } from './candidates';

type Method = (this: unknown, ...args: unknown[]) => unknown;

export interface CandidateConnection {
  stop: () => void;
  isStopped: () => boolean;
  retainsRenderer: () => boolean;
}

const connections = new WeakMap<object, CandidateConnection>();

function ownMethod(target: object, key: string) {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    return descriptor?.writable && descriptor.configurable && typeof descriptor.value === 'function'
      ? descriptor
      : undefined;
  } catch {
    return;
  }
}

export function connectCandidates(
  target: object,
  create: (input: string) => CandidateEntry[],
): CandidateConnection | undefined {
  const existing = connections.get(target);
  if (existing) {
    return existing;
  }
  const get = ownMethod(target, '_getSuggestions');
  const render = ownMethod(target, '_renderSuggestion');
  if (!get || !render) {
    return;
  }
  const originalGet = get.value as Method;
  const originalRender = render.value as Method;
  const labels = new WeakMap<object, string>();
  let stopped = false;
  let generated = false;

  function restore(key: string, wrapper: Method, descriptor: PropertyDescriptor) {
    // Never replace a reference installed later by another extension.
    try {
      if (Object.getOwnPropertyDescriptor(target, key)?.value === wrapper) {
        Object.defineProperty(target, key, descriptor);
      }
    } catch {
      // A later freeze can prevent restoration; a stopped wrapper still delegates.
    }
  }

  function stop() {
    stopped = true;
    restore('_getSuggestions', getSuggestions, get!);
    // React can retain candidates and render callbacks after this call. Keep this
    // harmless text renderer until page reload if any synthetic candidate was issued.
    if (!generated) {
      restore('_renderSuggestion', renderSuggestion, render!);
    }
  }

  function getSuggestions(this: unknown, ...args: unknown[]) {
    const official = Reflect.apply(originalGet, this, args);
    if (stopped || typeof args[0] !== 'string') {
      return official;
    }
    if (!Array.isArray(official)) {
      stop();
      return official;
    }
    try {
      if (
        Object.getOwnPropertyDescriptor(target, '_getSuggestions')?.value !== getSuggestions ||
        Object.getOwnPropertyDescriptor(target, '_renderSuggestion')?.value !== renderSuggestion
      ) {
        stop();
        return official;
      }
      const entries = create(args[0]);
      const commands = new Set(
        official.map(x => (typeof x?.cmd === 'string' ? x.cmd.trim().toUpperCase() : undefined)),
      );
      const added: object[] = [];
      for (const entry of entries) {
        const cmd = entry.candidate.cmd.trim().toUpperCase();
        if (commands.has(cmd)) {
          continue;
        }
        commands.add(cmd);
        labels.set(entry.candidate, entry.text);
        added.push(entry.candidate);
      }
      if (added.length === 0) {
        return official;
      }
      generated = true;
      return [...official, ...added];
    } catch {
      stop();
      return official;
    }
  }

  function renderSuggestion(this: unknown, ...args: unknown[]) {
    const candidate = args[0];
    if (candidate !== null && typeof candidate === 'object') {
      const label = labels.get(candidate);
      if (label !== undefined) {
        return label;
      }
    }
    return Reflect.apply(originalRender, this, args);
  }

  try {
    // Install rendering first so a partial failure can never expose an unsupported candidate.
    Object.defineProperty(target, '_renderSuggestion', { ...render, value: renderSuggestion });
    Object.defineProperty(target, '_getSuggestions', { ...get, value: getSuggestions });
  } catch {
    stop();
    return;
  }
  const connection = {
    stop,
    isStopped: () => stopped,
    retainsRenderer: () =>
      generated &&
      Object.getOwnPropertyDescriptor(target, '_renderSuggestion')?.value === renderSuggestion,
  };
  connections.set(target, connection);
  return connection;
}
