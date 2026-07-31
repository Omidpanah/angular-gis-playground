import { Component, computed, inject, signal } from '@angular/core';
import {
  LucidePlus,
  LucideSearch,
  LucideX,
  LucideEllipsisVertical,
  LucidePencil,
  LucideTrash,
} from '@lucide/angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal, toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, of, skip, switchMap, tap } from 'rxjs';
import { VehiclesService } from '../services/vehicles.service';
import { LoadingSpinner } from '../../../../../shared/components/loading-spinner/loading-spinner';
import { Pagination } from '../../../../../shared/components/pagination/pagination';
import { Vehicle } from '../models/vehicles.models';
import { PersianDatePipe } from '../../../../../shared/pipes/persian-date.pipe';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 5;
const SEARCH_DEBOUNCE_MS = 400;

@Component({
  selector: 'app-vehicles-list',
  imports: [
    LucideSearch,
    LucideX,
    LucidePlus,
    LucidePencil,
    LucideTrash,
    LucideEllipsisVertical,
    LoadingSpinner,
    Pagination,
    PersianDatePipe,
    RouterLink
  ],
  templateUrl: './vehicles-list.html',
})
export class VehiclesList {
  private vehiclesService = inject(VehiclesService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly vehicles = signal<Vehicle[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly vehicleToDelete = signal<Vehicle | null>(null);
  readonly deleting = signal(false);
  readonly deleteErrorMessage = signal<string | null>(null);

  private readonly reloadTrigger = signal(0);

  readonly searchTerm = signal(this.route.snapshot.queryParamMap.get('search') ?? '');

  private readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly page = computed(() => this.readNumberParam('page', DEFAULT_PAGE));
  readonly limit = computed(() => this.readNumberParam('limit', DEFAULT_LIMIT));
  readonly search = computed(() => (this.queryParams().get('search') ?? '').trim());

  readonly rangeStart = computed(() => (this.page() - 1) * this.limit() + 1);

  private readonly listQuery = computed(() => ({
    page: this.page(),
    limit: this.limit(),
    search: this.search(),
    reload: this.reloadTrigger(),
  }));

  constructor() {
    toObservable(this.listQuery)
      .pipe(
        distinctUntilChanged(
          (a, b) =>
            a.page === b.page &&
            a.limit === b.limit &&
            a.search === b.search &&
            a.reload === b.reload,
        ),

        tap(() => {
          this.loading.set(true);
          this.errorMessage.set(null);
        }),
        switchMap((query) =>
          this.vehiclesService
            .getVehicles({
              page: query.page,
              limit: query.limit,
              search: query.search || undefined,
              sort: 'vehicleCode',
              order: 'asc',
            })
            .pipe(
              catchError((err: Error) => {
                this.errorMessage.set(err.message);
                return of({ vehicles: [], total: 0 });
              }),
            ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ vehicles, total }) => {
        this.vehicles.set(vehicles);
        this.total.set(total);
        this.loading.set(false);
      });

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

  onPageChange(page: number): void {
    this.updateQueryParams({ page });
  }

  askDelete(vehicle: Vehicle): void {
    this.deleteErrorMessage.set(null);
    this.vehicleToDelete.set(vehicle);
  }

  cancelDelete(): void {
    if (this.deleting()) return;
    this.vehicleToDelete.set(null);
    this.deleteErrorMessage.set(null);
  }

  confirmDelete(): void {
    const vehicle = this.vehicleToDelete();
    if (!vehicle || this.deleting()) return;

    this.deleting.set(true);
    this.deleteErrorMessage.set(null);

    this.vehiclesService.deleteVehicle(vehicle.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.vehicleToDelete.set(null);
        this.afterDelete();
      },
      error: (err: Error) => {
        this.deleting.set(false);
        this.deleteErrorMessage.set(err.message);
      },
    });
  }

  getStatusLabel(status: string): string {
    const statusMap: Record<string, string> = {
      active: 'فعال',
      inactive: 'غیرفعال',
      in_repair: 'در تعمیر',
      stopped: 'متوقف‌شده',
    };
    return statusMap[status] || status;
  }

  getStatusClass(status: string): string {
    const statusClassMap: Record<string, string> = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-gray-100 text-gray-800',
      in_repair: 'bg-yellow-100 text-yellow-800',
      stopped: 'bg-red-100 text-red-800',
    };
    return statusClassMap[status] || 'bg-gray-100 text-gray-800';
  }

  private afterDelete(): void {
    const isLastItemOnPage = this.vehicles().length === 1;
    const currentPage = this.page();

    if (isLastItemOnPage && currentPage > DEFAULT_PAGE) {
      this.updateQueryParams({ page: currentPage - 1 });
      return;
    }

    this.reloadTrigger.update((value) => value + 1);
  }

  onLimitChange(limit: number): void {
    this.updateQueryParams({ page: DEFAULT_PAGE, limit });
  }

  private applySearch(term: string): void {
    if (term === this.search()) return;
    this.updateQueryParams({ page: DEFAULT_PAGE, search: term });
  }

  private updateQueryParams(params: { page: number; limit?: number; search?: string }): void {
    const queryParams: Record<string, string | number | null> = {
      page: params.page === DEFAULT_PAGE ? null : params.page,
    };

    if (params.limit !== undefined) {
      queryParams['limit'] = params.limit === DEFAULT_LIMIT ? null : params.limit;
    }

    if (params.search !== undefined) {
      queryParams['search'] = params.search === '' ? null : params.search;
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }

  private readNumberParam(key: string, fallback: number): number {
    const value = Number(this.queryParams().get(key));
    return Number.isInteger(value) && value > 0 ? value : fallback;
  }
}
