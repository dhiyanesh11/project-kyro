export const fmt = (n: number) => n.toLocaleString('en-US');
export const pct = (part: number, total: number) => `${((part / total) * 100).toFixed(part / total < 0.1 ? 1 : 0)}%`;
export { formatPod } from '@ark/shared';

export function timeAgo(ms: number): string {
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}
