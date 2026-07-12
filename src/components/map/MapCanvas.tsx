'use client';

import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import type { DivIcon } from 'leaflet';
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { Address, AdminArea, AdminAreaBoundaryCollection, AdminAreaBoundaryFeature, Postcode } from '@/types';

type LayerVisibility = {
  adminBoundaryPolygons: boolean;
  adminAreaMarkers: boolean;
  postcodes: boolean;
  addresses: boolean;
};

type Coordinates = {
  lat: number;
  lng: number;
};

type MapCanvasProps = {
  adminAreas: AdminArea[];
  adminAreaBoundaries: AdminAreaBoundaryCollection;
  postcodes: Postcode[];
  addresses: Address[];
  layers: LayerVisibility;
  onMapClick: (coordinates: Coordinates) => void;
};

type MarkerKind = 'admin-area' | 'postcode' | 'address';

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

export function MapCanvas({ adminAreas, adminAreaBoundaries, postcodes, addresses, layers, onMapClick }: MapCanvasProps) {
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
    </MapContainer>
  );
}
