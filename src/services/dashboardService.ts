import { getAddresses } from './addressService';
import { getAdminAreas } from './adminAreaService';
import { getApprovals } from './approvalService';
import { getCorrections } from './correctionService';
import { getPostcodes } from './postcodeService';
import { getUsers } from './userService';

export type DashboardCounts = {
  adminAreas: number;
  addresses: number;
  postcodes: number;
  corrections: number;
  approvals: number;
  users: number;
};

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const [adminAreas, addresses, postcodes, corrections, approvals, users] = await Promise.all([
    getAdminAreas(),
    getAddresses(),
    getPostcodes(),
    getCorrections(),
    getApprovals(),
    getUsers(),
  ]);

  return {
    adminAreas: adminAreas.length,
    addresses: addresses.length,
    postcodes: postcodes.length,
    corrections: corrections.length,
    approvals: approvals.length,
    users: users.length,
  };
}
