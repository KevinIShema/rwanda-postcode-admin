declare module 'leaflet' {
  export type LatLngExpression = [number, number] | { lat: number; lng: number };
  export type LatLngBoundsExpression = LatLngExpression[];

  export type FitBoundsOptions = Record<string, unknown>;

  export type LeafletEvent = {
    type: string;
    target: unknown;
  };

  export type LeafletMouseEvent = LeafletEvent & {
    latlng: {
      lat: number;
      lng: number;
    };
  };

  export type LeafletEventHandlerFn = (event: LeafletEvent) => void;
  export type LeafletMouseEventHandlerFn = (event: LeafletMouseEvent) => void;
  export type LeafletEventHandlerFnMap = {
    click?: LeafletMouseEventHandlerFn;
    [event: string]: LeafletEventHandlerFn | LeafletMouseEventHandlerFn | undefined;
  };

  export type MapOptions = {
    center?: LatLngExpression;
    zoom?: number;
    minZoom?: number;
    maxZoom?: number;
    scrollWheelZoom?: boolean;
  };

  export class Map {
    setView(center: LatLngExpression, zoom?: number): this;
  }

  export type DivIconOptions = {
    className?: string;
    html?: string;
    iconSize?: [number, number];
    iconAnchor?: [number, number];
    popupAnchor?: [number, number];
  };

  export class DivIcon {
    constructor(options?: DivIconOptions);
  }

  export function divIcon(options?: DivIconOptions): DivIcon;

  export type MarkerOptions = {
    icon?: DivIcon;
  };

  export class Marker<T = unknown> {
    constructor(latlng: LatLngExpression, options?: MarkerOptions);
  }

  export type TileLayerOptions = {
    attribution?: string;
  };

  export class TileLayer {
    constructor(urlTemplate: string, options?: TileLayerOptions);
  }

  const L: {
    divIcon: typeof divIcon;
    DivIcon: typeof DivIcon;
    Map: typeof Map;
    Marker: typeof Marker;
    TileLayer: typeof TileLayer;
  };

  export default L;
}
