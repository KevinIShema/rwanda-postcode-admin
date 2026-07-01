import { apiRequest } from './apiClient';

export type Postcode = {
  id: string;
  code: string;
  type: string;
  status: string;
  centroidLat?: number;
  centroidLng?: number;
};

export function getPostcodes() {
  return apiRequest<Postcode[]>('/postcodes');
}
