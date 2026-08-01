import { Component, input, output } from '@angular/core';
import { LocationPicker, LocationPoint } from '../../../../../../shared/components/location-picker/location-picker';

@Component({
  selector: 'app-vehicle-location-picker',
  imports: [LocationPicker],
  templateUrl: './vehicle-location-picker.html',
})
export class VehicleLocationPicker {

  center = input<LocationPoint>({
    lat: 35.6892,
    lng: 51.3890,
  });

  selectedLocation = output<LocationPoint>();

  onLocationChange(location: LocationPoint) {
    this.selectedLocation.emit(location);
  }
}
