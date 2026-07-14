'use client';

import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import type { DivIcon } from 'leaflet';
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type {
  Address,
  AddressQualityCheck,
  AddressReviewTask,
  AdminArea,
  AdminAreaBoundaryCollection,
  AdminAreaBoundaryFeature,
  GeoJsonGeometry,
  OfficialDataConflict,
  Postcode,
  PostcodeCandidate,
  PublicPlace,
  Road,
  RuralCluster,
  SpecialPostcodeRequest,
} from '@/types';

type LayerVisibility = {
  adminBoundaryPolygons: boolean;
  roads: boolean;
  adminAreaMarkers: boolean;
  postcodes: boolean;
  addresses: boolean;
  postcodeCandidates: boolean;
  failedQualityAddresses: boolean;
  warningQualityAddresses: boolean;
  openReviewTasks: boolean;
  pilotAreaLayer: boolean;
  publicPlaces: boolean;
  ruralClusters: boolean;
  specialPostcodeRequestPlaces: boolean;
};

type Coordinates = {
  lat: number;
  lng: number;
};

type MapCanvasProps = {
  adminAreas: AdminArea[];
  adminAreaBoundaries: AdminAreaBoundaryCollection;
  roads: Road[];
  postcodes: Postcode[];
  addresses: Address[];
  postcodeCandidates: PostcodeCandidate[];
  publicPlaces: PublicPlace[];
  ruralClusters: RuralCluster[];
  specialPostcodeRequests: SpecialPostcodeRequest[];
  failedQualityChecks: AddressQualityCheck[];
  warningQualityChecks: AddressQualityCheck[];
  openReviewTasks: AddressReviewTask[];
  pilotAreaBoundaries: AdminAreaBoundaryCollection;
  pilotRoads: Road[];
  pilotPostcodes: Postcode[];
  pilotAddresses: Address[];
  pilotIssues: AddressQualityCheck[];
  pilotConflicts: OfficialDataConflict[];
  layers: LayerVisibility;
  onMapClick: (coordinates: Coordinates) => void;
};

type MarkerKind = 'admin-area' | 'postcode' | 'address' | 'candidate' | 'quality-failed' | 'quality-warning' | 'review-task' | 'public-place' | 'rural-cluster' | 'special-request';

const markerIcons: Record<MarkerKind, DivIcon> = {
  'admin-area': L.divIcon({
    className: 'map-marker map-marker-admin-area',
    html: '<span>AA</span>',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  }),
  postcode: L.divIcon({
    className: 'map-marker map-marker-postcode',
    html: '<span>PC</span>',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  }),
  address: L.divIcon({
    className: 'map-marker map-marker-address',
    html: '<span>AD</span>',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  }),
  candidate: L.divIcon({
    className: 'map-marker map-marker-candidate',
    html: '<span>CA</span>',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  }),
  'quality-failed': L.divIcon({
    className: 'map-marker map-marker-quality-failed',
    html: '<span>F</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  }),
  'quality-warning': L.divIcon({
    className: 'map-marker map-marker-quality-warning',
    html: '<span>W</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  }),
  'review-task': L.divIcon({
    className: 'map-marker map-marker-review-task',
    html: '<span>R</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  }),
  'public-place': L.divIcon({
    className: 'map-marker map-marker-public-place',
    html: '<span>PP</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  }),
  'rural-cluster': L.divIcon({
    className: 'map-marker map-marker-rural-cluster',
    html: '<span>RC</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  }),
  'special-request': L.divIcon({
    className: 'map-marker map-marker-special-request',
    html: '<span>SR</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  }),
};

const candidateStatusLabels: Record<string, string> = {
  GENERATED: 'Generated',
  UNDER_REVIEW: 'Under review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  ADOPTED: 'Adopted',
  CONFLICTING: 'Conflicting',
};

function hasNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function formatCoordinate(value?: number | null) {
  return hasNumber(value) ? value.toFixed(6) : '-';
}

function hasBoundaryFeatures(boundaries: AdminAreaBoundaryCollection) {
  return boundaries.features.length > 0;
}

function getBoundaryKey(feature: AdminAreaBoundaryFeature, index: number) {
  return String(feature.id ?? feature.properties?.id ?? feature.properties?.code ?? index);
}

function MapClickHandler({ onMapClick }: { onMapClick: (coordinates: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onMapClick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  return null;
}

function BoundaryBounds({ boundaries }: { boundaries: AdminAreaBoundaryCollection }) {
  const map = useMap();

  useEffect(() => {
    if (!hasBoundaryFeatures(boundaries)) {
      return;
    }

    const boundaryLayer = L.geoJSON(boundaries);
    const bounds = boundaryLayer.getBounds();

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [24, 24] });
    }
  }, [boundaries, map]);

  return null;
}

function PopupRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <p>
      <strong>{label}:</strong> {value ?? '-'}
    </p>
  );
}

function CandidateStatusBadge({ status }: { status?: string | null }) {
  const value = status ?? 'UNKNOWN';
  const label = candidateStatusLabels[value] ?? value;
  return <span className={`status status-${value.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{label}</span>;
}

function AdminAreaBoundaryPopup({ feature }: { feature: AdminAreaBoundaryFeature }) {
  const properties = feature.properties;

  return (
    <div className="map-popup">
      <h3>{properties?.name ?? 'Admin boundary'}</h3>
      <PopupRow label="Code" value={properties?.code} />
      <PopupRow label="Name" value={properties?.name} />
      <PopupRow label="Level" value={properties?.level} />
      <PopupRow label="Status" value={properties?.status} />
    </div>
  );
}

function AdminAreaPopup({ area }: { area: AdminArea }) {
  return (
    <div className="map-popup">
      <h3>{area.name}</h3>
      <PopupRow label="Code" value={area.code} />
      <PopupRow label="Level" value={area.level} />
      <PopupRow label="Status" value={area.status} />
    </div>
  );
}

function PostcodePopup({ postcode }: { postcode: Postcode }) {
  return (
    <div className="map-popup">
      <h3>{postcode.code}</h3>
      <PopupRow label="Type" value={postcode.type} />
      <PopupRow label="Status" value={postcode.status} />
      <PopupRow label="Admin area" value={postcode.adminArea?.name} />
      <PopupRow label="Centroid" value={`${formatCoordinate(postcode.centroidLat)}, ${formatCoordinate(postcode.centroidLng)}`} />
    </div>
  );
}

function RoadPopup({ road }: { road: Road }) {
  return (
    <div className="map-popup">
      <h3>{road.name ?? road.code ?? 'Road'}</h3>
      <PopupRow label="Code" value={road.code} />
      <PopupRow label="Name" value={road.name} />
      <PopupRow label="Type" value={road.roadType} />
      <PopupRow label="Admin area" value={road.adminArea?.name} />
      <PopupRow label="Official status" value={road.officialStatus} />
    </div>
  );
}

function PostcodeCandidatePopup({ candidate }: { candidate: PostcodeCandidate }) {
  return (
    <div className="map-popup">
      <h3>{candidate.code}</h3>
      <p>
        <strong>Status:</strong> <CandidateStatusBadge status={candidate.status} />
      </p>
      <PopupRow label="Admin area" value={candidate.adminArea?.name ?? candidate.adminArea?.code} />
      <PopupRow label="Road" value={candidate.road?.name ?? candidate.road?.code} />
      <PopupRow label="Conflict reason" value={candidate.conflictReason} />
    </div>
  );
}

function PublicPlacePopup({ place }: { place: PublicPlace }) {
  return (
    <div className="map-popup">
      <h3>{place.name}</h3>
      <PopupRow label="UID" value={place.placeUid} />
      <PopupRow label="Type" value={place.placeType} />
      <PopupRow label="Admin area" value={place.adminArea?.name ?? place.adminArea?.code} />
      <PopupRow label="Postcode" value={place.postcode?.code} />
      <PopupRow label="Visibility" value={place.visibility} />
      <PopupRow label="Status" value={place.status} />
      <PopupRow label="Landmark" value={place.landmark} />
    </div>
  );
}

function RuralClusterPopup({ cluster }: { cluster: RuralCluster }) {
  return (
    <div className="map-popup">
      <h3>{cluster.name}</h3>
      <PopupRow label="UID" value={cluster.clusterUid} />
      <PopupRow label="Type" value={cluster.clusterType} />
      <PopupRow label="Admin area" value={cluster.adminArea?.name ?? cluster.adminArea?.code} />
      <PopupRow label="Postcode" value={cluster.postcode?.code} />
      <PopupRow label="Visibility" value={cluster.visibility} />
      <PopupRow label="Status" value={cluster.status} />
      <PopupRow label="Notes" value={cluster.notes} />
    </div>
  );
}

function SpecialPostcodeRequestPopup({ request }: { request: SpecialPostcodeRequest }) {
  return (
    <div className="map-popup">
      <h3>{request.publicPlace?.name ?? 'Special postcode request'}</h3>
      <PopupRow label="Requested code" value={request.requestedCode} />
      <PopupRow label="Status" value={request.status} />
      <PopupRow label="Reason" value={request.reason} />
      <PopupRow label="Place UID" value={request.publicPlace?.placeUid} />
      <PopupRow label="Place type" value={request.publicPlace?.placeType} />
      <PopupRow label="Admin area" value={request.publicPlace?.adminArea?.name ?? request.publicPlace?.adminArea?.code} />
    </div>
  );
}

function AddressPopup({ address }: { address: Address }) {
  return (
    <div className="map-popup">
      <h3>{address.addressUid}</h3>
      <PopupRow label="House number" value={address.houseNumber} />
      <PopupRow label="Building" value={address.buildingName} />
      <PopupRow label="Landmark" value={address.landmark} />
      <PopupRow label="Postcode" value={address.postcode?.code} />
      <PopupRow label="Admin area" value={address.adminArea?.name} />
      <PopupRow label="Coordinates" value={`${formatCoordinate(address.latitude)}, ${formatCoordinate(address.longitude)}`} />
      <PopupRow label="Status" value={address.status} />
    </div>
  );
}

function AddressQualityPopup({ check }: { check: AddressQualityCheck }) {
  return (
    <div className="map-popup">
      <h3>{check.addressUid ?? check.address?.addressUid ?? 'Address issue'}</h3>
      <PopupRow label="Check" value={check.checkType} />
      <PopupRow label="Status" value={check.status} />
      <PopupRow label="Severity" value={check.severity} />
      <PopupRow label="Message" value={check.message} />
      <PopupRow label="Postcode" value={check.postcode?.code ?? check.address?.postcode?.code} />
      <PopupRow label="Admin area" value={check.adminArea?.name ?? check.address?.adminArea?.name} />
    </div>
  );
}

function AddressReviewTaskPopup({ task }: { task: AddressReviewTask }) {
  return (
    <div className="map-popup">
      <h3>{task.addressUid ?? task.address?.addressUid ?? 'Review task'}</h3>
      <PopupRow label="Priority" value={task.priority} />
      <PopupRow label="Status" value={task.status} />
      <PopupRow label="Assigned to" value={task.assignedTo?.fullName ?? task.assignedTo?.name ?? task.assignedTo?.email ?? task.assignedToUser?.fullName ?? task.assignedToUser?.name ?? task.assignedToUser?.email} />
      <PopupRow label="Notes" value={task.decisionNotes ?? task.notes} />
    </div>
  );
}

function getRoadGeometry(road: Road): GeoJsonGeometry | null {
  const geometry = road.geometry ?? road.geom;
  if (!geometry || typeof geometry !== 'object') {
    return null;
  }

  const maybeGeometry = geometry as { type?: unknown; coordinates?: unknown };
  return typeof maybeGeometry.type === 'string' && 'coordinates' in maybeGeometry
    ? { type: maybeGeometry.type, coordinates: maybeGeometry.coordinates }
    : null;
}

function getRoadFeature(road: Road): AdminAreaBoundaryFeature | null {
  const geometry = getRoadGeometry(road);
  if (!geometry) {
    return null;
  }

  return {
    type: 'Feature',
    geometry,
    properties: {
      id: road.id,
      code: road.code,
      name: road.name,
    },
  };
}

export function MapCanvas({
  adminAreas,
  adminAreaBoundaries,
  roads,
  postcodes,
  addresses,
  postcodeCandidates,
  publicPlaces,
  ruralClusters,
  specialPostcodeRequests,
  failedQualityChecks,
  warningQualityChecks,
  openReviewTasks,
  pilotAreaBoundaries,
  pilotRoads,
  pilotPostcodes,
  pilotAddresses,
  pilotIssues,
  pilotConflicts,
  layers,
  onMapClick,
}: MapCanvasProps) {
  const tileUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL ?? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

  const adminAreaMarkers = useMemo(
    () => adminAreas.filter((area) => hasNumber(area.centroidLat) && hasNumber(area.centroidLng)),
    [adminAreas],
  );
  const postcodeMarkers = useMemo(
    () => postcodes.filter((postcode) => hasNumber(postcode.centroidLat) && hasNumber(postcode.centroidLng)),
    [postcodes],
  );
  const addressMarkers = useMemo(
    () => addresses.filter((address) => hasNumber(address.latitude) && hasNumber(address.longitude)),
    [addresses],
  );
  const candidateMarkers = useMemo(
    () => postcodeCandidates.filter((candidate) => hasNumber(candidate.centroidLat) && hasNumber(candidate.centroidLng)),
    [postcodeCandidates],
  );
  const publicPlaceMarkers = useMemo(
    () => publicPlaces.filter((place) => hasNumber(place.latitude) && hasNumber(place.longitude)),
    [publicPlaces],
  );
  const ruralClusterMarkers = useMemo(
    () => ruralClusters.filter((cluster) => hasNumber(cluster.centroidLat) && hasNumber(cluster.centroidLng)),
    [ruralClusters],
  );
  const specialRequestMarkers = useMemo(
    () => specialPostcodeRequests.filter((request) => hasNumber(request.publicPlace?.latitude) && hasNumber(request.publicPlace?.longitude)),
    [specialPostcodeRequests],
  );
  const failedQualityMarkers = useMemo(
    () => failedQualityChecks.filter((check) => hasNumber(check.latitude ?? check.address?.latitude) && hasNumber(check.longitude ?? check.address?.longitude)),
    [failedQualityChecks],
  );
  const warningQualityMarkers = useMemo(
    () => warningQualityChecks.filter((check) => hasNumber(check.latitude ?? check.address?.latitude) && hasNumber(check.longitude ?? check.address?.longitude)),
    [warningQualityChecks],
  );
  const reviewTaskMarkers = useMemo(
    () => openReviewTasks.filter((task) => hasNumber(task.address?.latitude) && hasNumber(task.address?.longitude)),
    [openReviewTasks],
  );
  const pilotRoadFeatures = useMemo(
    () =>
      pilotRoads.reduce<Array<{ road: Road; feature: AdminAreaBoundaryFeature }>>((entries, road) => {
        const feature = getRoadFeature(road);
        return feature ? [...entries, { road, feature }] : entries;
      }, []),
    [pilotRoads],
  );
  const pilotPostcodeMarkers = useMemo(
    () => pilotPostcodes.filter((postcode) => hasNumber(postcode.centroidLat) && hasNumber(postcode.centroidLng)),
    [pilotPostcodes],
  );
  const pilotAddressMarkers = useMemo(
    () => pilotAddresses.filter((address) => hasNumber(address.latitude) && hasNumber(address.longitude)),
    [pilotAddresses],
  );
  const pilotIssueMarkers = useMemo(
    () => pilotIssues.filter((check) => hasNumber(check.latitude ?? check.address?.latitude) && hasNumber(check.longitude ?? check.address?.longitude)),
    [pilotIssues],
  );
  const roadFeatures = useMemo(
    () =>
      roads.reduce<Array<{ road: Road; feature: AdminAreaBoundaryFeature }>>((entries, road) => {
        const feature = getRoadFeature(road);
        return feature ? [...entries, { road, feature }] : entries;
      }, []),
    [roads],
  );

  return (
    <MapContainer center={[-1.9403, 29.8739]} zoom={8} minZoom={7} maxZoom={18} className="map-canvas" scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url={tileUrl}
      />
      <MapClickHandler onMapClick={onMapClick} />
      <BoundaryBounds boundaries={adminAreaBoundaries} />

      {layers.adminBoundaryPolygons
        ? adminAreaBoundaries.features.map((feature, index) => (
            <GeoJSON
              key={`admin-boundary-${getBoundaryKey(feature, index)}`}
              data={feature}
              style={{
                color: '#1d4ed8',
                fillColor: '#3b82f6',
                fillOpacity: 0.18,
                opacity: 0.9,
                weight: 1.6,
              }}
            >
              <Popup>
                <AdminAreaBoundaryPopup feature={feature} />
              </Popup>
            </GeoJSON>
          ))
        : null}

      {layers.roads
        ? roadFeatures.map(({ road, feature }) => (
            <GeoJSON
              key={`road-${road.id}`}
              data={feature}
              style={{
                color: '#0f766e',
                opacity: 0.9,
                weight: 3,
              }}
            >
              <Popup>
                <RoadPopup road={road} />
              </Popup>
            </GeoJSON>
          ))
        : null}

      {layers.pilotAreaLayer
        ? pilotAreaBoundaries.features.map((feature, index) => (
            <GeoJSON
              key={`pilot-boundary-${getBoundaryKey(feature, index)}`}
              data={feature}
              style={{
                color: '#be123c',
                fillColor: '#fb7185',
                fillOpacity: 0.22,
                opacity: 1,
                weight: 3,
              }}
            >
              <Popup>
                <AdminAreaBoundaryPopup feature={feature} />
              </Popup>
            </GeoJSON>
          ))
        : null}

      {layers.pilotAreaLayer
        ? pilotRoadFeatures.map(({ road, feature }) => (
            <GeoJSON
              key={`pilot-road-${road.id}`}
              data={feature}
              style={{
                color: '#be123c',
                opacity: 0.95,
                weight: 4,
              }}
            >
              <Popup>
                <RoadPopup road={road} />
              </Popup>
            </GeoJSON>
          ))
        : null}

      {layers.adminAreaMarkers
        ? adminAreaMarkers.map((area) => (
            <Marker key={`admin-area-${area.id}`} position={[area.centroidLat as number, area.centroidLng as number]} icon={markerIcons['admin-area']}>
              <Popup>
                <AdminAreaPopup area={area} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.postcodes
        ? postcodeMarkers.map((postcode) => (
            <Marker
              key={`postcode-${postcode.id}`}
              position={[postcode.centroidLat as number, postcode.centroidLng as number]}
              icon={markerIcons.postcode}
            >
              <Popup>
                <PostcodePopup postcode={postcode} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.addresses
        ? addressMarkers.map((address) => (
            <Marker
              key={`address-${address.id}`}
              position={[address.latitude as number, address.longitude as number]}
              icon={markerIcons.address}
            >
              <Popup>
                <AddressPopup address={address} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.postcodeCandidates
        ? candidateMarkers.map((candidate) => (
            <Marker
              key={`postcode-candidate-${candidate.id}`}
              position={[candidate.centroidLat as number, candidate.centroidLng as number]}
              icon={markerIcons.candidate}
            >
              <Popup>
                <PostcodeCandidatePopup candidate={candidate} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.publicPlaces
        ? publicPlaceMarkers.map((place) => (
            <Marker key={`public-place-${place.id}`} position={[place.latitude as number, place.longitude as number]} icon={markerIcons['public-place']}>
              <Popup>
                <PublicPlacePopup place={place} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.ruralClusters
        ? ruralClusterMarkers.map((cluster) => (
            <Marker key={`rural-cluster-${cluster.id}`} position={[cluster.centroidLat as number, cluster.centroidLng as number]} icon={markerIcons['rural-cluster']}>
              <Popup>
                <RuralClusterPopup cluster={cluster} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.specialPostcodeRequestPlaces
        ? specialRequestMarkers.map((request) => (
            <Marker key={`special-request-${request.id}`} position={[request.publicPlace?.latitude as number, request.publicPlace?.longitude as number]} icon={markerIcons['special-request']}>
              <Popup>
                <SpecialPostcodeRequestPopup request={request} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.failedQualityAddresses
        ? failedQualityMarkers.map((check) => (
            <Marker
              key={`quality-failed-${check.id}`}
              position={[(check.latitude ?? check.address?.latitude) as number, (check.longitude ?? check.address?.longitude) as number]}
              icon={markerIcons['quality-failed']}
            >
              <Popup>
                <AddressQualityPopup check={check} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.warningQualityAddresses
        ? warningQualityMarkers.map((check) => (
            <Marker
              key={`quality-warning-${check.id}`}
              position={[(check.latitude ?? check.address?.latitude) as number, (check.longitude ?? check.address?.longitude) as number]}
              icon={markerIcons['quality-warning']}
            >
              <Popup>
                <AddressQualityPopup check={check} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.openReviewTasks
        ? reviewTaskMarkers.map((task) => (
            <Marker
              key={`review-task-${task.id}`}
              position={[task.address?.latitude as number, task.address?.longitude as number]}
              icon={markerIcons['review-task']}
            >
              <Popup>
                <AddressReviewTaskPopup task={task} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.pilotAreaLayer
        ? pilotPostcodeMarkers.map((postcode) => (
            <Marker
              key={`pilot-postcode-${postcode.id}`}
              position={[postcode.centroidLat as number, postcode.centroidLng as number]}
              icon={markerIcons.postcode}
            >
              <Popup>
                <PostcodePopup postcode={postcode} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.pilotAreaLayer
        ? pilotAddressMarkers.map((address) => (
            <Marker
              key={`pilot-address-${address.id}`}
              position={[address.latitude as number, address.longitude as number]}
              icon={markerIcons.address}
            >
              <Popup>
                <AddressPopup address={address} />
              </Popup>
            </Marker>
          ))
        : null}

      {layers.pilotAreaLayer
        ? pilotIssueMarkers.map((check) => (
            <Marker
              key={`pilot-issue-${check.id}`}
              position={[(check.latitude ?? check.address?.latitude) as number, (check.longitude ?? check.address?.longitude) as number]}
              icon={check.status === 'FAILED' ? markerIcons['quality-failed'] : markerIcons['quality-warning']}
            >
              <Popup>
                <AddressQualityPopup check={check} />
              </Popup>
            </Marker>
          ))
        : null}

    </MapContainer>
  );
}
