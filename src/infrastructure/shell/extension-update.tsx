import { startUpdateMonitor } from './update-guard';
import { showUpdateNotice } from './update-notice';

if (import.meta.env.PROD) {
  startUpdateMonitor({
    current: config.version,
    fetchManifest: async () => {
      const response = await fetch(config.url.manifest, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Update manifest request failed: ${response.status}`);
      }
      return response.json();
    },
    getStorage: () => sessionStorage,
    notify: (blocked, next) => showUpdateNotice(blocked, config.version, next),
    reload: () => window.location.reload(),
  });
}
