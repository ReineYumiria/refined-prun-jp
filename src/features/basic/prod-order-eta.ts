import { refPrunId } from '@src/infrastructure/prun-ui/attributes';
import { sitesStore } from '@src/infrastructure/prun-api/data/sites';
import { productionStore } from '@src/infrastructure/prun-api/data/production';
import { bindEtaTooltip, createEtaFormatter } from '@src/utils/eta-format';
import { timestampEachMinute } from '@src/utils/dayjs';
import { createReactiveDiv } from '@src/utils/reactive-element';
import { keepLast } from '@src/utils/keep-last';
import { calcCompletionDate } from '@src/core/production-line';

function onTileReady(tile: PrunTile) {
  if (!tile.parameter) {
    return;
  }

  const site = sitesStore.find(tile.parameter);
  if (!site) {
    return;
  }
  subscribe($$(tile.anchor, C.OrderSlot.container), x => onOrderSlotReady(x, site.siteId));
}

function onOrderSlotReady(slot: HTMLElement, siteId: string) {
  const orderId = refPrunId(slot);
  const completion = computed(() => {
    const site = sitesStore.getById(siteId);
    const lines = productionStore.getBySiteId(site?.siteId) ?? [];
    for (const line of lines) {
      for (const order of line.orders) {
        if (order.id === orderId.value) {
          return calcCompletionDate(line, order);
        }
      }
    }
    return undefined;
  });
  const format = createEtaFormatter();
  const display = computed(() => format(timestampEachMinute.value, completion.value));
  const eta = computed(() => (display.value ? `(${display.value.eta})` : undefined));
  const div = createReactiveDiv(slot, eta);
  bindEtaTooltip(slot, div, () => display.value?.tooltip);
  keepLast(slot, () => _$(slot, C.OrderSlot.info), div);
}

function init() {
  tiles.observe('PROD', onTileReady);
}

features.add(import.meta.url, init, 'PROD: Adds a finish ETA label to orders.');
