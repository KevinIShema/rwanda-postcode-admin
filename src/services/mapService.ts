import { getAddresses } from './addressService';
import { getAdminAreaBoundaries, getAdminAreas } from './adminAreaService';
import { getPostcodes } from './postcodeService';
import type { Address, AdminArea, AdminAreaBoundaryCollection, Postcode } from '@/types';

export type MapLayers = {
  adminAreas: AdminArea[];
  adminAreaBoundaries: AdminAreaBoundaryCollection;
  postcodes: Postcode[];
  addresses: Address[];
};

export async function getMapLayers(): Promise<MapLayers> {
  const [adminAreas, adminAreaBoundaries, postcodes, addresses] = await Promise.all([
    getAdminAreas(),
    getAdminAreaBoundaries(),
    getPostcodes(),
    getAddresses(),
  ]);

  return {
    adminAreas,
    adminAreaBoundaries,
    postcodes,
    addresses,
  };
}
