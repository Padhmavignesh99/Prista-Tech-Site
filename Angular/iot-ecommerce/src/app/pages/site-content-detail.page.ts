import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SiteContentEntry, SiteContentPage, SiteContentSectionKey, SiteContentTrack } from '../core/models';

@Component({
  selector: 'app-site-content-detail-page',
  imports: [RouterLink],
  template: `
    @if (loading()) {
      <section class="not-found"><span class="loader" aria-hidden="true"></span><h1>Loading content&hellip;</h1></section>
    } @else if (entry(); as item) {
      <main class="article-page">
        <a class="back-link" [routerLink]="backLink"><span aria-hidden="true">&#8592;</span> Back to {{ page()?.topic?.title || page()?.section?.displayName }}</a>
        <header class="article-header">
          <div class="article-meta"><span>{{ item.track === 'hardware' ? 'Hardware · IoT' : 'Software · App or Web' }}</span><span>{{ item.eyebrow }}</span></div>
          <h1>{{ item.heroTitle }}</h1><p>{{ item.summary }}</p>
        </header>
        <figure class="hero-image"><img [src]="entryImage(item)" [alt]="item.heroTitle" /><figcaption>{{ page()?.topic?.title || page()?.section?.displayName }} · PristaTech</figcaption></figure>
        <article class="article-body">
          <p class="introduction">{{ item.summary }} Our approach combines clear planning, dependable technology, and practical operations so every capability creates lasting value.</p>
          @for (highlight of item.highlights; track highlight; let index = $index) {
            <section><span>0{{ index + 1 }}</span><div><h2>{{ highlight }}</h2><p>{{ item.useCases[index] || 'Designed for secure, scalable, and dependable everyday operations.' }}</p></div></section>
          }
          <figure class="content-image"><img [src]="secondaryImage(item)" [alt]="'Technology supporting ' + item.heroTitle" /></figure>
          @if (item.useCases.length) {
            <section class="applications"><span>Use</span><div><h2>Where it makes a difference</h2><ul>@for (useCase of item.useCases; track useCase) { <li>{{ useCase }}</li> }</ul></div></section>
          }
          @if (item.resources.length) {
            <section class="applications"><span>Learn</span><div><h2>Resources for your next step</h2><ul>@for (resource of item.resources; track resource) { <li>{{ resource }}</li> }</ul></div></section>
          }
          <aside><span>Ready to move forward?</span><h2>Plan a solution around your needs.</h2><p>Our team can help turn the opportunity into a clear, dependable implementation.</p><a [href]="item.ctaUrl || '/contact'">{{ item.ctaLabel || 'Talk to our team' }} <span aria-hidden="true">&#8594;</span></a></aside>
        </article>
      </main>
    } @else {
      <section class="not-found"><h1>Content not found</h1><p>This resource may have moved or is no longer available.</p><a [routerLink]="backLink">Return to resources</a></section>
    }
  `,
  styleUrl: './resource-detail.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SiteContentDetailPageComponent {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly page = signal<SiteContentPage | null>(null);
  readonly entry = signal<SiteContentEntry | null>(null);
  readonly loading = signal(true);
  readonly section = String(this.route.snapshot.data['section'] || 'solutions') as SiteContentSectionKey;
  readonly slug = this.route.snapshot.paramMap.get('slug') || 'overview';
  readonly track = (this.route.snapshot.paramMap.get('track') || 'hardware') as SiteContentTrack;
  readonly backLink = this.slug === 'overview' ? ['/', this.section] : ['/', this.section, this.slug];

  constructor() {
    this.api.getSiteContentPage(this.section, this.slug === 'overview' ? undefined : this.slug).pipe(
      catchError(() => of(null)), takeUntilDestroyed(this.destroyRef)
    ).subscribe((page) => {
      this.page.set(page);
      this.entry.set(page?.entries.find((item) => item.track === this.track) ?? null);
      this.loading.set(false);
    });
  }

  entryImage(entry: SiteContentEntry): string {
    if (entry.heroImageBase64) return entry.heroImageBase64.startsWith('data:') ? entry.heroImageBase64 : `data:${entry.heroImageContentType || 'image/jpeg'};base64,${entry.heroImageBase64}`;
    return entry.track === 'hardware' ? '/blog/hardware-iot-lab.png' : '/blog/software-app-platform.png';
  }

  secondaryImage(entry: SiteContentEntry): string {
    return entry.track === 'hardware' ? '/iot_factory_collaboration_3.png' : '/blog/software-workstation.png';
  }
}
