import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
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
  readonly articles = computed(() => BLOG_ARTICLES);
}
