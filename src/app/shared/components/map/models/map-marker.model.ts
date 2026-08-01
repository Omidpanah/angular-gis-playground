export interface MapMarker {
    id: string | number;
    lat: number;
    lng: number;
    title?: string;
    popup?: string;
    iconUrl?: string;
    iconSize?: [number, number];
    iconAnchor?: [number, number];
}