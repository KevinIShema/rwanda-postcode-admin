import { getAddresses } from './addressService';
import { getAddressQualityChecks } from './addressQualityService';
import { getAddressReviewTasks } from './addressReviewTaskService';
import { getAdminAreaBoundaries, getAdminAreas } from './adminAreaService';
import { getOfficialDataConflicts } from './officialDataService';
import { getPilotAreas } from './pilotAreaService';
import { getPostcodes } from './postcodeService';
import { getPostcodeCandidates } from './postcodeGenerationService';
import { getPublicPlaces } from './publicPlaceService';
import { getRoads } from './roadService';
import { getRuralClusters } from './ruralClusterService';
import { getSpecialPostcodeRequests } from './specialPostcodeRequestService';
import type { Address, AddressQualityCheck, AddressReviewTask, AdminArea, AdminAreaBoundaryCollection, OfficialDataConflict, PilotArea, Postcode, PostcodeCandidate, PublicPlace, Road, RuralCluster, SpecialPostcodeRequest } from '@/types';

export type MapLayers = {
  adminAreas: AdminArea[];
  adminAreaBoundaries: AdminAreaBoundaryCollection;
  roads: Road[];
  postcodes: Postcode[];
  addresses: Address[];
  postcodeCandidates: PostcodeCandidate[];
  addressQualityChecks: AddressQualityCheck[];
  addressReviewTasks: AddressReviewTask[];
  officialDataConflicts: OfficialDataConflict[];
  pilotAreas: PilotArea[];
  publicPlaces: PublicPlace[];
  ruralClusters: RuralCluster[];
  specialPostcodeRequests: SpecialPostcodeRequest[];
};

export async function getMapLayers(): Promise<MapLayers> {
  const [
    adminAreas,
    adminAreaBoundaries,
    roads,
    postcodes,
    addresses,
    postcodeCandidates,
    addressQualityChecks,
    addressReviewTasks,
    officialDataConflicts,
    pilotAreas,
    publicPlaces,
    ruralClusters,
    specialPostcodeRequests,
  ] = await Promise.all([
    getAdminAreas(),
    getAdminAreaBoundaries(),
    getRoads(),
    getPostcodes(),
    getAddresses(),
    getPostcodeCandidates(),
    getAddressQualityChecks(),
    getAddressReviewTasks(),
    getOfficialDataConflicts(),
    getPilotAreas(),
    getPublicPlaces(),
    getRuralClusters(),
    getSpecialPostcodeRequests(),
  ]);

  return {
    adminAreas,
    adminAreaBoundaries,
    roads,
    postcodes,
    addresses,
    postcodeCandidates,
    addressQualityChecks,
    addressReviewTasks,
    officialDataConflicts,
    pilotAreas,
    publicPlaces,
    ruralClusters,
    specialPostcodeRequests,
  };
}
