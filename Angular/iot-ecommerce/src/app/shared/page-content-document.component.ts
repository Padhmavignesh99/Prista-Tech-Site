import { Component, inject, input } from '@angular/core';
import { PageContentDocument } from '../core/page-content.models';
import { PageContentService } from '../core/page-content.service';

@Component({
  selector: 'app-page-content-document', standalone: true,
  template: `
    <article class="document">
      <header><span>PristaTech</span><h1>{{ document().title }}</h1></header>
      @for (section of document().sections; track $index) {
        <section class="content-section">
          @if (section.heading) { <h2>{{ section.heading }}</h2> }
          @if (section.text) { <p>{{ section.text }}</p> }
          @if (section.images.length) {
            <div class="gallery" [class.single]="section.images.length === 1">
              @for (image of section.images; track $index) {
                <figure><img [src]="content.imageUrl(image.mediaId)" [alt]="image.altText" loading="lazy" /></figure>
              }
            </div>
          }
        </section>
      }
    </article>
  `,
  styles: [`
    :host{display:block;min-width:0}.document{max-width:1160px;margin:0 auto;padding:clamp(20px,4vw,60px);color:#15364a;overflow-wrap:anywhere}
    header{padding:0 0 28px;border-bottom:1px solid #dbe6ec}header span{color:#db3028;text-transform:uppercase;letter-spacing:.15em;font-size:13px;font-weight:700}
    h1{font-size:clamp(30px,5vw,58px);line-height:1.12;margin:14px 0 0}h2{font-size:clamp(23px,3vw,34px);line-height:1.25;margin:0 0 18px}
    .content-section{padding:30px 0;border-bottom:1px solid #e4edf1}p{white-space:pre-wrap;font-size:17px;line-height:1.85;margin:0 0 24px;color:#415b6c}
    .gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.gallery.single{grid-template-columns:minmax(0,1fr)}figure{margin:0;min-width:0}
    img{display:block;width:100%;height:auto;max-height:650px;object-fit:contain;border-radius:12px;background:#f2f6f8}
    @media(max-width:600px){.gallery{grid-template-columns:minmax(0,1fr)}.document{padding:24px 16px}.content-section{padding:24px 0}}
  `]
})
export class PageContentDocumentComponent {
  readonly document = input.required<PageContentDocument>();
  readonly content = inject(PageContentService);
}
