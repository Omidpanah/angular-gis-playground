import { Component, computed, inject, signal } from '@angular/core';
import { LeafletMap } from '../../../../shared/components/map/map';
import { MapMarker } from '../../../../shared/components/map/models/map-marker.model';
import { getVehicleIcon, VEHICLE_ICONS } from '../../../../shared/components/map/constants/vehicle-icons';

import { LucideChevronLeft, LucideChevronRight, LucideChevronsRight, LucideFunnel, LucideRefreshCw, LucideX } from '@lucide/angular';
import { VehiclesService } from '../vehicles/services/vehicles.service';
import { OrganizationsService } from '../vehicles/services/organizations.service';
import { Organization, Vehicle, VehicleStatus } from '../vehicles/models/vehicles.models';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, skip, switchMap, tap } from 'rxjs';
import { NgClass } from '@angular/common';

const SEARCH_DEBOUNCE_MS = 400;

const STATUS_LABELS: Record<VehicleStatus, string> = {
  active: 'در حال حرکت',
  inactive: 'غیرفعال',
  in_repair: 'در تعمیر',
  stopped: 'متوقف‌شده',
};

const STATUS_OPTIONS: ReadonlyArray<{ value: VehicleStatus; label: string }> = (
  Object.keys(STATUS_LABELS) as VehicleStatus[]
).map((value) => ({ value, label: STATUS_LABELS[value] }));

const STATUS_STYLES: Record<VehicleStatus, { badge: string; dot: string; avatar: string }> = {
  active: {
    badge: 'bg-green-100 text-primary',
    dot: 'bg-green-500',
    avatar: 'bg-green-100 border-primary',
  },
  inactive: {
    badge: 'bg-gray-100 text-gray-600',
    dot: 'bg-gray-400',
    avatar: 'bg-gray-100 border-gray-400',
  },
  in_repair: {
    badge: 'bg-yellow-100 text-yellow-700',
    dot: 'bg-yellow-500',
    avatar: 'bg-yellow-100 border-yellow-500',
  },
  stopped: {
    badge: 'bg-red-100 text-red-600',
    dot: 'bg-red-500',
    avatar: 'bg-red-100 border-red-500',
  },
};

@Component({
  selector: 'app-fleet-tracking',
  imports: [LeafletMap, LucideRefreshCw, LucideChevronLeft, LucideChevronRight, LucideChevronsRight, LucideFunnel, LucideX, NgClass],
  templateUrl: './fleet-tracking.html',
})
export class FleetTracking {
  readonly vehiclesService = inject(VehiclesService);
  private organizationsService = inject(OrganizationsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly vehicles = signal<Vehicle[]>([]);
  readonly organizations = signal<Organization[]>([]);
  readonly mapCenter = signal<[number, number]>([35.6892, 51.3890]);
  readonly mapZoom = signal<number>(12);
  readonly autoFitBounds = signal<boolean>(true);
  readonly selectedMarker = signal<number | undefined>(undefined)
  readonly showFilters = signal<boolean>(true);
  readonly loading = signal<boolean>(false)
  readonly total = signal<number>(0)
  readonly errorMessage = signal<string | null>(null);

  readonly statusOptions = STATUS_OPTIONS;

  readonly statusFilter = signal<VehicleStatus | null>(null);

  readonly searchTerm = signal(this.route.snapshot.queryParamMap.get('search') ?? '');

  private readonly reloadTrigger = signal(0);

  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly search = computed(() => (this.queryParams().get('search') ?? '').trim());
  readonly organization = computed(() => (this.queryParams().get('organization') ?? '').trim());

  private readonly listQuery = computed(() => ({
    search: this.search(),
    organization: this.organization(),
    reload: this.reloadTrigger(),
  }));

  constructor() {
    this.organizationsService
      .getOrganizations()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (organizations) => this.organizations.set(organizations),
        error: () => this.organizations.set([]),
      });

    toObservable(this.listQuery).pipe(
      distinctUntilChanged(
        (a, b) =>
          a.search === b.search &&
          a.organization === b.organization &&
          a.reload === b.reload,
      ),
      tap(() => {
        this.loading.set(true);
        this.errorMessage.set(null);
      }),
      switchMap((query) => this.vehiclesService
        .getVehicles({
          search: query.search || undefined,
          organization: query.organization || undefined,
        })
        .pipe(
          catchError((err: Error) => {
            this.errorMessage.set(err.message);
            return of({ vehicles: [], total: 0 });
          }),
        ),
      ),
      takeUntilDestroyed()
    ).subscribe(({ vehicles, total }) => {
      this.vehicles.set(vehicles);
      this.total.set(total);
      this.loading.set(false);
      this.dropSelectionIfMissing(vehicles);
    })

    toObservable(this.searchTerm)
      .pipe(
        skip(1),
        map((term) => term.trim()),
        debounceTime(SEARCH_DEBOUNCE_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((term) => this.applySearch(term));
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.setStatusFilter(value === '' ? null : (value as VehicleStatus));
  }

  onOrganizationChange(event: Event): void {
    this.updateQueryParams({ organization: (event.target as HTMLSelectElement).value });
  }

  refresh(): void {
    this.reloadTrigger.update((value) => value + 1);
  }

  toggleShowFilter() {
    this.showFilters.update(prev => !prev)
  }

  deleteSelectedMarker() {
    this.selectedMarker.set(undefined)
    this.mapZoom.set(16);
    this.autoFitBounds.set(true)
  }

  readonly vehicleIcons = VEHICLE_ICONS;

  onMarkerClick(marker: MapMarker): void {
    this.selectedMarker.set(Number(marker.id))
    this.showFilters.set(true);
    this.mapCenter.set([marker.lat, marker.lng]);
    this.mapZoom.set(20);
    this.autoFitBounds.set(false);
  }

  onVehicleSelect(vehicle: Vehicle): void {
    this.selectedMarker.set(vehicle.id);

    if (vehicle.position?.lat != null && vehicle.position?.lng != null) {
      this.mapCenter.set([vehicle.position.lat, vehicle.position.lng]);
      this.mapZoom.set(20);
      this.autoFitBounds.set(false);
    }
  }

  toggleStatusFilter(status: VehicleStatus): void {
    this.setStatusFilter(this.statusFilter() === status ? null : status);
  }

  clearStatusFilter(): void {
    this.setStatusFilter(null);
  }

  private setStatusFilter(status: VehicleStatus | null): void {
    this.statusFilter.set(status);
    this.selectedMarker.set(undefined);
    this.autoFitBounds.set(true);
  }

  readonly filteredVehicles = computed<Vehicle[]>(() => {
    const status = this.statusFilter();
    const vehicles = this.vehicles();
    return status === null ? vehicles : vehicles.filter(vehicle => vehicle.status === status);
  });

  readonly markers = computed<MapMarker[]>(() =>
    this.filteredVehicles()
      .filter(vehicle => vehicle.position?.lat != null && vehicle.position?.lng != null)
      .map(vehicle => ({
        id: vehicle.id,
        lat: vehicle.position.lat,
        lng: vehicle.position.lng,
        title: vehicle.vehicleCode,
        popup: `${vehicle.vehicleCode} - پلاک ${vehicle.plateNumber}`,
        ...getVehicleIcon(vehicle.vehicleType)
      }))
  );

  readonly selectedVehicle = computed<Vehicle | undefined>(() => {
    const id = this.selectedMarker();
    return id == null ? undefined : this.vehicles().find(vehicle => vehicle.id === id);
  });

  readonly statusCounts = computed(() => {
    const vehicles = this.vehicles();
    return {
      active: vehicles.filter(v => v.status === 'active').length,
      inactive: vehicles.filter(v => v.status === 'inactive').length,
      inRepair: vehicles.filter(v => v.status === 'in_repair').length,
      stopped: vehicles.filter(v => v.status === 'stopped').length,
    };
  });

  getStatusLabel(status: VehicleStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  getStatusBadgeClass(status: VehicleStatus): string {
    return (STATUS_STYLES[status] ?? STATUS_STYLES.inactive).badge;
  }

  getStatusDotClass(status: VehicleStatus): string {
    return (STATUS_STYLES[status] ?? STATUS_STYLES.inactive).dot;
  }

  getStatusAvatarClass(status: VehicleStatus): string {
    return (STATUS_STYLES[status] ?? STATUS_STYLES.inactive).avatar;
  }

  getVehicleIconUrl(vehicleType: string): string | undefined {
    return getVehicleIcon(vehicleType).iconUrl;
  }

  private dropSelectionIfMissing(vehicles: Vehicle[]): void {
    const id = this.selectedMarker();
    if (id != null && !vehicles.some(vehicle => vehicle.id === id)) {
      this.selectedMarker.set(undefined);
      this.autoFitBounds.set(true);
    }
  }

  private applySearch(term: string): void {
    if (term === this.search()) return;
    this.updateQueryParams({ search: term });
  }

  private updateQueryParams(params: { search?: string; organization?: string }): void {
    const queryParams: Record<string, string | null> = {};

    if (params.search !== undefined) {
      queryParams['search'] = params.search === '' ? null : params.search;
    }

    if (params.organization !== undefined) {
      queryParams['organization'] = params.organization === '' ? null : params.organization;
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
