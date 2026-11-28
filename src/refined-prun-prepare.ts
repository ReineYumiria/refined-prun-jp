// Keep this content script independent of the page module and its dependencies.
function prepare() {
  if (
    window.__refinedPrunEarlyBoot ||
    document.documentElement?.classList.contains('refined-prun')
  ) {
    return;
  }
  const owner = Array.from(crypto.getRandomValues(new Uint32Array(4)), x => x.toString(16)).join(
    '-',
  );
  let state: EarlyBoot['state'] = 'preparing';
  let claimed = false;
  let restored = false;
  const owned: {
    node: HTMLScriptElement;
    template: HTMLTemplateElement;
  }[] = [];
  const cleanups: (() => void)[] = [];
  const observer = new MutationObserver(capture);
  // Provisional headroom for local resources and slow CPUs; never bounds module startup.
  const timer = setTimeout(() => fail('pre-injection-timeout'), 30000);

  function diagnostic(reason: string) {
    // Do not include settings, resource URLs or exception objects.
    console.warn(
      'Refined PrUn JP: 拡張機能の準備に失敗したため公式scriptの復元を試みました。拡張機能とページを再読み込みしてください。 / Extension preparation failed; attempted to restore game scripts. Reload the extension and page.',
      reason,
    );
  }
  function restore() {
    if (restored) {
      return;
    }
    restored = true;
    observer.disconnect();
    try {
      // Page-world execution avoids the isolated world's script CSP.
      const recovery = document.createElement('script');
      recovery.id = 'refined-prun-recovery';
      recovery.type = 'module';
      recovery.dataset.owner = owner;
      recovery.src = chrome.runtime.getURL('refined-prun-recovery.js');
      recovery.onerror = () => diagnostic('recovery-resource-failed');
      (document.head ?? document.documentElement).appendChild(recovery);
    } catch {
      diagnostic('script-restore-failed');
    }
    owned.length = 0;
  }
  function fail(reason: string) {
    if (state !== 'preparing') {
      return;
    }
    state = 'failed';
    clearTimeout(timer);
    observer.disconnect();
    for (const cleanup of cleanups.splice(0)) {
      try {
        cleanup();
      } catch {
        /* Cleanup must not prevent script restoration. */
      }
    }
    restore();
    diagnostic(reason);
  }
  function capture() {
    if (state !== 'preparing') {
      return;
    }
    for (const script of Array.from(document.head?.getElementsByTagName('script') ?? [])) {
      if (!script.hasAttribute('src') || !script.src) {
        continue;
      }
      let url: URL;
      try {
        url = new URL(script.src);
      } catch {
        continue;
      }
      if (url.hostname !== 'apex.prosperousuniverse.com') {
        continue;
      }
      const type = script.type.trim().toLowerCase();
      if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) {
        continue;
      }
      const template = document.createElement('template');
      template.dataset.rpBootOwner = owner;
      template.dataset.async = String(script.async);
      const snapshot = document.createElement('script');
      for (const attribute of Array.from(script.attributes)) {
        snapshot.setAttribute(attribute.name, attribute.value);
      }
      snapshot.nonce = script.nonce ?? '';
      template.content.appendChild(snapshot);
      script.dataset.rpBootOwner = owner;
      owned.push({ node: script, template });
      script.type = 'application/x-refined-prun-paused';
      script.removeAttribute('src');
      script.after(template);
    }
  }
  window.__refinedPrunEarlyBoot = {
    get state() {
      return state;
    },
    claim() {
      if (claimed || state !== 'preparing') {
        return false;
      }
      claimed = true;
      return true;
    },
    addCleanup(cleanup) {
      if (state === 'failed') {
        cleanup();
      } else if (state === 'preparing') {
        cleanups.push(cleanup);
      }
    },
    fail,
    handoff(script, inject) {
      if (state !== 'preparing') {
        return false;
      }
      capture();
      // Commit before invoking DOM APIs: a throwing callback may already have inserted.
      state = 'handed-off';
      clearTimeout(timer);
      observer.disconnect();
      cleanups.length = 0;
      script.addEventListener(
        'refined-prun-resume-app',
        () => {
          if (state === 'handed-off') {
            restore();
          }
        },
        { once: true },
      );
      try {
        inject();
      } catch {
        console.warn('Refined PrUn JP: Page module handoff failed; reload the extension and page.');
      }
      return true;
    },
  };
  observer.observe(document, { childList: true, subtree: true });
  capture();
}

prepare();
