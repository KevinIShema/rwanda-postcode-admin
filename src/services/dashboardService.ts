import { getAddresses } from './addressService';
import { getAdminAreas } from './adminAreaService';
import { getApprovals } from './approvalService';
import { getCorrections } from './correctionService';
import { getExistingPostcodeAudits } from './existingPostcodeAuditService';
import { getPostcodes } from './postcodeService';
import { getRoads } from './roadService';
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
};

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const [adminAreas, addresses, postcodes, corrections, approvals, users, roads, existingPostcodeAudits] = await Promise.all([
    getAdminAreas(),
    getAddresses(),
    getPostcodes(),
    getCorrections(),
    getApprovals(),
    getUsers(),
    getRoads(),
    getExistingPostcodeAudits(),
  ]);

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
  };
}
