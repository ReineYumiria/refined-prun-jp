export type TimeZoneSetting = 'DEFAULT' | 'UTC' | 'Asia/Tokyo' | 'LOCAL';

export function normalizeTimeZoneSetting(value: unknown): TimeZoneSetting {
  return value === 'UTC' || value === 'Asia/Tokyo' || value === 'LOCAL' ? value : 'DEFAULT';
}

export function resolveDisplayTimeZone(
  value: unknown,
  getLocalZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone,
): string | undefined {
  switch (normalizeTimeZoneSetting(value)) {
    case 'UTC':
      return 'UTC';
    case 'Asia/Tokyo':
      return 'Asia/Tokyo';
    case 'LOCAL':
      return getLocalZone();
    case 'DEFAULT':
      return undefined;
  }
}

// Accepts IANA zones for future callers; saved settings are normalized separately.
export function createAbsoluteTimestampFormatter(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
  fallback = '--',
) {
  const formatter = new Intl.DateTimeFormat(locale, options);
  return (timestamp: number | Date | undefined | null): string => {
    const value = timestamp instanceof Date ? timestamp.getTime() : timestamp;
    if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 8.64e15) {
      return fallback;
    }
    return formatter.format(value);
  };
}
