interface EarlyBoot {
  readonly state: 'preparing' | 'handed-off' | 'failed';
  claim(): boolean;
  addCleanup(cleanup: () => void): void;
  fail(reason: string): void;
  handoff(script: HTMLScriptElement, inject: () => void): boolean;
}

interface Window {
  // Private to this extension's isolated world, not the page's global object.
  __refinedPrunEarlyBoot?: EarlyBoot;
}
