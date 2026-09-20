import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'categories', renderMode: RenderMode.Server },
  { path: 'solutions', renderMode: RenderMode.Server },
  { path: 'solutions/:slug/:track', renderMode: RenderMode.Server },
  { path: 'solutions/:slug', renderMode: RenderMode.Server },
  { path: 'support', renderMode: RenderMode.Server },
  { path: 'support/:slug/:track', renderMode: RenderMode.Server },
  { path: 'support/:slug', renderMode: RenderMode.Server },
  { path: 'technologies', renderMode: RenderMode.Server },
  { path: 'technologies/:slug/:track', renderMode: RenderMode.Server },
  { path: 'technologies/:slug', renderMode: RenderMode.Server },
  { path: 'blog', renderMode: RenderMode.Server },
  { path: 'blog/:slug', renderMode: RenderMode.Server },
  { path: 'resource-detail', renderMode: RenderMode.Server },
  { path: 'pages/:slug', renderMode: RenderMode.Server },
  { path: 'software', renderMode: RenderMode.Server },
  { path: 'terms', renderMode: RenderMode.Server },
  { path: 'contact', renderMode: RenderMode.Server },
  { path: 'career', renderMode: RenderMode.Server },
  { path: 'latest-news', renderMode: RenderMode.Server },
  { path: 'products', renderMode: RenderMode.Server },
  { path: 'products/compare', renderMode: RenderMode.Server },
  { path: 'products/:id', renderMode: RenderMode.Server },
  {
    path: '**',
    renderMode: RenderMode.Client
  }
];
