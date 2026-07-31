import { Component, computed, ElementRef, input, output, viewChild } from '@angular/core';
import { LucideChevronDown, LucideChevronLeft, LucideChevronRight } from '@lucide/angular';

export type PaginationItem = number | typeof PAGINATION_ELLIPSIS;

export const PAGINATION_ELLIPSIS = '...';

export const DEFAULT_LIMIT_OPTIONS: readonly number[] = [5, 10, 20, 50];

@Component({
  selector: 'app-pagination',
  imports: [LucideChevronLeft, LucideChevronRight, LucideChevronDown],
  templateUrl: './pagination.html',
})
export class Pagination {
  readonly page = input.required<number>();

  readonly total = input.required<number>();

  readonly limit = input<number>(10);

  readonly disabled = input<boolean>(false);

  readonly maxVisible = input<number>(5);

  readonly showSummary = input<boolean>(true);

  readonly limitOptions = input<readonly number[]>(DEFAULT_LIMIT_OPTIONS);

  readonly showLimitSelector = input<boolean>(true);

  readonly pageChange = output<number>();

  readonly limitChange = output<number>();

  protected readonly ellipsis = PAGINATION_ELLIPSIS;

  private readonly limitTrigger = viewChild<ElementRef<HTMLElement>>('limitTrigger');

  readonly totalPages = computed(() =>
    Math.max(Math.ceil(this.total() / Math.max(this.limit(), 1)), 1)
  );

  readonly rangeStart = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.limit() + 1));

  readonly rangeEnd = computed(() => Math.min(this.page() * this.limit(), this.total()));

  readonly hasPrevPage = computed(() => this.page() > 1);
  readonly hasNextPage = computed(() => this.page() < this.totalPages());

  readonly visiblePages = computed<PaginationItem[]>(() => {
    const totalPages = this.totalPages();
    const current = this.page();
    const maxVisible = Math.max(this.maxVisible(), 3);

    if (totalPages <= maxVisible) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const middleCount = maxVisible - 2;
    const half = Math.floor(middleCount / 2);

    let start = current - half;
    let end = current + half;

    if (start < 2) {
      start = 2;
      end = start + middleCount - 1;
    }

    if (end > totalPages - 1) {
      end = totalPages - 1;
      start = end - middleCount + 1;
    }

    const pages: PaginationItem[] = [1];

    if (start > 2) pages.push(PAGINATION_ELLIPSIS);
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push(PAGINATION_ELLIPSIS);

    pages.push(totalPages);

    return pages;
  });

  goToPage(page: PaginationItem): void {
    if (page === PAGINATION_ELLIPSIS || this.disabled()) return;
    if (page < 1 || page > this.totalPages() || page === this.page()) return;

    this.pageChange.emit(page);
  }

  nextPage(): void {
    if (this.hasNextPage()) this.goToPage(this.page() + 1);
  }

  prevPage(): void {
    if (this.hasPrevPage()) this.goToPage(this.page() - 1);
  }

  selectLimit(limit: number): void {
    this.closeLimitDropdown();

    if (this.disabled() || limit < 1 || limit === this.limit()) return;

    this.limitChange.emit(limit);
  }

  private closeLimitDropdown(): void {
    this.limitTrigger()?.nativeElement.blur();
  }
}
