import { getExtensionLocale } from '@src/infrastructure/i18n';
import { translateProductionHeader } from '@src/infrastructure/i18n/production-headers';
import { onNodeDisconnectedLazy } from '@src/utils/on-node-disconnected';

export function localizeProductionHeaders(table: Element) {
  if (getExtensionLocale() !== 'ja') {
    return;
  }
  const update = () => {
    for (const header of Array.from(table.querySelectorAll('thead th'))) {
      const walker = header.ownerDocument.createTreeWalker(header, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const original = node.textContent ?? '';
        const translated = translateProductionHeader(original);
        if (translated !== original) {
          node.textContent = translated;
        }
        node = walker.nextNode();
      }
    }
  };
  update();
  const observer = new MutationObserver(update);
  observer.observe(table, { childList: true, characterData: true, subtree: true });
  onNodeDisconnectedLazy(table, () => observer.disconnect());
}

function init() {
  if (getExtensionLocale() !== 'ja') {
    return;
  }
  tiles.observe('PROD', tile => {
    subscribe($$(tile.anchor, C.ProductionLines.table), localizeProductionHeaders);
  });
}

features.add(import.meta.url, init, 'PROD: Localizes three production table headers in Japanese.');
