import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { LucideArrowRight } from '@lucide/angular';
import { Router, RouterLink } from '@angular/router';
import { VehiclesService } from '../services/vehicles.service';
import { CreateVehicleRequest, VehicleStatus } from '../models/vehicles.models';
import { LoadingSpinner } from '../../../../../shared/components/loading-spinner/loading-spinner';
import { VehicleLocationPicker } from '../components/vehicle-location-picker/vehicle-location-picker';
import { LocationPoint } from '../../../../../shared/components/location-picker/location-picker';

interface VehicleCreateFormModel {
  vehicleCode: string;
  plateNumber: string;
  organization: string;
  vehicleType: string;
  vehicleUsage: string;
  status: VehicleStatus;
  gpsSimNumber: string;
  position: {
    lat: number;
    lng: number;
  };
}

@Component({
  selector: 'app-vehicle-create',
  imports: [FormField, RouterLink, LucideArrowRight, LoadingSpinner, VehicleLocationPicker],
  templateUrl: './vehicle-create.html',
})
export class VehicleCreate {
  private vehiclesService = inject(VehiclesService);
  private router = inject(Router);

  loading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  selectedLocation = {
    lat: 35.6892,
    lng: 51.3890
  }

  statuses: { value: VehicleStatus; label: string }[] = [
    { value: 'active', label: 'فعال' },
    { value: 'inactive', label: 'غیرفعال' },
    { value: 'in_repair', label: 'در تعمیر' },
    { value: 'stopped', label: 'متوقف‌شده' },
  ];

  vehicleModel = signal<VehicleCreateFormModel>({
    vehicleCode: '',
    plateNumber: '',
    organization: '',
    vehicleType: '',
    vehicleUsage: '',
    status: 'active',
    gpsSimNumber: '',
    position: this.selectedLocation,
  });

  mapCenter = computed<LocationPoint>(() => this.vehicleModel().position);

  vehicleForm = form(this.vehicleModel, (schemaPath) => {
    required(schemaPath.vehicleCode, { message: 'کد خودرو الزامی است!' });
    required(schemaPath.plateNumber, { message: 'شماره پلاک الزامی است!' });
    required(schemaPath.organization, { message: 'نام سازمان الزامی است!' });
    required(schemaPath.vehicleType, { message: 'نوع خودرو الزامی است!' });
    required(schemaPath.vehicleUsage, { message: 'کاربری خودرو الزامی است!' });
    required(schemaPath.status, { message: 'وضعیت خودرو الزامی است!' });
    required(schemaPath.position.lat, { message: 'عرض جغرافیایی الزامی است!' });
    required(schemaPath.position.lng, { message: 'طول جغرافیایی الزامی است!' });
  });

  onLocationSelected(location: LocationPoint) {
    this.vehicleModel.update(model => ({
      ...model,
      position: location,
    }));
  }

  onSubmit(event: Event): void {
    event.preventDefault();

    if (this.vehicleForm().invalid()) {
      this.vehicleForm().markAsTouched();
      return;
    }

    const model = this.vehicleModel();
    const payload: CreateVehicleRequest = {
      vehicleCode: model.vehicleCode,
      plateNumber: model.plateNumber,
      organization: model.organization,
      vehicleType: model.vehicleType,
      vehicleUsage: model.vehicleUsage,
      status: model.status,
      position: model.position,
    };

    if (model.gpsSimNumber) {
      payload.gpsSimNumber = model.gpsSimNumber;
    }

    this.errorMessage.set(null);
    this.loading.set(true);

    this.vehiclesService.createVehicle(payload).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/vehicles']);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.errorMessage.set(err.message);
      },
    });
  }
}
