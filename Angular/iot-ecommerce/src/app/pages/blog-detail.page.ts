import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BLOG_ARTICLES } from './resource-content.data';

@Component({
  selector: 'app-blog-detail-page',
  imports: [RouterLink],
  template: `
    @if (article(); as story) {
      <main class="article-page">
        <a class="back-link" routerLink="/blog"><span aria-hidden="true">&#8592;</span> Back to all insights</a>
        <header class="article-header">
          <div class="article-meta"><span>{{ story.category }}</span><time>{{ story.date }}</time><i></i><span>{{ story.readTime }}</span></div>
          <h1>{{ story.title }}</h1><p>{{ story.excerpt }}</p>
        </header>
        <figure class="hero-image"><img [src]="story.image" [alt]="story.imageAlt" /><figcaption>{{ story.imageAlt }}</figcaption></figure>
        <article class="article-body">
          <p class="introduction">{{ story.introduction }}</p>
          @for (section of story.sections; track section.heading; let index = $index) {
            <section><span>0{{ index + 1 }}</span><div><h2>{{ section.heading }}</h2><p>{{ section.text }}</p></div></section>
          }
          <aside><span>Keep exploring</span><h2>Turn these ideas into a dependable product.</h2><p>Talk with our team about your connected hardware or software project.</p><a routerLink="/contact">Start a conversation <span aria-hidden="true">&#8594;</span></a></aside>
        </article>
      </main>
    } @else {
      <section class="not-found"><h1>Article not found</h1><p>The article may have moved or is no longer available.</p><a routerLink="/blog">Return to the blog</a></section>
    }
  `,
  styleUrl: './resource-detail.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BlogDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly article = computed(() => BLOG_ARTICLES.find((item) => item.slug === this.route.snapshot.paramMap.get('slug')) ?? null);
}
