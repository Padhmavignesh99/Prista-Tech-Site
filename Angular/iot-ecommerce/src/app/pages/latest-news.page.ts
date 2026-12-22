import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { catchError, finalize, of, Subscription, switchMap, timer } from 'rxjs';
import { ApiService } from '../core/api.service';
import { NewsItem } from '../core/models';

type NewsRegion = 'world' | 'india';

@Component({
  selector: 'app-latest-news-page',
  templateUrl: './latest-news.page.html',
  styleUrl: './latest-news.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LatestNewsPageComponent implements OnDestroy {
  private readonly api = inject(ApiService);
  private refreshSubscription?: Subscription;
  private readonly refreshEveryMs = 24 * 60 * 60 * 1000;

  readonly region = signal<NewsRegion>('world');
  readonly news = signal<NewsItem[]>([]);
  readonly loading = signal(true);
  readonly refreshing = signal(false);
  readonly error = signal('');
  readonly lastUpdated = signal<Date | null>(null);
  readonly currentPage = signal(1);
  readonly activeHighlight = signal(0);
  readonly pageSize = 6;
  readonly regionTitle = computed(() => this.region() === 'world' ? 'World' : 'India');
  readonly highlights = computed(() => this.news().slice(0, 3));
  readonly feedNews = computed(() => this.news().slice(3));
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.feedNews().length / this.pageSize)));
  readonly pagedNews = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.feedNews().slice(start, start + this.pageSize);
  });

  constructor() { this.startAutomaticRefresh(); }

  ngOnDestroy(): void { this.refreshSubscription?.unsubscribe(); }

  selectRegion(value: NewsRegion): void { if (value !== this.region()) { this.region.set(value); this.currentPage.set(1); this.activeHighlight.set(0); this.startAutomaticRefresh(); } }
  refreshNow(): void { this.startAutomaticRefresh(true); }
  previousHighlight(): void { const count = this.highlights().length; if (count) this.activeHighlight.update(index => (index - 1 + count) % count); }
  nextHighlight(): void { const count = this.highlights().length; if (count) this.activeHighlight.update(index => (index + 1) % count); }
  selectHighlight(index: number): void { if (index >= 0 && index < this.highlights().length) this.activeHighlight.set(index); }
  goToPage(page: number): void { if (page >= 1 && page <= this.totalPages()) { this.currentPage.set(page); document.querySelector('.feed-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }

  formatDay(value: string): string { return this.validDate(value)?.toLocaleDateString('en-IN', { weekday: 'long' }) ?? 'Recent'; }
  formatDate(value: string): string { return this.validDate(value)?.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) ?? 'Date unavailable'; }
  formatTime(value: string): string { return this.validDate(value)?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) ?? '';
  }
  updatedLabel(): string {
    const value = this.lastUpdated();
    return value ? value.toLocaleString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Waiting for live update';
  }

  private startAutomaticRefresh(manual = false): void {
    this.refreshSubscription?.unsubscribe();
    this.loading.set(this.news().length === 0);
    this.refreshing.set(manual || this.news().length > 0);
    this.error.set('');
    this.refreshSubscription = timer(0, this.refreshEveryMs).pipe(
      switchMap(() => this.api.getLatestNews(this.region()).pipe(
        catchError(() => {
          this.error.set('Live news is temporarily unavailable. Please try again shortly.');
          return of([] as NewsItem[]);
        }),
        finalize(() => { this.loading.set(false); this.refreshing.set(false); })
      ))
    ).subscribe((items) => {
      const articles = items.filter(item => {
        try {
          const url = new URL(item.url);
          return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
        } catch { return false; }
      });
      this.news.set(articles.sort((a, b) => new Date(b.publishedAtUtc).getTime() - new Date(a.publishedAtUtc).getTime()));
      this.currentPage.set(1);
      this.activeHighlight.set(0);
      this.lastUpdated.set(new Date());
      this.loading.set(false);
      this.refreshing.set(false);
    });
  }

  private validDate(value: string): Date | null {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
}
