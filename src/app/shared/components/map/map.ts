import {
  AfterViewInit,
  Component,
  effect,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

import * as L from 'leaflet';
import { MapMarker } from './models/map-marker.model';
import { fixLeafletIcons } from './leaflet-icon-fix';

fixLeafletIcons();

@Component({
  selector: 'app-leaflet-map',
  templateUrl: './map.html',
})
export class LeafletMap implements AfterViewInit {

  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('map');

  readonly markers = input<MapMarker[]>([]);
  readonly center = input<[number, number]>([35.6892, 51.3890]);
  readonly zoom = input<number>(12);
  readonly autoFitBounds = input<boolean>(false);

  readonly markerClick = output<MapMarker>();

  private map!: L.Map;
  private markerLayer = L.layerGroup();

  constructor() {
    effect(() => {
      const currentMarkers = this.markers();

      if (this.map) {
        this.renderMarkers(currentMarkers);
      }
    });

    effect(() => {
      const currentCenter = this.center();
      const currentZoom = this.zoom();

      if (this.map) {
        this.map.setView(currentCenter, currentZoom);
      }
    });
  }

  ngAfterViewInit(): void {
    this.map = L.map(
      this.mapElement().nativeElement
    ).setView(
      this.center(),
      this.zoom()
    );

    L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
    ).addTo(this.map);

    this.map.zoomControl.remove()

    L.control.zoom({
      position: 'bottomleft',
    }).addTo(this.map)

    this.markerLayer.addTo(this.map);

    this.renderMarkers(this.markers());
  }

  private renderMarkers(markers: MapMarker[]): void {
    this.markerLayer.clearLayers();

    markers.forEach(marker => {
      const leafletMarker = L.marker(
        [marker.lat, marker.lng],
        {
          icon: this.buildIcon(marker)
        }
      );

      if (marker.popup) {
        leafletMarker.bindPopup(marker.popup);
      }

      leafletMarker.on('click', () => {
        this.markerClick.emit(marker);
      });

      leafletMarker.addTo(
        this.markerLayer
      );
    });

    if (this.autoFitBounds() && markers.length) {
      const bounds = L.latLngBounds(
        markers.map(m => [
          m.lat,
          m.lng
        ])
      );
      this.map.fitBounds(bounds);
    }
  }

  private buildIcon(marker: MapMarker): L.Icon | L.Icon.Default {
    if (marker.iconUrl) {
      return L.icon({
        iconUrl: marker.iconUrl,
        iconSize: marker.iconSize ?? [32, 32],
        iconAnchor: marker.iconAnchor ?? [16, 32],
        popupAnchor: [0, -32]
      });
    }

    return new L.Icon.Default();
  }
}