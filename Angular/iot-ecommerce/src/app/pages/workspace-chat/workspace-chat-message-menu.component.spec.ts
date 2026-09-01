import { TestBed } from '@angular/core/testing';
import { WorkspaceChatMessage } from '../../core/models';
import { WorkspaceChatMessageMenuComponent } from './workspace-chat-message-menu.component';

describe('WorkspaceChatMessageMenuComponent', () => {
  const message = {
    id: 1, groupId: 2, senderUserId: 3, senderName: 'Friend', body: 'Hello', messageType: 'text', fileVersion: 1,
    isPinned: false, reactions: [], readCount: 0, isStarred: false, isSilent: false, sentAtUtc: new Date().toISOString(), isRead: true, isMine: false
  } as WorkspaceChatMessage;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceChatMessageMenuComponent] }).compileComponents();
  });

  it('retains the existing message actions and renders the WhatsApp reaction strip', () => {
    const fixture = TestBed.createComponent(WorkspaceChatMessageMenuComponent);
    fixture.componentRef.setInput('message', message);
    fixture.componentRef.setInput('position', { left: 100, top: 160, maxHeight: 400 });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.reaction-strip')).toBeTruthy();
    expect(element.textContent).toContain('Message info');
    expect(element.textContent).toContain('Forward securely');
    expect(element.textContent).toContain('Save');
  });

  it('emits the selected quick reaction', () => {
    const fixture = TestBed.createComponent(WorkspaceChatMessageMenuComponent);
    fixture.componentRef.setInput('message', message);
    fixture.componentRef.setInput('position', { left: 100, top: 160, maxHeight: 400 });
    const emitted: string[] = [];
    fixture.componentInstance.react.subscribe(emoji => emitted.push(emoji));
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.reaction-strip button')?.click();
    expect(emitted).toEqual(['👍']);
  });

  it('renders every message action with black, left-aligned text', () => {
    const fixture = TestBed.createComponent(WorkspaceChatMessageMenuComponent);
    fixture.componentRef.setInput('message', { ...message, isMine: true });
    fixture.componentRef.setInput('position', { left: 100, top: 160, maxHeight: 500 });
    fixture.detectChanges();

    const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.menu button'));
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      const style = getComputedStyle(button);
      expect(style.color).toBe('rgb(17, 17, 17)');
      expect(style.textAlign).toBe('left');
      expect(style.justifyContent).toBe('flex-start');
    }
  });
});
