import { ElementTag } from '@src/infrastructure/prun-ui/tagger';
import { shipsStore } from '@src/infrastructure/prun-api/data/ships';
import { flightsStore } from '@src/infrastructure/prun-api/data/flights';
import { bindEtaTooltip, createEtaFormatter } from '@src/utils/eta-format';
import { timestampEachMinute } from '@src/utils/dayjs';
import { refPrunId } from '@src/infrastructure/prun-ui/attributes';
import { createReactiveSpan } from '@src/utils/reactive-element';
import { keepLast } from '@src/utils/keep-last';

function onTileReady(tile: PrunTile) {
  subscribe($$(tile.anchor, ElementTag.FLT_ETA_CELL), onEtaCellReady);
}

function onEtaCellReady(cell: HTMLElement) {
  const row = cell.closest('tr')!;
  const id = refPrunId(row);
  const arrival = computed(() => {
    const ship = shipsStore.getById(id.value);
    const flight = flightsStore.getById(ship?.flightId);
    return flight?.arrival.timestamp;
  });
  const format = createEtaFormatter();
  const display = computed(() => format(timestampEachMinute.value, arrival.value));
  const eta = computed(() => (display.value ? ` (${display.value.eta})` : undefined));
  const span = createReactiveSpan(cell, eta);
  bindEtaTooltip(cell, span, () => display.value?.tooltip);
  keepLast(cell, () => cell, span);
}

function init() {
  tiles.observe(['FLT', 'FLTS', 'FLTP'], onTileReady);
}

features.add(import.meta.url, init, 'FLT: Adds an arrival date to the "ETA" column.');
