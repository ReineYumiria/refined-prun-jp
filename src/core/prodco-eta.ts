// Matches the existing order-slot estimate; this does not simulate halted production.
export function calcNewOrderCompletionDate(
  line: PrunApi.ProductionLine | undefined,
  template: PrunApi.ProductionTemplate | undefined,
  orderSize: number,
  now = Date.now(),
): number | undefined {
  const templateDuration = (template?.duration?.millis ?? NaN) * orderSize;
  if (
    !line ||
    !Number.isInteger(line.capacity) ||
    line.capacity <= 0 ||
    !Array.isArray(line.orders) ||
    !Number.isFinite(now) ||
    !Number.isFinite(orderSize) ||
    orderSize <= 0 ||
    !Number.isFinite(template?.duration?.millis) ||
    !Number.isFinite(templateDuration) ||
    templateDuration < 0
  ) {
    return undefined;
  }
  if (line.orders.length < line.capacity) {
    return validTimestamp(now + templateDuration);
  }
  const queue: number[] = [];
  for (const lineOrder of line.orders) {
    if (lineOrder === undefined || lineOrder === null) {
      return undefined;
    }
    if (lineOrder.completion) {
      const timestamp = validTimestamp(lineOrder.completion.timestamp);
      if (timestamp === undefined) {
        return undefined;
      }
      queue.push(timestamp);
    } else {
      const duration = lineOrder.duration?.millis;
      if (duration === undefined || !Number.isFinite(duration) || duration < 0) {
        return undefined;
      }
      if (queue.length < line.capacity) {
        queue.push(now + duration);
      } else {
        queue.sort();
        queue.push(queue.shift()! + duration);
      }
    }
  }
  queue.sort();
  return validTimestamp(queue.shift()! + templateDuration);
}

function validTimestamp(value: number) {
  return Number.isFinite(value) && Math.abs(value) <= 8.64e15 ? value : undefined;
}
