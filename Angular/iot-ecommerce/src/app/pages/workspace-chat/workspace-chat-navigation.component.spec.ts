import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WorkspaceChatNavigationComponent } from './workspace-chat-navigation.component';
import { AccountContextService } from '../../core/account-context.service';
import { GroupItem } from '../../core/models';

describe('WorkspaceChatNavigationComponent', () => {
  it('routes Groups inside the chat workspace and marks it active', async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceChatNavigationComponent], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceChatNavigationComponent);
    fixture.componentRef.setInput('active', 'groups');
    fixture.detectChanges();
    const link = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a')).find(item => item.textContent?.includes('Groups'));
    expect(link?.getAttribute('href')).toContain('/chat?view=groups');
    expect(link?.classList.contains('active')).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Teams');
  });

  it('replaces Apps with the routed Find friends destination', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceChatNavigationComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(WorkspaceChatNavigationComponent);
    fixture.componentRef.setInput('active', 'friends');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const friendsLink = Array.from(element.querySelectorAll<HTMLAnchorElement>('a')).find(link => link.textContent?.includes('Find friends'));

    expect(element.textContent).not.toContain('Apps');
    expect(friendsLink).toBeTruthy();
    expect(friendsLink?.getAttribute('href')).toContain('/chat?view=friends');
    expect(friendsLink?.classList.contains('active')).toBe(true);
  });

  it('routes the Chat logo to My Group while a group account is active', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceChatNavigationComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const context = TestBed.inject(AccountContextService);
    context.selectGroup({ groupId: 7, isActive: true } as GroupItem);
    const fixture = TestBed.createComponent(WorkspaceChatNavigationComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.rail-brand')?.getAttribute('href')).toBe('/account/groups');
    context.clearGroup();
  });

  it('provides a dedicated Chat Brain destination and related icon', async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceChatNavigationComponent], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceChatNavigationComponent);
    fixture.componentRef.setInput('active', 'brain');
    fixture.detectChanges();
    const brainLink = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a')).find(link => link.textContent?.includes('Chat Brain'));

    expect(brainLink?.getAttribute('href')).toBe('/chat-brain');
    expect(brainLink?.classList.contains('active')).toBe(true);
    expect(brainLink?.querySelector('.material-symbols-outlined')?.textContent).toContain('neurology');
  });
});
