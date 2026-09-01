import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { BlogPageComponent } from './blog.page';

describe('BlogPageComponent', () => {
  it('opens with the Hardware and Software desk picker', async () => {
    await TestBed.configureTestingModule({
      imports: [BlogPageComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(BlogPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('[role="dialog"]')).toBeTruthy();
    expect(root.querySelector('.blog-header')).toBeNull();
    expect(root.querySelector('.blog-footer')).toBeNull();
    expect(root.textContent).toContain('PristaTech Blog');
    expect(root.textContent).toContain('Hardware (IoT)');
    expect(root.textContent).toContain('Web Application and App');
  });

  it('shows the selected software blog details', async () => {
    await TestBed.configureTestingModule({
      imports: [BlogPageComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(BlogPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const softwareButton = root.querySelector<HTMLButtonElement>('.software-option');

    softwareButton?.click();
    fixture.detectChanges();

    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Modern Application Architecture');
    expect(root.textContent).toContain('Refactoring Legacy Codebases for Modern Scale');
    expect(root.textContent).toContain('Software, Web & App');
  });

  it('reopens the blog menu after a selection and switches desks', async () => {
    await TestBed.configureTestingModule({
      imports: [BlogPageComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(BlogPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    root.querySelector<HTMLButtonElement>('.hardware-option')?.click();
    fixture.detectChanges();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('.current-desk')?.textContent).toContain('Hardware (IoT)');

    root.querySelector<HTMLButtonElement>('.blog-menu-button')?.click();
    fixture.detectChanges();
    expect(root.querySelector('[role="dialog"]')).toBeTruthy();

    root.querySelector<HTMLButtonElement>('.software-option')?.click();
    fixture.detectChanges();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('.current-desk')?.textContent).toContain('Software');
    expect(root.querySelector('h1')?.textContent).toContain('Modern Application Architecture');
  });
});
