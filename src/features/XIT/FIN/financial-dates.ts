import {
  createConfiguredAbsoluteFormatter,
  getAppliedTimeZone,
  ddmm,
  hhmm,
  ddmmyyyy,
} from '@src/utils/format';
import { t } from '@src/infrastructure/i18n';

// These callbacks format labels only. Chart positions and accounting boundaries stay unchanged.
export function createFinancialDateFormatters() {
  const legacy = getAppliedTimeZone() === 'DEFAULT';
  const date = createConfiguredAbsoluteFormatter({ month: '2-digit', day: '2-digit' });
  const full = createConfiguredAbsoluteFormatter({
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  function valid(timestamp: unknown): timestamp is number {
    return (
      typeof timestamp === 'number' && Number.isFinite(timestamp) && Math.abs(timestamp) <= 8.64e15
    );
  }
  function periodNote() {
    return t(
      'financial.timeZonePeriodNote',
      'Display time zone only; accounting periods and comparison data are unchanged.',
    );
  }
  return {
    axisLabel: (timestamp: number) =>
      valid(timestamp) ? (legacy ? ddmm(timestamp) : date(timestamp)) : '--',
    tooltipTitle: (timestamp: unknown) =>
      valid(timestamp)
        ? legacy
          ? `${hhmm(timestamp)} ${ddmmyyyy(timestamp)}`
          : full(timestamp)
        : undefined,
    tooltipNote: () => (legacy ? undefined : periodNote()),
    snapshotTooltip: (timestamp: unknown) =>
      valid(timestamp)
        ? `${t('financial.recordedAt', 'Recorded at')}: ${full(timestamp)}\n${periodNote()}`
        : undefined,
  };
}
