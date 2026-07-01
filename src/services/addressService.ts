import { apiRequest } from './apiClient';

export type Address = {
  id: string;
  addressUid: string;
  displayAddress?: string;
  status: string;
};

export function getAddresses() {
  return apiRequest<Address[]>('/addresses');
}
