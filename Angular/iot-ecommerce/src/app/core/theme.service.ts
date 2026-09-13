import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type AppTheme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storageKey = 'prista-theme';
  readonly theme = signal<AppTheme>('light');

  constructor(
    @Inject(DOCUMENT) private readonly document: Document,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    const storedTheme = isPlatformBrowser(this.platformId)
      ? window.localStorage.getItem(this.storageKey)
      : null;
    this.apply(storedTheme === 'dark' ? 'dark' : 'light', false);
  }

  setTheme(theme: AppTheme): void {
    this.apply(theme, true);
  }

  toggle(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private apply(theme: AppTheme, persist: boolean): void {
    this.theme.set(theme);

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.document.documentElement.dataset['theme'] = theme;
    this.document.documentElement.style.colorScheme = theme;

    if (persist) {
      window.localStorage.setItem(this.storageKey, theme);
    }
  }
}
