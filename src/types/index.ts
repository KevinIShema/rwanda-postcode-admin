export type RecordStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'RETIRED' | 'MERGED' | 'DELETED_ERROR' | string;
export type AddressStatus = 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'ACTIVE' | 'REJECTED' | 'RETIRED' | 'MERGED' | string;

export type AdminAreaLevel = 'COUNTRY' | 'PROVINCE' | 'CITY' | 'DISTRICT' | 'SECTOR' | 'CELL' | 'VILLAGE' | string;

export type AdminArea = {
  id: string;
  code: string;
  name: string;
  nameRw?: string | null;
  nameFr?: string | null;
  level: AdminAreaLevel;
  parentId?: string | null;
  centroidLat?: number | null;
  centroidLng?: number | null;
  status?: RecordStatus;
  createdAt?: string;
  updatedAt?: string;
  parent?: AdminArea | null;
  children?: AdminArea[];
};

export type GeoJsonGeometry = {
  type: string;
  coordinates: unknown;
};

export type AdminAreaBoundaryProperties = {
  id?: string | number | null;
  code?: string | null;
  name?: string | null;
  level?: AdminAreaLevel | null;
  status?: RecordStatus | null;
  [key: string]: unknown;
};

export type AdminAreaBoundaryFeature = {
  type: 'Feature';
  id?: string | number;
  geometry: GeoJsonGeometry | null;
  properties: AdminAreaBoundaryProperties | null;
};

export type AdminAreaBoundaryCollection = {
  type: 'FeatureCollection';
  features: AdminAreaBoundaryFeature[];
};

export type Postcode = {
  id: string;
  code: string;
  prefix?: string | null;
  districtPart?: string | null;
  sectorPart?: string | null;
  unitPart?: string | null;
  type?: string | null;
  status?: RecordStatus;
  adminAreaId?: string | null;
  centroidLat?: number | null;
  centroidLng?: number | null;
  createdAt?: string;
  updatedAt?: string;
  adminArea?: AdminArea | null;
};

export type Address = {
  id: string;
  addressUid: string;
  postcodeId?: string | null;
  adminAreaId?: string | null;
  roadId?: string | null;
  parcelId?: string | null;
  buildingId?: string | null;
  houseNumber?: string | null;
  unitNumber?: string | null;
  buildingName?: string | null;
  landmark?: string | null;
  displayAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: AddressStatus;
  createdAt?: string;
  updatedAt?: string;
  postcode?: Postcode | null;
  adminArea?: AdminArea | null;
  road?: { id: string; name?: string | null; code?: string | null } | null;
};

export type User = {
  id: string;
  fullName?: string | null;
  name?: string | null;
  email: string;
  role?: string | null;
  status?: RecordStatus;
  createdAt?: string;
};

export type Correction = {
  id: string;
  addressId?: string | null;
  addressUid?: string | null;
  type?: string | null;
  status?: string | null;
  description?: string | null;
  requestedByName?: string | null;
  requestedByEmail?: string | null;
  createdAt?: string;
  updatedAt?: string;
  address?: Address | null;
};

export type Approval = {
  id: string;
  entityType?: string | null;
  entityId?: string | null;
  status?: string | null;
  requestedBy?: User | null;
  approvedBy?: User | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ImportJob = {
  id: string;
  type?: string | null;
  status?: string | null;
  source?: string | null;
  fileName?: string | null;
  totalRows?: number | null;
  processedRows?: number | null;
  errorRows?: number | null;
  createdAt?: string;
  updatedAt?: string;
};
