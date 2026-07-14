import { getAddresses } from './addressService';
import { getAddressQualityChecks } from './addressQualityService';
import { getAddressReviewTasks } from './addressReviewTaskService';
import { getAdminAreaBoundaries, getAdminAreas } from './adminAreaService';
import { getOfficialDataConflicts } from './officialDataService';
import { getPilotAreas } from './pilotAreaService';
import { getPostcodes } from './postcodeService';
import { getPostcodeCandidates } from './postcodeGenerationService';
import { getRoads } from './roadService';
import type { Address, AddressQualityCheck, AddressReviewTask, AdminArea, AdminAreaBoundaryCollection, OfficialDataConflict, PilotArea, Postcode, PostcodeCandidate, Road } from '@/types';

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
};

export async function getMapLayers(): Promise<MapLayers> {
  const [adminAreas, adminAreaBoundaries, roads, postcodes, addresses, postcodeCandidates, addressQualityChecks, addressReviewTasks, officialDataConflicts, pilotAreas] = await Promise.all([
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
  };
}
