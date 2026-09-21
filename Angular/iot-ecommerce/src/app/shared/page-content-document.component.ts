import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { PageContentSection } from '../core/page-content.models';
import { PageContentService } from '../core/page-content.service';

type CardFilter = 'all' | 'images' | 'text';

@Component({
  selector: 'app-page-content-document',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    <main class="resource-page">
      <header class="page-heading">
        <span>Resources</span>
        <h1>{{ document().title }}</h1>
      </header>

      @if (showResourceExtras()) {
      <div class="content-tools" aria-label="Content tools">
        <label class="search-box">
          <span class="sr-only">Search content</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="m15.5 15.5 5 5"></path></svg>
          <input type="search" placeholder="Search" [value]="query()" (input)="setSearch($event)" />
        </label>
        <label class="filter-box">
          <span class="sr-only">Filter content</span>
          <select [value]="filter()" (change)="setFilter($event)">
            <option value="all">Filter by</option>
            <option value="images">With images</option>
            <option value="text">Text only</option>
          </select>
        </label>
      </div>
      }

      @if (cards().length) {
        <section class="card-grid" aria-label="{{ document().title }} content">
          @for (card of cards(); track card.index; let visibleIndex = $index) {
            <article class="resource-card" [id]="'content-card-' + card.index">
              @if (card.section.images.length) {
                <div class="card-media">
                  <img [src]="content.imageUrl(card.section.images[0].mediaId)" [alt]="card.section.images[0].altText" loading="lazy" />
                </div>
              } @else {
                <div class="card-media card-placeholder" aria-hidden="true"><span>{{ card.index + 1 }}</span></div>
              }

              <div class="card-copy">
                <span class="card-type">{{ card.section.publishedOn ? 'Article' : 'Post' }}</span>
                <h2>{{ card.section.heading || document().title }}</h2>
                @if (card.section.publishedOn) { <time [attr.datetime]="card.section.publishedOn">{{ formatDate(card.section.publishedOn) }}</time> }
                <p>{{ card.section.text }}</p>

                @if (card.section.images.length > 1) {
                  <div class="card-gallery" aria-label="Additional images">
                    @for (image of card.section.images.slice(1); track image.mediaId) {
                      <img [src]="content.imageUrl(image.mediaId)" [alt]="image.altText" loading="lazy" />
                    }
                  </div>
                }

                <footer>
                  <a [attr.href]="detailUrl(card.index)">Read More <span aria-hidden="true">&rarr;</span></a>
                  <span>{{ readTime(card.section) }} min read</span>
                </footer>
              </div>
            </article>

            @if (showResourceExtras() && visibleIndex === 4) { <ng-container [ngTemplateOutlet]="newsletter" /> }
          }

          @if (showResourceExtras() && cards().length < 5) { <ng-container [ngTemplateOutlet]="newsletter" /> }
        </section>
      } @else {
        <section class="empty-results">
          <h2>{{ showResourceExtras() ? 'No matching content' : 'No content available' }}</h2>
          @if (showResourceExtras()) { <p>Try another search or filter.</p> }
        </section>
      }
    </main>

    <ng-template #newsletter>
      <aside class="newsletter-card" aria-label="Resource newsletter">
        <h2>Be the <em>first</em><br />to read our<br />resources.</h2>
        <p>The world is changing quickly&mdash;and our resource hub keeps you on top of it.</p>
        <label><span>Business Email*</span><input type="email" autocomplete="email" /></label>
        <button type="button">Subscribe</button>
      </aside>
    </ng-template>
  `,
  styles: [`
    :host{display:block;min-width:0;background:#fbf6f0;color:#171311}
    *{box-sizing:border-box}.resource-page{width:min(1120px,calc(100% - 48px));margin:0 auto;padding:clamp(36px,6vw,84px) 0 90px;overflow-wrap:anywhere}
    .page-heading{max-width:760px;margin-bottom:28px}.page-heading>span,.card-type{color:#be6d59;font-size:11px;font-weight:600}.page-heading h1{margin:8px 0 0;font:400 clamp(34px,5vw,62px)/1.02 Georgia,'Times New Roman',serif;letter-spacing:-.04em}
    .content-tools{margin:0 0 24px auto;width:min(390px,100%);display:grid;grid-template-columns:minmax(0,1fr) 112px;gap:10px}.search-box,.filter-box{position:relative}.search-box svg{position:absolute;left:12px;top:50%;width:15px;transform:translateY(-50%);fill:none;stroke:#806e65;stroke-width:1.5}.content-tools input,.content-tools select{width:100%;height:38px;border:1px solid #ded6cf;border-radius:4px;background:#fff;color:#2a211d;font:12px Arial,sans-serif}.content-tools input{padding:0 12px 0 35px}.content-tools select{padding:0 10px;border-color:#29231f}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
    .card-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px 16px;align-items:stretch}.resource-card,.newsletter-card{min-width:0;overflow:hidden;border:1px solid #eee5de;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(73,52,40,.12)}
    .card-media{height:220px;overflow:hidden;background:#e7ddd5}.card-media>img{width:100%;height:100%;display:block;object-fit:cover}.card-placeholder{display:grid;place-items:center;background:linear-gradient(135deg,#e7dbce,#f4eee7 55%,#d7c8ba)}.card-placeholder span{display:grid;place-items:center;width:68px;height:68px;border:1px solid rgba(94,64,48,.22);border-radius:50%;color:#816653;font:italic 30px Georgia,serif}
    .card-copy{min-height:270px;padding:24px 25px 21px;display:flex;flex-direction:column}.card-copy h2{margin:12px 0 10px;font:700 20px/1.24 Arial,sans-serif;letter-spacing:-.035em}.card-copy time{margin:-3px 0 10px;color:#9b8c84;font-size:10px}.card-copy>p{margin:0;color:#766a64;font-size:12px;line-height:1.55;display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:3}.card-gallery{margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.card-gallery img{width:100%;height:58px;display:block;object-fit:cover;border-radius:4px}.card-copy footer{margin-top:auto;padding-top:28px;display:flex;align-items:center;justify-content:space-between;gap:12px}.card-copy footer a{width:auto!important;min-height:32px!important;padding:8px 10px!important;border:0!important;border-radius:6px;background:#fff!important;box-shadow:0 6px 18px rgba(73,52,40,.13)!important;color:#c2604a!important;font:600 12px Georgia,serif;text-decoration:none}.card-copy footer a:hover{color:#833c2c!important}.card-copy footer a span{font-size:17px}.card-copy footer>span{color:#9c928c;font-size:9px;white-space:nowrap}
    .newsletter-card{min-height:490px;padding:31px 27px;display:flex;flex-direction:column;background:#dedbd1}.newsletter-card h2{margin:0;font:400 40px/.92 Georgia,'Times New Roman',serif;letter-spacing:-.055em}.newsletter-card h2 em{font-style:italic}.newsletter-card>p{margin:23px 0;color:#403934;font-size:11px;line-height:1.55}.newsletter-card label{margin-top:auto;display:block}.newsletter-card label span{display:block;margin-bottom:8px;font-size:10px;font-weight:700}.newsletter-card input{width:100%;height:36px;border:1px solid #e2ddd6;border-radius:3px;background:#fff}.newsletter-card>button{width:100%!important;min-height:47px!important;margin-top:19px;border:1px solid #211c18!important;border-radius:999px!important;background:transparent!important;box-shadow:none!important;color:#211c18!important;font:400 16px Georgia,serif}.newsletter-card>button:hover{background:#211c18!important;color:#fff!important}
    .empty-results{padding:70px 24px;text-align:center;border:1px dashed #d9cec5;border-radius:12px;background:rgba(255,255,255,.5)}.empty-results h2{margin:0 0 8px;font:400 28px Georgia,serif}.empty-results p{margin:0;color:#766a64}
    @media(max-width:900px){.card-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:600px){.resource-page{width:100%;padding:28px 16px 54px}.page-heading{margin-bottom:22px}.page-heading h1{font-size:38px}.content-tools{width:100%;grid-template-columns:minmax(0,1fr) 104px;margin-bottom:18px}.card-grid{grid-template-columns:minmax(0,1fr);gap:18px}.resource-card,.newsletter-card{width:100%;border-radius:10px}.card-media{height:230px}.card-copy{min-height:250px;padding:22px 20px 19px}.card-copy h2{font-size:19px}.newsletter-card{min-height:420px}.newsletter-card h2{font-size:39px}}
  `]
})
export class PageContentDocumentComponent {
  readonly document = input.required<{ title: string; sections: PageContentSection[] }>();
  readonly sourcePath = input('/blog');
  readonly showResourceExtras = input(true);
  readonly content = inject(PageContentService);
  readonly query = signal('');
  readonly filter = signal<CardFilter>('all');
  readonly cards = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    const filter = this.filter();
    return this.document().sections.map((section, index) => ({ section, index })).filter(({ section }) => {
      const matchesQuery = !query || `${section.heading || ''} ${section.text}`.toLocaleLowerCase().includes(query);
      const matchesFilter = filter === 'all' || (filter === 'images' ? section.images.length > 0 : section.images.length === 0);
      return matchesQuery && matchesFilter;
    });
  });

  setSearch(event: Event): void { this.query.set((event.target as HTMLInputElement).value); }
  setFilter(event: Event): void { this.filter.set((event.target as HTMLSelectElement).value as CardFilter); }
  detailUrl(index: number): string { return `/resource-detail?path=${encodeURIComponent(this.sourcePath())}&section=${index}`; }
  readTime(section: PageContentSection): number {
    return Math.max(1, Math.ceil(section.text.trim().split(/\s+/).filter(Boolean).length / 180));
  }
  formatDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return value;
    return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(year, month - 1, day));
  }
}
