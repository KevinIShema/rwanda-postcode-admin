import { getAddresses } from './addressService';
import { getAddressQualitySummary } from './addressQualityService';
import { getAddressReviewTasks } from './addressReviewTaskService';
import { getAdminAreas } from './adminAreaService';
import { getApprovals } from './approvalService';
import { getCorrections } from './correctionService';
import { getExistingPostcodeAudits } from './existingPostcodeAuditService';
import { getOfficialDataConflicts, getOfficialDataImportRuns, getOfficialDataSources } from './officialDataService';
import { getPilotAreas } from './pilotAreaService';
import { getPostcodes } from './postcodeService';
import { getPostcodeCandidates } from './postcodeGenerationService';
import { getPublicPlaces } from './publicPlaceService';
import { getRoads } from './roadService';
import { getRuralClusters } from './ruralClusterService';
import { getSpecialPostcodeRequests } from './specialPostcodeRequestService';
import { getUsers } from './userService';

export type DashboardCounts = {
  adminAreas: number;
  addresses: number;
  postcodes: number;
  corrections: number;
  approvals: number;
  users: number;
  roads: number;
  verifiedRoadCodes: number;
  existingPostcodeAudits: number;
  conflictingPostcodeAudits: number;
  generatedCandidates: number;
  conflictingCandidates: number;
  approvedCandidates: number;
  adoptedCandidates: number;
  addressesWithFailedChecks: number;
  addressesNeedingReview: number;
  openReviewTasks: number;
  criticalQualityIssues: number;
  officialDataSources: number;
  latestImportRuns: number;
  openOfficialDataConflicts: number;
  activePilotAreas: number;
  pilotsNotReady: number;
  publicPilotActive: number;
  publicPlaces: number;
  activePublicPlaces: number;
  specialPostcodeRequests: number;
  ruralClusters: number;
  ruralClustersMissingPostcodes: number;
};

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const [
    adminAreas,
    addresses,
    postcodes,
    corrections,
    approvals,
    users,
    roads,
    existingPostcodeAudits,
    candidates,
    qualitySummary,
    reviewTasks,
    officialSources,
    importRuns,
    officialConflicts,
    pilotAreas,
    publicPlaces,
    specialRequests,
    ruralClusters,
  ] = await Promise.all([
    getAdminAreas(),
    getAddresses(),
    getPostcodes(),
    getCorrections(),
    getApprovals(),
    getUsers(),
    getRoads(),
    getExistingPostcodeAudits(),
    getPostcodeCandidates(),
    getAddressQualitySummary(),
    getAddressReviewTasks(),
    getOfficialDataSources(),
    getOfficialDataImportRuns(),
    getOfficialDataConflicts(),
    getPilotAreas(),
    getPublicPlaces(),
    getSpecialPostcodeRequests(),
    getRuralClusters(),
  ]);

  const openStatuses = new Set(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'CORRECTION_REQUESTED']);

  return {
    adminAreas: adminAreas.length,
    addresses: addresses.length,
    postcodes: postcodes.length,
    corrections: corrections.length,
    approvals: approvals.length,
    users: users.length,
    roads: roads.length,
    verifiedRoadCodes: roads.filter((road) => road.code && road.officialStatus === 'VERIFIED_OFFICIAL').length,
    existingPostcodeAudits: existingPostcodeAudits.length,
    conflictingPostcodeAudits: existingPostcodeAudits.filter((record) => record.officialStatus === 'CONFLICTING').length,
    generatedCandidates: candidates.filter((candidate) => candidate.status === 'GENERATED').length,
    conflictingCandidates: candidates.filter((candidate) => candidate.status === 'CONFLICTING').length,
    approvedCandidates: candidates.filter((candidate) => candidate.status === 'APPROVED').length,
    adoptedCandidates: candidates.filter((candidate) => candidate.status === 'ADOPTED').length,
    addressesWithFailedChecks: qualitySummary.failedQualityChecks,
    addressesNeedingReview: addresses.filter((address) => address.status === 'UNDER_REVIEW' || address.reviewStatus === 'OPEN' || address.reviewStatus === 'IN_PROGRESS').length,
    openReviewTasks: reviewTasks.filter((task) => openStatuses.has(task.status ?? '')).length || qualitySummary.openReviewTasks,
    criticalQualityIssues: qualitySummary.criticalIssues,
    officialDataSources: officialSources.length,
    latestImportRuns: importRuns.slice(0, 10).length,
    openOfficialDataConflicts: officialConflicts.filter((conflict) => conflict.status === 'OPEN').length,
    activePilotAreas: pilotAreas.filter((pilot) => pilot.status === 'PUBLIC_PILOT_ACTIVE').length,
    pilotsNotReady: pilotAreas.filter((pilot) => ['PLANNED', 'DATA_PREPARATION', 'UNDER_REVIEW', 'PAUSED'].includes(pilot.status ?? '')).length,
    publicPilotActive: pilotAreas.filter((pilot) => pilot.status === 'PUBLIC_PILOT_ACTIVE').length,
    publicPlaces: publicPlaces.length,
    activePublicPlaces: publicPlaces.filter((place) => place.status === 'ACTIVE').length,
    specialPostcodeRequests: specialRequests.length,
    ruralClusters: ruralClusters.length,
    ruralClustersMissingPostcodes: ruralClusters.filter((cluster) => !cluster.postcodeId && !cluster.postcode?.code).length,
  };
}
