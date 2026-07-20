import { StatusBadge } from './StatusBadge';

const trustLabels: Record<string, string> = {
  VERIFIED_OFFICIAL: 'VERIFIED_OFFICIAL',
  GOVERNMENT_HOSTED: 'GOVERNMENT_HOSTED',
  USED_BUT_UNVERIFIED: 'USED_BUT_UNVERIFIED',
  DEVELOPMENT_ONLY: 'DEVELOPMENT_ONLY',
  CONFLICTING: 'CONFLICTING',
  RETIRED: 'RETIRED',
};

export function TrustBadge({ status }: { status?: string | null }) {
  return <StatusBadge status={trustLabels[status ?? ''] ?? status ?? 'UNKNOWN'} />;
}
