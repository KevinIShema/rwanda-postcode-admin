import { getAddresses } from './addressService';
import { getAddressQualityChecks } from './addressQualityService';
import { getAddressReviewTasks } from './addressReviewTaskService';
import { getAdminAreaBoundaries, getAdminAreas } from './adminAreaService';
import { getPostcodes } from './postcodeService';
import { getPostcodeCandidates } from './postcodeGenerationService';
import { getRoads } from './roadService';
import type { Address, AddressQualityCheck, AddressReviewTask, AdminArea, AdminAreaBoundaryCollection, Postcode, PostcodeCandidate, Road } from '@/types';

export type MapLayers = {
  adminAreas: AdminArea[];
  adminAreaBoundaries: AdminAreaBoundaryCollection;
  roads: Road[];
  postcodes: Postcode[];
  addresses: Address[];
  postcodeCandidates: PostcodeCandidate[];
  addressQualityChecks: AddressQualityCheck[];
  addressReviewTasks: AddressReviewTask[];
};

export async function getMapLayers(): Promise<MapLayers> {
  const [adminAreas, adminAreaBoundaries, roads, postcodes, addresses, postcodeCandidates, addressQualityChecks, addressReviewTasks] = await Promise.all([
    getAdminAreas(),
    getAdminAreaBoundaries(),
    getRoads(),
    getPostcodes(),
    getAddresses(),
    getPostcodeCandidates(),
    getAddressQualityChecks(),
    getAddressReviewTasks(),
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
  };
}
