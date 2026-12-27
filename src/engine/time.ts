export const HOUR_MS = 60 * 60 * 1000;
export const BASE_OFFLINE_CAP_MS = 12 * HOUR_MS;
export const MAX_RAW_OFFLINE_MS = 24 * HOUR_MS;

export type OfflineTimeResult = {
  rawElapsedMs: number;
  effectiveElapsedMs: number;
  wasClockReversed: boolean;
  wasCapped: boolean;
};

/**
 * Computes safe offline elapsed duration using UTC epoch milliseconds.
 * Guards against clock rewind (returns 0) and strictly clamps to 24 hours max.
 */
export function computeElapsedOfflineMs(
  lastSavedAt: number,
  now: number = Date.now(),
  capMs: number = MAX_RAW_OFFLINE_MS,
): OfflineTimeResult {
  if (!Number.isFinite(lastSavedAt) || !Number.isFinite(now)) {
    return {
      rawElapsedMs: 0,
      effectiveElapsedMs: 0,
      wasClockReversed: true,
      wasCapped: false,
    };
  }

  const diff = now - lastSavedAt;
  const wasClockReversed = diff < 0;
  // Required hard clamp: [0, 24h]
  const rawElapsedMs = Math.max(0, Math.min(diff, MAX_RAW_OFFLINE_MS));
  const safeCap = Math.max(0, Math.min(capMs, MAX_RAW_OFFLINE_MS));
  const effectiveElapsedMs = Math.min(rawElapsedMs, safeCap);
  const wasCapped = diff > safeCap;

  return {
    rawElapsedMs,
    effectiveElapsedMs,
    wasClockReversed,
    wasCapped,
  };
}

export function formatDurationJa(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) {
    return `${hours}時間${minutes}分`;
  }
  if (minutes > 0) {
    return `${minutes}分${seconds}秒`;
  }
  return `${seconds}秒`;
}
