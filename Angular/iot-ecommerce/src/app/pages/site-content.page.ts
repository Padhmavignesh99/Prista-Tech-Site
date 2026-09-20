import { ManagedPageContentComponent } from '../shared/managed-page-content.component';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SiteContentEntry, SiteContentPage, SiteContentTrack } from '../core/models';

@Component({
  selector: 'app-site-content-page',
  imports: [ManagedPageContentComponent, RouterLink],
  templateUrl: './site-content.page.html',
  styleUrl: './site-content.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SiteContentPageComponent {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly contentPath = signal('');
  readonly page = signal<SiteContentPage | null>(null);
  readonly selectedTrack = signal<SiteContentTrack>('hardware');
  // The category dialog has been retired; categories are shown inline instead.
  readonly pickerOpen = signal(false);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly currentEntry = computed(() => {
    const entries = this.page()?.entries ?? [];
    return entries.find((entry) => entry.track === this.selectedTrack()) ?? entries[0] ?? null;
  });
  readonly softwareEntry = computed(() => this.page()?.entries.find((entry) => entry.track === 'software') ?? null);

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).pipe(
      map(([params, query]) => ({
        section: String(this.route.snapshot.data['section'] || 'solutions') as 'solutions' | 'support' | 'technologies',
        slug: params.get('slug')?.trim() || '',
        legacyTopic: query.get('topic')?.trim() || ''
      })),
      distinctUntilChanged((a, b) => a.section === b.section && a.slug === b.slug && a.legacyTopic === b.legacyTopic),
      tap(({ section, slug, legacyTopic }) => {
        this.contentPath.set('/' + section + (slug ? '/' + slug : ''));
        if (legacyTopic) void this.router.navigateByUrl(`/${section}/${this.slug(legacyTopic)}`, { replaceUrl: true });
        this.loading.set(true);
        this.error.set('');
        this.page.set(null);
        this.selectedTrack.set('hardware');
      }),
      switchMap(({ section, slug, legacyTopic }) => legacyTopic
        ? of(null)
        : this.api.getSiteContentPage(section, slug || undefined).pipe(catchError(() => {
            this.error.set('This page is unavailable or has not been published.');
            return of(null);
          }))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((page) => {
      if (page) {
        this.page.set(page);
        this.selectedTrack.set(page.entries.some((entry) => entry.track === 'hardware') ? 'hardware' : 'software');
      }
      this.loading.set(false);
    });
  }

  selectTrack(track: SiteContentTrack): void {
    if (!this.hasTrack(track)) return;
    this.selectedTrack.set(track);
  }

  hasTrack(track: SiteContentTrack): boolean { return this.page()?.entries.some((entry) => entry.track === track) ?? false; }
  trackLabel(track = this.selectedTrack()): string { return track === 'hardware' ? 'Hardware (IoT)' : 'Software (App Or Web Application)'; }

  heroImage(entry: SiteContentEntry): string | null {
    if (!entry.heroImageBase64) return null;
    if (entry.heroImageBase64.startsWith('data:')) return entry.heroImageBase64;
    return `data:${entry.heroImageContentType || 'image/jpeg'};base64,${entry.heroImageBase64}`;
  }

  entryImage(entry: SiteContentEntry): string {
    return this.heroImage(entry) || (entry.track === 'hardware' ? '/blog/hardware-iot-lab.png' : '/blog/software-app-platform.png');
  }

  detailLink(entry: SiteContentEntry): string[] {
    const contentPage = this.page();
    return ['/', contentPage?.section.sectionKey || 'solutions', contentPage?.topic?.slug || 'overview', entry.track];
  }

  retry(): void {
    const url = this.router.url.split('?')[0];
    void this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }

  private slug(value: string): string { return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
}
