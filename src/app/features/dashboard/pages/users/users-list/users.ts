import { Component, computed, inject, signal } from '@angular/core';
import {
  LucidePlus,
  LucideSearch,
  LucideX,
  LucideCircleCheck,
  LucideCircleX,
  LucideEllipsisVertical,
  LucidePencil,
  LucideTrash,
} from '@lucide/angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal, toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, of, skip, switchMap, tap } from 'rxjs';
import { UsersService } from '../services/users.service';
import { LoadingSpinner } from '../../../../../shared/components/loading-spinner/loading-spinner';
import { Pagination } from '../../../../../shared/components/pagination/pagination';
import { AppUser } from '../../../../../core/auth/models/auth.models';
import { AuthService } from '../../../../../core/auth/services/auth.service';
import { PersianDatePipe } from '../../../../../shared/pipes/persian-date.pipe';


const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 5;
const SEARCH_DEBOUNCE_MS = 400;

@Component({
  selector: 'app-users',
  imports: [
    LucideSearch,
    LucideX,
    LucidePlus,
    LucidePencil,
    LucideTrash,
    LucideEllipsisVertical,
    LucideCircleCheck,
    LucideCircleX,
    LoadingSpinner,
    Pagination,
    PersianDatePipe,
    RouterLink
  ],
  templateUrl: './users.html',
})
export class Users {
  private usersService = inject(UsersService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly users = signal<AppUser[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly userToDelete = signal<AppUser | null>(null);
  readonly deleting = signal(false);
  readonly deleteErrorMessage = signal<string | null>(null);

  readonly currentUserId = computed(() => this.authService.user()?.id ?? null);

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
          this.usersService
            .getUsers({
              page: query.page,
              limit: query.limit,
              search: query.search || undefined,
              sort: 'fullName',
              order: 'asc',
            })
            .pipe(
              catchError((err: Error) => {
                this.errorMessage.set(err.message);
                return of({ users: [], total: 0 });
              }),
            ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ users, total }) => {
        this.users.set(users);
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

  askDelete(user: AppUser): void {
    if (this.isSelf(user)) return;
    this.deleteErrorMessage.set(null);
    this.userToDelete.set(user);
  }

  cancelDelete(): void {
    if (this.deleting()) return;
    this.userToDelete.set(null);
    this.deleteErrorMessage.set(null);
  }

  confirmDelete(): void {
    const user = this.userToDelete();
    if (!user || this.deleting()) return;

    this.deleting.set(true);
    this.deleteErrorMessage.set(null);

    this.usersService.deleteUser(user.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.userToDelete.set(null);
        this.afterDelete();
      },
      error: (err: Error) => {
        this.deleting.set(false);
        this.deleteErrorMessage.set(err.message);
      },
    });
  }

  isSelf(user: AppUser): boolean {
    return this.currentUserId() === user.id;
  }

  private afterDelete(): void {
    const isLastItemOnPage = this.users().length === 1;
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
