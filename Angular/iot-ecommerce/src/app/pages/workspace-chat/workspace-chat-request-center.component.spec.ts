import { TestBed } from '@angular/core/testing';
import { WorkspaceChatContactRequest, WorkspaceChatDirectoryUser } from '../../core/models';
import { WorkspaceChatRequestCenterComponent } from './workspace-chat-request-center.component';

describe('WorkspaceChatRequestCenterComponent', () => {
  it('separates persisted incoming and sent requests', () => {
    const component = new WorkspaceChatRequestCenterComponent();
    component.individualRequests = [
      { id: 1, direction: 'incoming', otherName: 'Incoming Person' },
      { id: 2, direction: 'outgoing', otherName: 'Sent Person' }
    ] as WorkspaceChatContactRequest[];
    expect(component.incomingRequests().map(item => item.id)).toEqual([1]);
    expect(component.sentRequests().map(item => item.id)).toEqual([2]);
  });

  it('submits only a non-empty exact directory query', () => {
    const component = new WorkspaceChatRequestCenterComponent();
    const queries: string[] = [];
    component.search.subscribe(value => queries.push(value));
    component.query = '  Anita Rao  ';
    component.runSearch(new Event('submit'));
    component.query = '   ';
    component.runSearch(new Event('submit'));
    expect(queries).toEqual(['Anita Rao']);
  });

  it('renders Search, Friends, Incoming and Sent states with relationship actions', async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceChatRequestCenterComponent] }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceChatRequestCenterComponent);
    fixture.componentInstance.searchRan = true;
    fixture.componentInstance.candidates = [
      { userId: 2, displayName: 'Anita Rao', maskedEmail: 'a****@example.com', relationshipState: 'outgoing-pending' }
    ] as WorkspaceChatDirectoryUser[];
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector<HTMLInputElement>('input[name="friend-search"]')?.placeholder).toContain('exact full name or email');
    expect(element.textContent).toContain('Friends');
    expect(element.textContent).toContain('Incoming');
    expect(element.textContent).toContain('Sent');
    expect(element.textContent).toContain('Request sent');
    expect(element.textContent).toContain('a****@example.com');
  });
});
