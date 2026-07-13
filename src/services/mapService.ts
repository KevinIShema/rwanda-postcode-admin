import { getAddresses } from './addressService';
import { getAdminAreaBoundaries, getAdminAreas } from './adminAreaService';
import { getPostcodes } from './postcodeService';
import { getPostcodeCandidates } from './postcodeGenerationService';
import { getRoads } from './roadService';
import type { Address, AdminArea, AdminAreaBoundaryCollection, Postcode, PostcodeCandidate, Road } from '@/types';

export type MapLayers = {
  adminAreas: AdminArea[];
  adminAreaBoundaries: AdminAreaBoundaryCollection;
  roads: Road[];
  postcodes: Postcode[];
  addresses: Address[];
  postcodeCandidates: PostcodeCandidate[];
};

export async function getMapLayers(): Promise<MapLayers> {
  const [adminAreas, adminAreaBoundaries, roads, postcodes, addresses, postcodeCandidates] = await Promise.all([
    getAdminAreas(),
    getAdminAreaBoundaries(),
    getRoads(),
    getPostcodes(),
    getAddresses(),
    getPostcodeCandidates(),
  ]);

  return {
    adminAreas,
    adminAreaBoundaries,
    roads,
    postcodes,
    addresses,
    postcodeCandidates,
  };
}
