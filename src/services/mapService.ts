import { getAddresses } from './addressService';
import { getAdminAreas } from './adminAreaService';
import { getPostcodes } from './postcodeService';
import type { Address, AdminArea, Postcode } from '@/types';

export type MapLayers = {
  adminAreas: AdminArea[];
  postcodes: Postcode[];
  addresses: Address[];
};

export async function getMapLayers(): Promise<MapLayers> {
  const [adminAreas, postcodes, addresses] = await Promise.all([getAdminAreas(), getPostcodes(), getAddresses()]);

  return {
    adminAreas,
    postcodes,
    addresses,
  };
}
