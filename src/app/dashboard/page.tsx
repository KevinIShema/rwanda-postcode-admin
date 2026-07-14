'use client';

import { useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { getDashboardCounts, type DashboardCounts } from '@/services/dashboardService';

const cards: Array<{ key: keyof DashboardCounts; title: string; href: string; text: string }> = [
  { key: 'adminAreas', title: 'Admin areas', href: '/admin-areas', text: 'Rwanda hierarchy records' },
  { key: 'addresses', title: 'Addresses', href: '/addresses', text: 'National address records' },
  { key: 'postcodes', title: 'Postcodes', href: '/postcodes', text: 'Public postcode units' },
  { key: 'roads', title: 'Roads', href: '/roads', text: 'Road code and source records' },
  { key: 'verifiedRoadCodes', title: 'Verified road codes', href: '/roads', text: 'Road codes marked verified official' },
  { key: 'publicPlaces', title: 'Public places', href: '/public-places', text: 'Schools, health facilities, offices, markets, and landmarks' },
  { key: 'activePublicPlaces', title: 'Active public places', href: '/public-places', text: 'Public place records ready for lookup workflows' },
  { key: 'specialPostcodeRequests', title: 'Special postcode requests', href: '/special-postcode-requests', text: 'Institutional postcode requests awaiting decisions' },
  { key: 'ruralClusters', title: 'Rural clusters', href: '/rural-clusters', text: 'Village and settlement cluster records' },
  { key: 'ruralClustersMissingPostcodes', title: 'Rural clusters missing postcodes', href: '/rural-clusters', text: 'Clusters that still need postcode links' },
  { key: 'existingPostcodeAudits', title: 'Existing postcode audit', href: '/existing-postcode-audits', text: 'External postcode evidence records' },
  { key: 'conflictingPostcodeAudits', title: 'Conflicting postcode records', href: '/existing-postcode-audits', text: 'Audit records needing resolution' },
  { key: 'generatedCandidates', title: 'Generated candidates', href: '/postcode-generation/candidates', text: 'Pilot candidates awaiting review' },
  { key: 'conflictingCandidates', title: 'Conflicting candidates', href: '/postcode-generation/candidates', text: 'Pilot candidates blocked by conflicts' },
  { key: 'approvedCandidates', title: 'Approved candidates', href: '/postcode-generation/candidates', text: 'Candidates ready for adoption' },
  { key: 'adoptedCandidates', title: 'Adopted candidates', href: '/postcode-generation/candidates', text: 'Candidates adopted as official postcodes' },
  { key: 'addressesWithFailedChecks', title: 'Addresses with failed checks', href: '/address-quality', text: 'Addresses blocked by quality findings' },
  { key: 'addressesNeedingReview', title: 'Addresses needing review', href: '/address-review-tasks', text: 'Address records waiting for reviewer action' },
  { key: 'openReviewTasks', title: 'Open review tasks', href: '/address-review-tasks', text: 'Assigned or pending address reviews' },
  { key: 'criticalQualityIssues', title: 'Critical quality issues', href: '/address-quality', text: 'High severity quality findings' },
  { key: 'officialDataSources', title: 'Official data sources', href: '/official-data/sources', text: 'Registered official and government-hosted sources' },
  { key: 'latestImportRuns', title: 'Latest import runs', href: '/official-data/import-runs', text: 'Recent official import activity' },
  { key: 'openOfficialDataConflicts', title: 'Open official conflicts', href: '/official-data/conflicts', text: 'Official import issues needing review' },
  { key: 'activePilotAreas', title: 'Active pilot areas', href: '/pilot-areas', text: 'Public pilot areas currently active' },
  { key: 'pilotsNotReady', title: 'Pilots not ready', href: '/pilot-areas', text: 'Pilot areas still blocked or in preparation' },
  { key: 'publicPilotActive', title: 'Public pilot active', href: '/pilot-areas', text: 'Pilots visible to public-safe lookup' },
  { key: 'corrections', title: 'Corrections', href: '/corrections', text: 'Public correction requests' },
  { key: 'approvals', title: 'Approvals', href: '/approvals', text: 'Review and approval records' },
  { key: 'users', title: 'Users', href: '/users', text: 'Admin portal users' },
];

export default function DashboardPage() {
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    getDashboardCounts()
      .then((result) => {
        if (isMounted) {
          setCounts(result);
        }
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard counts.');
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Live summary of Rwanda postcode and national addressing records.</p>
        </div>
      </div>

      {isLoading ? <LoadingState label="Loading dashboard counts..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!isLoading && !error && !counts ? <EmptyState title="No dashboard data" /> : null}
      {counts ? (
        <div className="grid">
          {cards.map((card) => (
            <a className="card" key={card.key} href={card.href}>
              <h2>{card.title}</h2>
              <span className="metric">{counts[card.key]}</span>
              <p className="muted">{card.text}</p>
            </a>
          ))}
        </div>
      ) : null}
    </main>
  );
}
