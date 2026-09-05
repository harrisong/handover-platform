/**
 * Retention policy configuration.
 *
 * Auto-delete handover reports for a patient once more than RETENTION_N
 * have been committed. The most recent N handovers are kept; older ones
 * are purged. Applies across all facility types / templates.
 */

const DEFAULT_RETENTION_N = 3;

export function getRetentionN(): number {
  const raw = process.env.RETENTION_N;
  if (!raw) return DEFAULT_RETENTION_N;
  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || parsed < 1) return DEFAULT_RETENTION_N;
  return parsed;
}

export function isRetentionEnabled(): boolean {
  return getRetentionN() >= 1;
}