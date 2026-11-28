async function startup() {
  if (document.documentElement.classList.contains('refined-prun')) {
    // This message will trigger a reload for pre-24.12.18 builds.
    window.postMessage({ type: 'rp-reload-page' }, '*');
    return;
  }
  const boot = window.__refinedPrunEarlyBoot;
  if (!boot || !boot.claim()) {
    return;
  }
  const userDataKey = 'rp-user-data';
  const save = async (e: MessageEvent) => {
    if (
      boot.state !== 'handed-off' ||
      e.source !== window ||
      e.data?.type !== 'rp-save-user-data'
    ) {
      return;
    }
    await chrome.storage.local.set({ [userDataKey]: e.data.userData });
    window.postMessage({ type: 'rp-user-data-saved' }, '*');
  };
  try {
    // Handle settings rejection immediately, even while CSS is pending.
    let finishSettings!: (value: unknown) => void;
    const userData = new Promise<unknown>(resolve => (finishSettings = resolve));
    boot.addCleanup(() => finishSettings(undefined));
    void (async () => {
      try {
        const value = await chrome.storage.local.get(userDataKey);
        if (boot.state === 'preparing') {
          finishSettings(value[userDataKey]);
        }
      } catch {
        boot.fail('settings-read-failed');
      }
    })();
    while (document.head === null || document.body === null) {
      await new Promise(resolve => setTimeout(resolve, 10));
      if (boot.state !== 'preparing') {
        return;
      }
    }
    if (boot.state !== 'preparing') {
      return;
    }
    const container = document.createElement('refined-prun');
    boot.addCleanup(() => container.remove());
    document.documentElement.appendChild(container);
    const now = Date.now();
    const css = document.createElement('link');
    css.href = chrome.runtime.getURL('refined-prun.css') + '?' + now;
    css.rel = 'stylesheet';
    css.id = 'refined-prun-css';
    let finishCss!: (loaded: boolean) => void;
    const cssLoaded = new Promise<boolean>(resolve => (finishCss = resolve));
    boot.addCleanup(() => {
      css.onload = null;
      css.onerror = null;
      css.remove();
      finishCss(false);
    });
    css.onload = () => finishCss(true);
    css.onerror = () => {
      boot.fail('extension-css-failed');
      finishCss(false);
    };
    container.appendChild(css);
    if (!(await cssLoaded) || boot.state !== 'preparing') {
      return;
    }
    css.onload = null;
    css.onerror = null;
    // Firefox does not let the page script read the content script's CSS sheet.
    const rules: { [id: string]: string } = {};
    const sheet = css.sheet!;
    for (let i = 0; i < sheet.cssRules.length; i++) {
      const rule = sheet.cssRules.item(i);
      if (rule) {
        rules[(rule as CSSStyleRule).selectorText] = rule.cssText;
      }
    }
    css.textContent = JSON.stringify(rules);
    const loadedUserData = await userData;
    if (boot.state !== 'preparing') {
      return;
    }
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('refined-prun.js') + '?' + now;
    script.type = 'module';
    script.id = 'refined-prun-js';
    const config: RefinedPrunConfig = {
      userData: loadedUserData,
      version: chrome.runtime.getManifest().version,
      url: {
        manifest: chrome.runtime.getURL('manifest.json'),
        allplanets: chrome.runtime.getURL('json/fallback-fio-responses/allplanets.json'),
      },
    };
    script.textContent = JSON.stringify(config);
    boot.handoff(script, () => {
      window.addEventListener('message', save);
      container.appendChild(script);
    });
  } catch {
    boot.fail('extension-preparation-failed');
  }
}

void startup();
