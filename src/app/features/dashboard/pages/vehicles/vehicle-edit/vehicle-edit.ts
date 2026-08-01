import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { LucideArrowRight } from '@lucide/angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toObservable, toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';
import { VehiclesService } from '../services/vehicles.service';
import { UpdateVehicleRequest, Vehicle, VehicleStatus } from '../models/vehicles.models';
import { LoadingSpinner } from '../../../../../shared/components/loading-spinner/loading-spinner';
import { VehicleLocationPicker } from '../components/vehicle-location-picker/vehicle-location-picker';
import { LocationPoint } from '../../../../../shared/components/location-picker/location-picker';

interface VehicleEditFormModel {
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
  selector: 'app-vehicle-edit',
  imports: [FormField, RouterLink, LucideArrowRight, LoadingSpinner, VehicleLocationPicker],
  templateUrl: './vehicle-edit.html',
})
export class VehicleEdit {
  private vehiclesService = inject(VehiclesService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  loading = signal<boolean>(false);
  loadingVehicle = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  loadErrorMessage = signal<string | null>(null);
  vehicle = signal<Vehicle | null>(null);

  selectedLocation = {
    lat: 35.6892,
    lng: 51.3890
  }

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly vehicleId = computed(() => Number(this.params().get('id')));

  statuses: { value: VehicleStatus; label: string }[] = [
    { value: 'active', label: 'فعال' },
    { value: 'inactive', label: 'غیرفعال' },
    { value: 'in_repair', label: 'در تعمیر' },
    { value: 'stopped', label: 'متوقف‌شده' },
  ];

  vehicleModel = signal<VehicleEditFormModel>({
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

  constructor() {
    toObservable(this.vehicleId)
      .pipe(
        tap(() => {
          this.loadingVehicle.set(true);
          this.loadErrorMessage.set(null);
        }),
        switchMap((id) =>
          this.vehiclesService.getVehicleById(id).pipe(
            catchError((err: Error) => {
              this.loadErrorMessage.set(err.message);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((vehicle) => {
        this.loadingVehicle.set(false);
        this.vehicle.set(vehicle);

        if (!vehicle) return;

        this.vehicleModel.set({
          vehicleCode: vehicle.vehicleCode,
          plateNumber: vehicle.plateNumber,
          organization: vehicle.organization,
          vehicleType: vehicle.vehicleType,
          vehicleUsage: vehicle.vehicleUsage,
          status: vehicle.status,
          gpsSimNumber: vehicle.gpsSimNumber || '',
          position: vehicle.position,
        });
      });
  }

  onSubmit(event: Event): void {
    event.preventDefault();

    if (this.vehicleForm().invalid()) {
      this.vehicleForm().markAsTouched();
      return;
    }

    const model = this.vehicleModel();
    const payload: UpdateVehicleRequest = {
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

    this.vehiclesService.updateVehicle(this.vehicleId(), payload).subscribe({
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
