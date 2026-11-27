import { alertsStore } from '@src/infrastructure/prun-api/data/alerts';
import { createConfiguredAbsoluteFormatter, getAppliedTimeZone } from '@src/utils/format';
import { connectNotificationTimes } from './notification-time';

const connected = new WeakSet<HTMLElement>();
let reported = false;
function report() {
  if (reported) {
    return;
  }
  reported = true;
  console.warn(
    'Refined PrUn: NOTS time zone supplement stopped an incompatible connection. Official notifications are unchanged.',
  );
}
function init() {
  if (getAppliedTimeZone() === 'DEFAULT') {
    return;
  }
  const rowClass = C.AlertListItem?.container;
  const timeClass = C.AlertListItem?.time;
  if (!rowClass || !timeClass) {
    return;
  }
  const format = createConfiguredAbsoluteFormatter({
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  tiles.observe('NOTS', tile => {
    if (connected.has(tile.anchor)) {
      return;
    }
    connected.add(tile.anchor);
    try {
      connectNotificationTimes(tile.anchor, {
        rowClass,
        timeClass,
        getAlert: id => alertsStore.getById(id),
        format,
        onError: report,
      });
    } catch {
      report();
    }
  });
}
features.add(
  import.meta.url,
  init,
  'NOTS: Shows supplementary notification timestamps in the selected time zone. Reload after changing settings.',
);
