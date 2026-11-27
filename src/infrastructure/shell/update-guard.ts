export const updateRetryKey = 'refined-prun-jp:update-retries:v1';
const maxAttempts = 3;

export function validExtensionVersion(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(0|[1-9]\d*)(\.(0|[1-9]\d*)){0,3}$/.test(value)) {
    return false;
  }
  const parts = value.split('.').map(Number);
  return parts.every(x => x <= 65535) && parts.some(x => x > 0);
}

export function checkUpdate(
  current: string,
  manifest: unknown,
  getStorage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
): 'same' | 'reload' | 'blocked' | 'invalid' {
  const info = manifest as { version?: unknown; name?: unknown; manifest_version?: unknown } | null;
  if (
    !info ||
    typeof info !== 'object' ||
    info.manifest_version !== 3 ||
    typeof info.name !== 'string' ||
    !info.name.trim()
  ) {
    return 'invalid';
  }
  const next = info.version;
  if (!validExtensionVersion(current) || !validExtensionVersion(next)) {
    return 'invalid';
  }
  try {
    const storage = getStorage();
    if (current === next) {
      storage.removeItem(updateRetryKey);
      return 'same';
    }
    const raw = storage.getItem(updateRetryKey);
    const pairs: unknown = raw === null ? [] : JSON.parse(raw);
    if (
      !Array.isArray(pairs) ||
      pairs.length >= maxAttempts ||
      !pairs.every(x => Array.isArray(x) && x.length === 2 && x.every(validExtensionVersion)) ||
      pairs.some(x => x[0] === current && x[1] === next)
    ) {
      return 'blocked';
    }
    const record = JSON.stringify([...pairs, [current, next]]);
    storage.setItem(updateRetryKey, record);
    // Do not reload if storage silently rejects the write.
    return storage.getItem(updateRetryKey) === record ? 'reload' : 'blocked';
  } catch {
    return current === next ? 'same' : 'blocked';
  }
}

interface UpdateMonitorOptions {
  current: string;
  fetchManifest: () => Promise<unknown>;
  getStorage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  notify: (blocked: boolean, next: string) => void;
  reload: () => void;
}

export function startUpdateMonitor(options: UpdateMonitorOptions) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  function stop() {
    stopped = true;
    clearTimeout(timer);
  }
  async function poll() {
    let manifest: unknown;
    try {
      manifest = await options.fetchManifest();
    } catch (error) {
      console.warn('Refined PrUn JP: Update manifest request failed; monitoring stopped.', error);
      stop();
      return;
    }
    if (stopped) {
      return;
    }
    const decision = checkUpdate(options.current, manifest, options.getStorage);
    if (decision === 'same') {
      timer = setTimeout(() => void poll(), 1000);
      return;
    }
    if (decision === 'invalid') {
      console.warn(
        'Refined PrUn JP: Invalid update manifest or runtime version; monitoring stopped.',
      );
      stop();
      return;
    }
    const next = (manifest as { version: string }).version;
    // Notification failure must not cancel protection or prevent game startup.
    try {
      options.notify(decision === 'blocked', next);
    } catch (error) {
      console.warn('Refined PrUn JP: Could not display update notice.', error);
    }
    if (decision === 'reload') {
      timer = setTimeout(() => {
        if (!stopped) {
          stopped = true;
          options.reload();
        }
      }, 3000);
    } else {
      stop();
    }
  }
  timer = setTimeout(() => void poll(), 1000);
  return stop;
}
