import {
    AfterViewInit,
    Component,
    ElementRef,
    ViewChild,
    output,
    input,
    effect
} from '@angular/core';

import * as L from 'leaflet';
import { fixLeafletIcons } from '../map/leaflet-icon-fix';

fixLeafletIcons();

export interface LocationPoint {
    lat: number;
    lng: number;
}

@Component({
    selector: 'app-location-picker',
    standalone: true,
    templateUrl: './location-picker.html',
    styleUrl: './location-picker.css'
})
export class LocationPicker implements AfterViewInit {
    @ViewChild('map')
    mapElement!: ElementRef<HTMLDivElement>;

    center = input<LocationPoint>({
        lat: 35.6892,
        lng: 51.3890
    });

    locationChange = output<LocationPoint>();

    private map!: L.Map;

    constructor() {
        effect(() => {
            const center = this.center();

            if (!this.map) return;

            const current = this.map.getCenter();

            if (
                Math.abs(current.lat - center.lat) < 1e-7 &&
                Math.abs(current.lng - center.lng) < 1e-7
            ) return;

            this.map.setView(
                [center.lat, center.lng],
                this.map.getZoom()
            );
        });
    }

    ngAfterViewInit() {
        const initial = this.center();

        this.map = L.map(
            this.mapElement.nativeElement,
            {
                zoomControl: true
            }
        )
            .setView(
                [
                    initial.lat,
                    initial.lng
                ],
                15
            );

        L.tileLayer(
            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            {
                attribution:
                    '&copy; OpenStreetMap'
            }
        )
            .addTo(this.map);

        this.map.on(
            'moveend',
            () => {

                const center =
                    this.map.getCenter();


                this.locationChange.emit({
                    lat: center.lat,
                    lng: center.lng
                });
            }
        );
    }
}