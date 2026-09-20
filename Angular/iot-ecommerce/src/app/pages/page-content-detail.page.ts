import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PageContentDocument, PageContentSection } from '../core/page-content.models';
import { PageContentService } from '../core/page-content.service';

@Component({
  selector: 'app-page-content-detail-page',
  imports: [RouterLink],
  template: `
    @if (loading()) {
      <section class="not-found"><span class="loader" aria-hidden="true"></span><h1>Loading article&hellip;</h1></section>
    } @else if (section(); as article) {
      <main class="article-page">
        <a class="back-link" [routerLink]="sourcePath"><span aria-hidden="true">&#8592;</span> Back to {{ document()?.title }}</a>
        <header class="article-header">
          <div class="article-meta"><span>{{ article.publishedOn ? 'Article' : 'Post' }}</span>@if (article.publishedOn) { <time>{{ formatDate(article.publishedOn) }}</time> }<i></i><span>{{ readTime(article) }} min read</span></div>
          <h1>{{ article.heading || document()?.title }}</h1>
        </header>
        @if (article.images[0]; as image) { <figure class="hero-image"><img [src]="content.imageUrl(image.mediaId)" [alt]="image.altText" /><figcaption>{{ image.altText }}</figcaption></figure> }
        <article class="article-body">
          @for (paragraph of paragraphs(article.text); track $index; let index = $index) {
            @if (index === 0) { <p class="introduction">{{ paragraph }}</p> } @else { <section><span>0{{ index }}</span><div><p>{{ paragraph }}</p></div></section> }
          }
          @if (article.images.length > 1) {
            <section class="detail-gallery" aria-label="Article images">@for (image of article.images.slice(1); track image.mediaId) { <img [src]="content.imageUrl(image.mediaId)" [alt]="image.altText" loading="lazy" /> }</section>
          }
          <aside><span>Need a tailored solution?</span><h2>Let’s build the right next step.</h2><p>Talk with our team about your technology, support, or implementation needs.</p><a routerLink="/contact">Contact PristaTech <span aria-hidden="true">&#8594;</span></a></aside>
        </article>
      </main>
    } @else {
      <section class="not-found"><h1>Article not found</h1><p>This content may have moved or is no longer available.</p><a [routerLink]="sourcePath || '/blog'">Return to resources</a></section>
    }
  `,
  styles: [`
    :host{display:block;min-height:70vh;background:#f7f4ef;color:#191817;font-family:Arial,Helvetica,sans-serif}*{box-sizing:border-box}
    .article-page{width:min(1080px,calc(100% - 48px));margin:0 auto;padding:44px 0 90px}.back-link{color:#6e625b;font-size:13px;font-weight:700;text-decoration:none}.back-link span{margin-right:8px;color:#d45537}
    .article-header{max-width:900px;margin:62px auto 48px;text-align:center}.article-meta{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px;color:#897d75;font-size:11px;text-transform:uppercase;letter-spacing:.06em}.article-meta span:first-child{color:#d45537;font-weight:800}.article-meta i{width:3px;height:3px;border-radius:50%;background:#aa9d94}.article-header h1{margin:22px 0 20px;font:600 clamp(44px,6.3vw,76px)/1 Georgia,'Times New Roman',serif;letter-spacing:-2.5px}
    .hero-image{margin:0}.hero-image img{width:100%;max-height:610px;aspect-ratio:16/8.5;display:block;border-radius:14px;object-fit:cover;box-shadow:0 18px 48px rgba(42,31,25,.16)}.hero-image figcaption{margin-top:10px;color:#94877f;font-size:10px;text-align:right}
    .article-body{width:min(760px,100%);margin:55px auto 0}.introduction{margin:0 0 52px;color:#3b3633;font:400 22px/1.65 Georgia,'Times New Roman',serif}.article-body>section:not(.detail-gallery){padding:30px 0;display:grid;grid-template-columns:48px 1fr;gap:20px;border-top:1px solid #ded6ce}.article-body>section>span{color:#d45537;font:400 16px Georgia,serif}.article-body section p{margin:0;color:#665c56;font-size:16px;line-height:1.75}
    .detail-gallery{margin:35px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.detail-gallery img{width:100%;height:260px;border-radius:9px;object-fit:cover;box-shadow:0 10px 28px rgba(46,35,28,.1)}
    .article-body aside{margin-top:42px;padding:39px;border-radius:12px;background:#fff;box-shadow:0 14px 38px rgba(46,35,28,.1)}.article-body aside>span{color:#d45537;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.1em}.article-body aside h2{margin:12px 0 13px;font:700 30px/1.15 Georgia,serif}.article-body aside p{color:#70645d}.article-body aside a,.not-found a{display:inline-flex;margin-top:12px;padding:13px 17px;border-radius:7px;background:#171717;color:#fff;font-size:12px;font-weight:800;text-decoration:none}.article-body aside a span{margin-left:16px}
    .not-found{min-height:60vh;display:grid;place-content:center;justify-items:center;padding:24px;text-align:center}.not-found h1{margin:0;font:700 45px Georgia,serif}.not-found p{color:#70645d}.loader{width:42px;height:42px;border:4px solid #d8e4e9;border-top-color:#d45537;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
    @media(max-width:640px){.article-page{width:100%;padding:28px 16px 58px}.article-header{margin:42px auto 32px;text-align:left}.article-meta{justify-content:flex-start}.article-header h1{font-size:41px;letter-spacing:-1.4px}.hero-image img{aspect-ratio:4/3;border-radius:10px}.article-body{margin-top:38px}.introduction{margin-bottom:35px;font-size:19px}.article-body>section:not(.detail-gallery){grid-template-columns:34px 1fr;gap:10px}.article-body section p{font-size:14px}.detail-gallery{grid-template-columns:1fr}.detail-gallery img{height:230px}.article-body aside{padding:27px 22px}}
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PageContentDetailPageComponent {
  readonly content = inject(PageContentService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly sourcePath = this.route.snapshot.queryParamMap.get('path') || '/blog';
  readonly sectionIndex = Number(this.route.snapshot.queryParamMap.get('section') || 0);
  readonly document = signal<PageContentDocument | null>(null);
  readonly section = signal<PageContentSection | null>(null);
  readonly loading = signal(true);

  constructor() {
    this.content.published(this.sourcePath).pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef)).subscribe((document) => {
      this.document.set(document); this.section.set(document?.sections[this.sectionIndex] ?? null); this.loading.set(false);
    });
  }
  paragraphs(text:string):string[]{ return text.split(/\n\s*\n/).map((part)=>part.trim()).filter(Boolean); }
  readTime(section:PageContentSection):number{ return Math.max(1,Math.ceil(section.text.trim().split(/\s+/).filter(Boolean).length/180)); }
  formatDate(value:string):string{ const [year,month,day]=value.split('-').map(Number); return year&&month&&day?new Intl.DateTimeFormat(undefined,{year:'numeric',month:'long',day:'numeric'}).format(new Date(year,month-1,day)):value; }
}
