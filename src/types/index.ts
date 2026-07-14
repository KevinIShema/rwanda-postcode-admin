export type RecordStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'RETIRED' | 'MERGED' | 'DELETED_ERROR' | string;
export type AddressStatus = 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'ACTIVE' | 'REJECTED' | 'RETIRED' | 'MERGED' | string;
export type SourceOfficialStatus =
  | 'VERIFIED_OFFICIAL'
  | 'GOVERNMENT_HOSTED'
  | 'USED_BUT_UNVERIFIED'
  | 'DEVELOPMENT_ONLY'
  | 'CONFLICTING'
  | 'RETIRED'
  | 'PROPOSED_NEW'
  | string;

export type AdminAreaLevel = 'COUNTRY' | 'PROVINCE' | 'CITY' | 'DISTRICT' | 'SECTOR' | 'CELL' | 'VILLAGE' | string;
export type PublicPlaceType =
  | 'SCHOOL'
  | 'HOSPITAL'
  | 'HEALTH_CENTER'
  | 'GOVERNMENT_OFFICE'
  | 'EMBASSY'
  | 'OFFICIAL_RESIDENCE'
  | 'MARKET'
  | 'POST_OFFICE'
  | 'POLICE_STATION'
  | 'COURT'
  | 'UNIVERSITY'
  | 'RELIGIOUS_SITE'
  | 'BUS_PARK'
  | 'AIRPORT'
  | 'LANDMARK'
  | 'COMMUNITY_FACILITY'
  | 'OTHER'
  | string;
export type PublicPlaceStatus = 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'ACTIVE' | 'REJECTED' | 'RETIRED' | string;
export type PublicVisibility = 'PUBLIC' | 'APPROXIMATE_ONLY' | 'AUTHORIZED_ONLY' | 'INTERNAL_ONLY' | string;
export type SpecialPostcodeRequestStatus = 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ADOPTED' | 'CANCELLED' | string;
export type RuralClusterType = 'VILLAGE' | 'SETTLEMENT' | 'TRADING_CENTER' | 'ISLAND' | 'REMOTE_COMMUNITY' | 'OTHER' | string;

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
  qualityStatus?: string | null;
  reviewStatus?: string | null;
  issueCount?: number | null;
  lastCheckedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  postcode?: Postcode | null;
  adminArea?: AdminArea | null;
  road?: { id: string; name?: string | null; code?: string | null } | null;
};

export type AddressQualityStatus = 'PASSED' | 'FAILED' | 'WARNING' | 'SKIPPED' | string;
export type AddressReviewTaskStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUESTED' | 'CLOSED' | string;
export type AddressReviewTaskPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL' | string;

export type AddressQualityCheck = {
  id: string;
  addressId?: string | null;
  addressUid?: string | null;
  checkType?: string | null;
  status?: AddressQualityStatus | null;
  severity?: number | string | null;
  message?: string | null;
  details?: unknown;
  detailsJson?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  adminAreaId?: string | null;
  postcodeId?: string | null;
  roadId?: string | null;
  createdAt?: string;
  address?: Address | null;
  adminArea?: AdminArea | null;
  postcode?: Postcode | null;
  road?: Road | null;
};

export type AddressQualitySummary = {
  totalAddresses: number;
  activeAddresses: number;
  underReview: number;
  failedQualityChecks: number;
  warnings: number;
  openReviewTasks: number;
  criticalIssues: number;
};

export type AddressReviewTask = {
  id: string;
  addressId?: string | null;
  addressUid?: string | null;
  priority?: AddressReviewTaskPriority | null;
  status?: AddressReviewTaskStatus | null;
  assignedToId?: string | null;
  assignedToUserId?: string | null;
  assignedTo?: User | null;
  assignedToUser?: User | null;
  notes?: string | null;
  decisionNotes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  address?: Address | null;
};

export type Road = {
  id: string;
  code?: string | null;
  name?: string | null;
  nameRw?: string | null;
  nameFr?: string | null;
  roadType?: 'NATIONAL_ROAD' | 'DISTRICT_ROAD_CLASS_1' | 'URBAN_STREET' | 'FEEDER_ROAD' | 'UNKNOWN' | string | null;
  adminAreaId?: string | null;
  adminArea?: AdminArea | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  officialStatus?: SourceOfficialStatus | null;
  notes?: string | null;
  importedAt?: string | null;
  hasGeometry?: boolean | null;
  geometry?: unknown;
  geom?: unknown;
  createdAt?: string;
  updatedAt?: string;
};

export type PostcodeRuleStatus = 'DRAFT' | 'ACTIVE' | 'RETIRED' | string;
export type PostcodeCandidateStatus = 'GENERATED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'ADOPTED' | 'CONFLICTING' | string;
export type PostcodeGenerationScope = 'PILOT' | 'DISTRICT' | 'SECTOR' | 'CELL' | 'VILLAGE' | 'ROAD_CLUSTER' | 'SPECIAL_ZONE' | string;
export type PostcodeCodeSource = 'GENERATED' | 'EXISTING_AUDIT' | 'MANUAL_PROPOSAL' | string;

export type PostcodeGenerationRule = {
  id: string;
  name: string;
  description?: string | null;
  scope: PostcodeGenerationScope;
  formatPattern: string;
  countryCode?: string | null;
  prefixStrategy?: string | null;
  unitStrategy?: string | null;
  startSequence?: number | null;
  currentSequence?: number | null;
  allowRoadCodeLink?: boolean | null;
  requireExistingAuditCheck?: boolean | null;
  status?: PostcodeRuleStatus | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PostcodeCandidate = {
  id: string;
  code: string;
  normalizedCode?: string | null;
  source?: PostcodeCodeSource | null;
  status?: PostcodeCandidateStatus | null;
  generationRuleId?: string | null;
  generationRule?: PostcodeGenerationRule | null;
  adminAreaId?: string | null;
  adminArea?: AdminArea | null;
  roadId?: string | null;
  road?: Road | null;
  existingPostcodeAuditId?: string | null;
  linkedPostcodeId?: string | null;
  linkedPostcode?: Postcode | null;
  type?: string | null;
  centroidLat?: number | null;
  centroidLng?: number | null;
  conflictReason?: string | null;
  reviewNotes?: string | null;
  approvedAt?: string | null;
  adoptedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PostcodeGenerationPreviewRow = {
  code: string;
  normalizedCode?: string | null;
  adminArea?: AdminArea | null;
  road?: Road | null;
  roadId?: string | null;
  conflictStatus?: string | null;
  conflictReason?: string | null;
  existingPostcodeAuditId?: string | null;
};

export type ExistingPostcodeAudit = {
  id: string;
  code: string;
  normalizedCode?: string | null;
  areaName?: string | null;
  adminAreaCode?: string | null;
  adminAreaId?: string | null;
  adminArea?: AdminArea | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  sourceType?: string | null;
  officialStatus?: SourceOfficialStatus | null;
  confidenceScore?: number | string | null;
  evidenceNotes?: string | null;
  verifiedAt?: string | null;
  officialPostcodeId?: string | null;
  officialPostcode?: Postcode | null;
  importedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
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

export type OfficialDataSourceType = 'OFFICIAL_GOVERNMENT' | 'GOVERNMENT_HOSTED' | 'PUBLIC_DATASET' | 'DEVELOPMENT_SAMPLE' | 'FIELD_SURVEY' | string;
export type OfficialDatasetType = 'ADMIN_BOUNDARIES' | 'ROADS' | 'POSTCODES' | 'ADDRESSES' | 'BUILDINGS' | 'PARCELS' | string;
export type OfficialDataImportStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'COMPLETED_WITH_WARNINGS' | string;
export type OfficialDataConflictStatus = 'OPEN' | 'REVIEWED' | 'RESOLVED' | 'IGNORED' | string;
export type PilotAreaStatus =
  | 'PLANNED'
  | 'DATA_PREPARATION'
  | 'UNDER_REVIEW'
  | 'READY_FOR_PUBLIC_PILOT'
  | 'PUBLIC_PILOT_ACTIVE'
  | 'PAUSED'
  | 'COMPLETED'
  | string;
export type PilotReadinessStatus = 'READY_FOR_ADMIN_REVIEW' | 'READY_FOR_PUBLIC_PILOT' | 'NOT_READY' | string;
export type PilotReadinessCheckStatus = 'PASSED' | 'WARNING' | 'FAILED' | 'SKIPPED' | string;

export type OfficialDataSource = {
  id: string;
  sourceKey: string;
  name: string;
  sourceType: OfficialDataSourceType;
  datasetType: OfficialDatasetType;
  url?: string | null;
  license?: string | null;
  officialStatus: SourceOfficialStatus;
  notes?: string | null;
  lastDownloadedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type OfficialDataImportRun = {
  id: string;
  sourceId: string;
  source?: OfficialDataSource | null;
  status: OfficialDataImportStatus;
  recordsSeen?: number | null;
  recordsInserted?: number | null;
  recordsUpdated?: number | null;
  recordsSkipped?: number | null;
  recordsConflicting?: number | null;
  reportPath?: string | null;
  logJson?: unknown;
  startedAt?: string | null;
  finishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type OfficialDataConflict = {
  id: string;
  importRunId: string;
  importRun?: OfficialDataImportRun | null;
  datasetType: OfficialDatasetType;
  recordCode?: string | null;
  recordName?: string | null;
  conflictType: string;
  severity: string;
  message: string;
  details?: unknown;
  status: OfficialDataConflictStatus;
  resolvedByUser?: User | null;
  resolvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PilotReadinessCheck = {
  id?: string;
  pilotAreaId?: string;
  checkType: string;
  status: PilotReadinessCheckStatus;
  severity: number;
  message: string;
  details?: unknown;
  createdAt?: string;
};

export type PilotReadinessSummary = {
  status: PilotReadinessStatus;
  blockingIssues: PilotReadinessCheck[];
  warnings: PilotReadinessCheck[];
  counts: Record<string, number | boolean | string | null | undefined>;
  checks: PilotReadinessCheck[];
};

export type PilotDatasetSnapshot = {
  id: string;
  pilotAreaId: string;
  snapshotKey: string;
  adminAreaCount?: number;
  roadCount?: number;
  postcodeCount?: number;
  addressCount?: number;
  qualityIssueCount?: number;
  reportPath?: string | null;
  metadataJson?: unknown;
  createdAt?: string;
};

export type PilotArea = {
  id: string;
  pilotKey: string;
  name: string;
  description?: string | null;
  adminAreaId: string;
  adminArea?: AdminArea | null;
  status: PilotAreaStatus;
  startDate?: string | null;
  endDate?: string | null;
  allowTestData?: boolean | null;
  readinessChecks?: PilotReadinessCheck[];
  snapshots?: PilotDatasetSnapshot[];
  createdAt?: string;
  updatedAt?: string;
};

export type PublicPlace = {
  id: string;
  placeUid: string;
  name: string;
  nameRw?: string | null;
  nameFr?: string | null;
  placeType: PublicPlaceType;
  adminAreaId: string;
  adminArea?: AdminArea | null;
  roadId?: string | null;
  road?: Road | null;
  postcodeId?: string | null;
  postcode?: Postcode | null;
  addressId?: string | null;
  address?: Address | null;
  latitude?: number | null;
  longitude?: number | null;
  landmark?: string | null;
  publicDescription?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  officialStatus?: SourceOfficialStatus | null;
  visibility?: PublicVisibility | null;
  status?: PublicPlaceStatus | null;
  reviewNotes?: string | null;
  approvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type SpecialPostcodeRequest = {
  id: string;
  publicPlaceId: string;
  publicPlace?: PublicPlace | null;
  requestedCode?: string | null;
  reason: string;
  expectedDeliveryVolume?: number | null;
  status?: SpecialPostcodeRequestStatus | null;
  reviewNotes?: string | null;
  approvedAt?: string | null;
  adoptedPostcodeId?: string | null;
  adoptedPostcode?: Postcode | null;
  createdAt?: string;
  updatedAt?: string;
};

export type RuralCluster = {
  id: string;
  clusterUid: string;
  name: string;
  nameRw?: string | null;
  nameFr?: string | null;
  clusterType: RuralClusterType;
  adminAreaId: string;
  adminArea?: AdminArea | null;
  postcodeId?: string | null;
  postcode?: Postcode | null;
  centroidLat?: number | null;
  centroidLng?: number | null;
  boundarySource?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  visibility?: PublicVisibility | null;
  status?: PublicPlaceStatus | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};
