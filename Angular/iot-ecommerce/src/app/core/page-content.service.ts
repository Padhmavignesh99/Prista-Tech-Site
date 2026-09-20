import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { appConfigValues } from './config';
import { PageContentDocument, PageContentEditor, PageContentOption, SavePageContent } from './page-content.models';

@Injectable({ providedIn: 'root' })
export class PageContentService {
  private readonly http = inject(HttpClient);
  private readonly base = `${appConfigValues.apiBaseUrl}/cms`;
  options() { return this.http.get<PageContentOption[]>(`${this.base}/admin/page-content/pages`); }
  editor(path: string) { return this.http.get<PageContentEditor>(`${this.base}/admin/page-content`, { params: { path } }); }
  published(path: string) { return this.http.get<PageContentDocument | null>(`${this.base}/page-content`, { params: { path } }); }
  save(request: SavePageContent) { return this.http.put<PageContentEditor>(`${this.base}/admin/page-content`, request); }
  delete(path: string, revisionToken: string) { return this.http.delete<PageContentEditor>(`${this.base}/admin/page-content`, { params: { path, revisionToken } }); }
  imageUrl(mediaId: number) { return `${this.base}/media/${mediaId}`; }
}
