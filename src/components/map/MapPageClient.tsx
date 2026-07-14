'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState, PrimaryButton } from '@/components/ui';
import { getMapLayers, type MapLayers } from '@/services/mapService';
import type { Address, AddressQualityCheck, AddressReviewTask, AdminArea, AdminAreaBoundaryCollection, OfficialDataConflict, PilotArea, Postcode, PostcodeCandidate, PublicPlace, Road, RuralCluster, SpecialPostcodeRequest } from '@/types';

const DynamicMapCanvas = dynamic(() => import('./MapCanvas').then((module) => module.MapCanvas), {
  ssr: false,
  loading: () => <LoadingState label="Loading map canvas..." />,
});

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

const initialLayers: LayerVisibility = {
  adminBoundaryPolygons: true,
  roads: true,
  adminAreaMarkers: true,
  postcodes: true,
  addresses: true,
  postcodeCandidates: false,
  failedQualityAddresses: false,
  warningQualityAddresses: false,
  openReviewTasks: false,
  pilotAreaLayer: false,
  publicPlaces: false,
  ruralClusters: false,
  specialPostcodeRequestPlaces: false,
};

const emptyBoundaries: AdminAreaBoundaryCollection = {
  type: 'FeatureCollection',
  features: [],
};

function hasCoordinates(lat?: number | null, lng?: number | null) {
  return typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng);
}

function matchesSearch(values: Array<string | null | undefined>, query: string) {
  if (!query) {
    return true;
  }

  const normalized = query.toLowerCase();
  return values.some((value) => value?.toLowerCase().includes(normalized));
}

function filterAdminAreas(adminAreas: AdminArea[], query: string) {
  return adminAreas.filter((area) => matchesSearch([area.name, area.code, area.level], query));
}

function filterAdminAreaBoundaries(boundaries: AdminAreaBoundaryCollection, query: string): AdminAreaBoundaryCollection {
  if (!query) {
    return boundaries;
  }

  return {
    type: 'FeatureCollection',
    features: boundaries.features.filter((feature) =>
      matchesSearch(
        [
          feature.properties?.name,
          feature.properties?.code,
          feature.properties?.level,
          feature.properties?.status,
        ].map((value) => (typeof value === 'string' ? value : value == null ? null : String(value))),
        query,
      ),
    ),
  };
}

function filterPostcodes(postcodes: Postcode[], query: string) {
  return postcodes.filter((postcode) => matchesSearch([postcode.code, postcode.adminArea?.name], query));
}

function filterRoads(roads: Road[], query: string) {
  return roads.filter((road) => matchesSearch([road.code, road.name, road.adminArea?.name, road.roadType], query));
}

function filterAddresses(addresses: Address[], query: string) {
  return addresses.filter((address) =>
    matchesSearch([address.addressUid, address.landmark, address.buildingName, address.postcode?.code, address.adminArea?.name], query),
  );
}

function filterPostcodeCandidates(candidates: PostcodeCandidate[], query: string, status: string) {
  return candidates.filter(
    (candidate) =>
      (!status || candidate.status === status) &&
      matchesSearch(
        [
          candidate.code,
          candidate.status,
          candidate.adminArea?.name,
          candidate.adminArea?.code,
          candidate.road?.name,
          candidate.road?.code,
          candidate.conflictReason,
        ],
        query,
      ),
  );
}

function filterPublicPlaces(places: PublicPlace[], query: string) {
  return places.filter((place) => matchesSearch([place.placeUid, place.name, place.placeType, place.adminArea?.name, place.postcode?.code, place.landmark], query));
}

function filterRuralClusters(clusters: RuralCluster[], query: string) {
  return clusters.filter((cluster) => matchesSearch([cluster.clusterUid, cluster.name, cluster.clusterType, cluster.adminArea?.name, cluster.postcode?.code], query));
}

function filterSpecialRequestPlaces(requests: SpecialPostcodeRequest[], query: string) {
  return requests.filter((request) =>
    matchesSearch([request.requestedCode, request.status, request.reason, request.publicPlace?.placeUid, request.publicPlace?.name, request.publicPlace?.placeType], query),
  );
}

function filterQualityChecks(checks: AddressQualityCheck[], query: string, status: 'FAILED' | 'WARNING') {
  return checks.filter(
    (check) =>
      check.status === status &&
      matchesSearch(
        [
          check.addressUid,
          check.address?.addressUid,
          check.checkType,
          check.message,
          check.address?.adminArea?.name,
          check.address?.postcode?.code,
        ],
        query,
      ),
  );
}

function filterOpenReviewTasks(tasks: AddressReviewTask[], query: string) {
  const openStatuses = new Set(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'CORRECTION_REQUESTED']);
  return tasks.filter(
    (task) =>
      openStatuses.has(task.status ?? '') &&
      matchesSearch(
        [
          task.addressUid,
          task.address?.addressUid,
          task.priority,
          task.status,
          task.assignedTo?.fullName,
          task.assignedTo?.email,
          task.assignedToUser?.fullName,
          task.assignedToUser?.email,
        ],
        query,
      ),
  );
}

function filterPilotBoundaries(boundaries: AdminAreaBoundaryCollection, pilot: PilotArea | null): AdminAreaBoundaryCollection {
  if (!pilot) {
    return emptyBoundaries;
  }

  return {
    type: 'FeatureCollection',
    features: boundaries.features.filter((feature) => {
      const id = feature.properties?.id == null ? '' : String(feature.properties.id);
      const code = feature.properties?.code == null ? '' : String(feature.properties.code);
      return id === pilot.adminAreaId || code === pilot.adminArea?.code;
    }),
  };
}

function filterPilotRecords<T extends { adminAreaId?: string | null; adminArea?: AdminArea | null }>(records: T[], pilot: PilotArea | null) {
  if (!pilot) {
    return [];
  }
  return records.filter((record) => record.adminAreaId === pilot.adminAreaId || record.adminArea?.id === pilot.adminAreaId || record.adminArea?.code === pilot.adminArea?.code);
}

function filterPilotChecks(checks: AddressQualityCheck[], pilot: PilotArea | null) {
  if (!pilot) {
    return [];
  }
  return checks.filter((check) => check.adminAreaId === pilot.adminAreaId || check.address?.adminAreaId === pilot.adminAreaId);
}

export function MapPageClient() {
  const [data, setData] = useState<MapLayers>({
    adminAreas: [],
    adminAreaBoundaries: emptyBoundaries,
    roads: [],
    postcodes: [],
    addresses: [],
    postcodeCandidates: [],
    addressQualityChecks: [],
    addressReviewTasks: [],
    officialDataConflicts: [],
    pilotAreas: [],
    publicPlaces: [],
    ruralClusters: [],
    specialPostcodeRequests: [],
  });
  const [layers, setLayers] = useState(initialLayers);
  const [selectedCoordinates, setSelectedCoordinates] = useState<Coordinates | null>(null);
  const [search, setSearch] = useState('');
  const [candidateStatusFilter, setCandidateStatusFilter] = useState('');
  const [pilotFilter, setPilotFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    getMapLayers()
      .then((layersData) => {
        if (isMounted) {
          setData(layersData);
        }
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load map layers.');
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedPilot = useMemo(() => data.pilotAreas.find((pilot) => pilot.id === pilotFilter) ?? null, [data.pilotAreas, pilotFilter]);

  const filteredData = useMemo(
    () => ({
      adminAreas: filterAdminAreas(data.adminAreas, search),
      adminAreaBoundaries: filterAdminAreaBoundaries(data.adminAreaBoundaries, search),
      roads: filterRoads(data.roads, search),
      postcodes: filterPostcodes(data.postcodes, search),
      addresses: filterAddresses(data.addresses, search),
      postcodeCandidates: filterPostcodeCandidates(data.postcodeCandidates, search, candidateStatusFilter),
      publicPlaces: filterPublicPlaces(data.publicPlaces, search),
      ruralClusters: filterRuralClusters(data.ruralClusters, search),
      specialPostcodeRequestPlaces: filterSpecialRequestPlaces(data.specialPostcodeRequests, search),
      failedQualityChecks: filterQualityChecks(data.addressQualityChecks, search, 'FAILED'),
      warningQualityChecks: filterQualityChecks(data.addressQualityChecks, search, 'WARNING'),
      openReviewTasks: filterOpenReviewTasks(data.addressReviewTasks, search),
      pilotBoundaries: filterPilotBoundaries(data.adminAreaBoundaries, selectedPilot),
      pilotRoads: filterPilotRecords(data.roads, selectedPilot),
      pilotPostcodes: filterPilotRecords(data.postcodes, selectedPilot),
      pilotAddresses: filterPilotRecords(data.addresses.filter((address) => address.status === 'ACTIVE'), selectedPilot),
      pilotIssues: filterPilotChecks(data.addressQualityChecks, selectedPilot),
      pilotConflicts: data.officialDataConflicts.filter((conflict) => conflict.status === 'OPEN'),
    }),
    [data, search, candidateStatusFilter, selectedPilot],
  );

  const coordinateCounts = useMemo(
    () => ({
      adminAreasWithoutCoordinates: filteredData.adminAreas.filter((area) => !hasCoordinates(area.centroidLat, area.centroidLng)).length,
      postcodesWithoutCoordinates: filteredData.postcodes.filter((postcode) => !hasCoordinates(postcode.centroidLat, postcode.centroidLng)).length,
      addressesWithoutCoordinates: filteredData.addresses.filter((address) => !hasCoordinates(address.latitude, address.longitude)).length,
      candidatesWithoutCoordinates: filteredData.postcodeCandidates.filter((candidate) => !hasCoordinates(candidate.centroidLat, candidate.centroidLng)).length,
      visibleAdminAreas: filteredData.adminAreas.filter((area) => hasCoordinates(area.centroidLat, area.centroidLng)).length,
      visiblePostcodes: filteredData.postcodes.filter((postcode) => hasCoordinates(postcode.centroidLat, postcode.centroidLng)).length,
      visibleAddresses: filteredData.addresses.filter((address) => hasCoordinates(address.latitude, address.longitude)).length,
      visibleCandidates: filteredData.postcodeCandidates.filter((candidate) => hasCoordinates(candidate.centroidLat, candidate.centroidLng)).length,
      visiblePublicPlaces: filteredData.publicPlaces.filter((place) => hasCoordinates(place.latitude, place.longitude)).length,
      visibleRuralClusters: filteredData.ruralClusters.filter((cluster) => hasCoordinates(cluster.centroidLat, cluster.centroidLng)).length,
      visibleSpecialRequestPlaces: filteredData.specialPostcodeRequestPlaces.filter((request) => hasCoordinates(request.publicPlace?.latitude, request.publicPlace?.longitude)).length,
      visibleFailedQualityChecks: filteredData.failedQualityChecks.filter((check) => hasCoordinates(check.latitude ?? check.address?.latitude, check.longitude ?? check.address?.longitude)).length,
      visibleWarningQualityChecks: filteredData.warningQualityChecks.filter((check) => hasCoordinates(check.latitude ?? check.address?.latitude, check.longitude ?? check.address?.longitude)).length,
      visibleOpenReviewTasks: filteredData.openReviewTasks.filter((task) => hasCoordinates(task.address?.latitude, task.address?.longitude)).length,
      visibleBoundaries: filteredData.adminAreaBoundaries.features.length,
      visibleRoads: filteredData.roads.filter((road) => road.geometry || road.geom).length,
      visiblePilotRoads: filteredData.pilotRoads.filter((road) => road.geometry || road.geom).length,
      publicPlacesWithoutCoordinates: filteredData.publicPlaces.filter((place) => !hasCoordinates(place.latitude, place.longitude)).length,
      ruralClustersWithoutCoordinates: filteredData.ruralClusters.filter((cluster) => !hasCoordinates(cluster.centroidLat, cluster.centroidLng)).length,
    }),
    [filteredData],
  );

  const visibleMarkerCount =
    (layers.adminAreaMarkers ? coordinateCounts.visibleAdminAreas : 0) +
    (layers.postcodes ? coordinateCounts.visiblePostcodes : 0) +
    (layers.addresses ? coordinateCounts.visibleAddresses : 0) +
    (layers.postcodeCandidates ? coordinateCounts.visibleCandidates : 0) +
    (layers.publicPlaces ? coordinateCounts.visiblePublicPlaces : 0) +
    (layers.ruralClusters ? coordinateCounts.visibleRuralClusters : 0) +
    (layers.specialPostcodeRequestPlaces ? coordinateCounts.visibleSpecialRequestPlaces : 0) +
    (layers.failedQualityAddresses ? coordinateCounts.visibleFailedQualityChecks : 0) +
    (layers.warningQualityAddresses ? coordinateCounts.visibleWarningQualityChecks : 0) +
    (layers.openReviewTasks ? coordinateCounts.visibleOpenReviewTasks : 0);

  async function copyCoordinates() {
    if (!selectedCoordinates) {
      return;
    }

    const text = `${selectedCoordinates.lat.toFixed(6)}, ${selectedCoordinates.lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage('Coordinates copied.');
    } catch {
      setCopyMessage(text);
    }
  }

  function createAddressHref() {
    if (!selectedCoordinates) {
      return '/addresses';
    }

    const params = new URLSearchParams({
      create: '1',
      lat: selectedCoordinates.lat.toFixed(6),
      lng: selectedCoordinates.lng.toFixed(6),
    });

    return `/addresses?${params.toString()}`;
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1>Map</h1>
          <p>Geographic view of Rwanda administrative boundaries, postcodes, and national addressing records.</p>
        </div>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {isLoading ? <LoadingState label="Loading map layers..." /> : null}
      {!isLoading &&
      !error &&
      data.adminAreaBoundaries.features.length +
        data.adminAreas.length +
        data.roads.length +
        data.postcodes.length +
        data.addresses.length +
        data.postcodeCandidates.length +
        data.addressQualityChecks.length +
        data.addressReviewTasks.length +
        data.publicPlaces.length +
        data.ruralClusters.length +
        data.specialPostcodeRequests.length +
        data.pilotAreas.length ===
        0 ? (
        <EmptyState title="No map data" message="Create admin areas, roads, postcodes, addresses, or candidates to see records on the map." />
      ) : null}

      {!isLoading && !error ? (
        <div className="map-layout">
          <section className="card map-panel">
            <label className="field" htmlFor="map-search">
              <span>Search map records</span>
              <input
                id="map-search"
                className="input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Postcode, admin area, address UID, landmark, building"
              />
            </label>

            <div className="map-controls">
              <label>
                <input
                  type="checkbox"
                  checked={layers.adminBoundaryPolygons}
                  onChange={(event) => setLayers({ ...layers, adminBoundaryPolygons: event.target.checked })}
                />{' '}
                Admin boundary polygons
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.adminAreaMarkers}
                  onChange={(event) => setLayers({ ...layers, adminAreaMarkers: event.target.checked })}
                />{' '}
                Admin area markers
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.roads}
                  onChange={(event) => setLayers({ ...layers, roads: event.target.checked })}
                />{' '}
                Roads
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.postcodes}
                  onChange={(event) => setLayers({ ...layers, postcodes: event.target.checked })}
                />{' '}
                Postcodes
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.addresses}
                  onChange={(event) => setLayers({ ...layers, addresses: event.target.checked })}
                />{' '}
                Addresses
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.postcodeCandidates}
                  onChange={(event) => setLayers({ ...layers, postcodeCandidates: event.target.checked })}
                />{' '}
                Postcode Candidates
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.publicPlaces}
                  onChange={(event) => setLayers({ ...layers, publicPlaces: event.target.checked })}
                />{' '}
                Public Places
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.ruralClusters}
                  onChange={(event) => setLayers({ ...layers, ruralClusters: event.target.checked })}
                />{' '}
                Rural Clusters
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.specialPostcodeRequestPlaces}
                  onChange={(event) => setLayers({ ...layers, specialPostcodeRequestPlaces: event.target.checked })}
                />{' '}
                Special postcode request places
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.failedQualityAddresses}
                  onChange={(event) => setLayers({ ...layers, failedQualityAddresses: event.target.checked })}
                />{' '}
                Addresses with failed checks
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.warningQualityAddresses}
                  onChange={(event) => setLayers({ ...layers, warningQualityAddresses: event.target.checked })}
                />{' '}
                Addresses with warnings
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.openReviewTasks}
                  onChange={(event) => setLayers({ ...layers, openReviewTasks: event.target.checked })}
                />{' '}
                Open review tasks
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={layers.pilotAreaLayer}
                  onChange={(event) => setLayers({ ...layers, pilotAreaLayer: event.target.checked })}
                />{' '}
                Pilot area layer
              </label>
            </div>

            <label className="field" htmlFor="pilot-area-filter">
              <span>Pilot area</span>
              <select
                id="pilot-area-filter"
                className="input"
                value={pilotFilter}
                onChange={(event) => {
                  setPilotFilter(event.target.value);
                  setLayers({ ...layers, pilotAreaLayer: Boolean(event.target.value) });
                }}
              >
                <option value="">No pilot selected</option>
                {data.pilotAreas.map((pilot) => (
                  <option key={pilot.id} value={pilot.id}>
                    {pilot.pilotKey} - {pilot.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field" htmlFor="candidate-status-filter">
              <span>Candidate status</span>
              <select
                id="candidate-status-filter"
                className="input"
                value={candidateStatusFilter}
                onChange={(event) => setCandidateStatusFilter(event.target.value)}
                disabled={!layers.postcodeCandidates}
              >
                <option value="">All candidate statuses</option>
                {['GENERATED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ADOPTED', 'CONFLICTING'].map((status) => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </label>

            <div className="map-stats">
              <strong>{visibleMarkerCount}</strong>
              <span>visible markers</span>
            </div>
            <p className="muted">
              {layers.adminBoundaryPolygons ? coordinateCounts.visibleBoundaries : 0} admin boundary polygons visible.
            </p>
            <p className="muted">{layers.roads ? coordinateCounts.visibleRoads : 0} road geometries visible.</p>
            <p className="muted">
              Quality overlays: {layers.failedQualityAddresses ? coordinateCounts.visibleFailedQualityChecks : 0} failed,{' '}
              {layers.warningQualityAddresses ? coordinateCounts.visibleWarningQualityChecks : 0} warnings,{' '}
              {layers.openReviewTasks ? coordinateCounts.visibleOpenReviewTasks : 0} open review tasks.
            </p>
            <p className="muted">
              Special places: {layers.publicPlaces ? coordinateCounts.visiblePublicPlaces : 0} public places,{' '}
              {layers.ruralClusters ? coordinateCounts.visibleRuralClusters : 0} rural clusters,{' '}
              {layers.specialPostcodeRequestPlaces ? coordinateCounts.visibleSpecialRequestPlaces : 0} special request places.
            </p>
            <p className="muted">
              Pilot overlay: {selectedPilot ? selectedPilot.name : 'none'}; {layers.pilotAreaLayer ? coordinateCounts.visiblePilotRoads : 0} pilot road geometries,{' '}
              {layers.pilotAreaLayer ? filteredData.pilotPostcodes.length : 0} pilot postcodes, {layers.pilotAreaLayer ? filteredData.pilotAddresses.length : 0} active addresses,{' '}
              {layers.pilotAreaLayer ? filteredData.pilotIssues.length : 0} issues, {layers.pilotAreaLayer ? filteredData.pilotConflicts.length : 0} open conflicts.
            </p>
            <p className="muted">
              Without coordinates: {coordinateCounts.adminAreasWithoutCoordinates} admin areas,{' '}
              {coordinateCounts.postcodesWithoutCoordinates} postcodes, {coordinateCounts.addressesWithoutCoordinates} addresses,{' '}
              {coordinateCounts.candidatesWithoutCoordinates} candidates, {coordinateCounts.publicPlacesWithoutCoordinates} public places,{' '}
              {coordinateCounts.ruralClustersWithoutCoordinates} rural clusters.
            </p>

            {selectedCoordinates ? (
              <div className="map-click-card">
                <strong>Selected coordinates</strong>
                <p>
                  {selectedCoordinates.lat.toFixed(6)}, {selectedCoordinates.lng.toFixed(6)}
                </p>
                <div className="button-row">
                  <PrimaryButton type="button" variant="secondary" onClick={copyCoordinates}>
                    Copy coordinates
                  </PrimaryButton>
                  <a className="button" href={createAddressHref()}>
                    Create address from this location
                  </a>
                </div>
                {copyMessage ? <p className="message">{copyMessage}</p> : null}
              </div>
            ) : (
              <p className="muted">Click the map to inspect coordinates and create an address from that location.</p>
            )}
          </section>

          <section className="card map-card">
            <DynamicMapCanvas
              adminAreas={filteredData.adminAreas}
              adminAreaBoundaries={filteredData.adminAreaBoundaries}
              roads={filteredData.roads}
              postcodes={filteredData.postcodes}
              addresses={filteredData.addresses}
              postcodeCandidates={filteredData.postcodeCandidates}
              publicPlaces={filteredData.publicPlaces}
              ruralClusters={filteredData.ruralClusters}
              specialPostcodeRequests={filteredData.specialPostcodeRequestPlaces}
              failedQualityChecks={filteredData.failedQualityChecks}
              warningQualityChecks={filteredData.warningQualityChecks}
              openReviewTasks={filteredData.openReviewTasks}
              pilotAreaBoundaries={filteredData.pilotBoundaries}
              pilotRoads={filteredData.pilotRoads}
              pilotPostcodes={filteredData.pilotPostcodes}
              pilotAddresses={filteredData.pilotAddresses}
              pilotIssues={filteredData.pilotIssues}
              pilotConflicts={filteredData.pilotConflicts}
              layers={layers}
              onMapClick={(coordinates) => {
                setCopyMessage('');
                setSelectedCoordinates(coordinates);
              }}
            />
          </section>
        </div>
      ) : null}
    </main>
  );
}
