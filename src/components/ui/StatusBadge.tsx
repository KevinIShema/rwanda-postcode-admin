export function StatusBadge({ status }: { status?: string | null }) {
  const value = status ?? 'UNKNOWN';
  return <span className={`status status-${value.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{value}</span>;
}
