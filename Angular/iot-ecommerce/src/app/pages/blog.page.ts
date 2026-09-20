import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ManagedPageContentComponent } from '../shared/managed-page-content.component';
import { BLOG_ARTICLES } from './resource-content.data';

@Component({
  selector: 'app-blog-page',
  imports: [ManagedPageContentComponent, RouterLink],
  templateUrl: './blog.page.html',
  styleUrl: './blog.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BlogPageComponent {
  readonly activeFilter = signal('All');
  readonly filters = ['All', 'IoT', 'Software', 'Business'];
  readonly articles = computed(() => {
    const filter = this.activeFilter();
    return filter === 'All' ? BLOG_ARTICLES : BLOG_ARTICLES.filter((article) => article.category === filter);
  });

  selectFilter(filter: string): void { this.activeFilter.set(filter); }
}
