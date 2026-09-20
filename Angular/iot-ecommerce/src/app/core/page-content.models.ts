export interface PageContentImage { mediaId: number; altText: string; }
export interface PageContentSection { heading?: string; text: string; images: PageContentImage[]; publishedOn?: string | null; }
export interface PageContentDocument { title: string; sections: PageContentSection[]; }
export interface PageContentOption { sectionKey: 'solutions' | 'support' | 'technologies' | 'blog'; groupTitle: string; label: string; path: string; }
export interface PageContentEditor { path: string; revisionToken: string; content: PageContentDocument | null; }
export interface SavePageContent { path: string; revisionToken: string; content: PageContentDocument; }
