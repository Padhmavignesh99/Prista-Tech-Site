import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountContextService } from '../core/account-context.service';
import { ChatBrainMessage, ChatBrainService, ChatBrainStatus } from '../core/chat-brain.service';
import { routes } from '../app.routes';
import { ChatBrainPageComponent } from './chat-brain.page';

describe('ChatBrainPageComponent', () => {
  let fixture: ComponentFixture<ChatBrainPageComponent>;
  const status: ChatBrainStatus = {
    enabled: true,
    defaultModel: 'gpt-5-mini',
    models: [{ id: 'gpt-5-mini', supportsImages: true, supportsFiles: true, supportsWebSearch: true, supportsImageGeneration: true }],
    webSearchEnabled: true,
    imageGenerationEnabled: true,
    maxPromptCharacters: 32000,
    maxAttachments: 5,
    maxAttachmentBytes: 50 * 1024 * 1024
  };
  const brain = {
    status: vi.fn(() => of(status)),
    threads: vi.fn(() => of([])),
    createThread: vi.fn(),
    updateThread: vi.fn(),
    deleteThread: vi.fn(),
    messages: vi.fn(),
    upload: vi.fn(),
    feedback: vi.fn(),
    stream: vi.fn(),
    regenerate: vi.fn()
  };
  const router = { navigate: vi.fn(() => Promise.resolve(true)) };

  beforeEach(async () => {
    Object.values(brain).forEach(mock => mock.mockClear());
    brain.status.mockReturnValue(of(status)); brain.threads.mockReturnValue(of([])); router.navigate.mockClear();
    await TestBed.configureTestingModule({
      imports: [ChatBrainPageComponent],
      providers: [
        { provide: ChatBrainService, useValue: brain },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } },
        { provide: Router, useValue: router },
        { provide: AccountContextService, useValue: { isGroupAccount: signal(false) } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ChatBrainPageComponent); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  });

  it('renders a dedicated Chat Brain experience with the related icon', () => {
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toContain('Chat Brain');
    expect(root.textContent).toContain('How can I help you today?');
    expect([...root.querySelectorAll('.material-symbols-outlined')].some(x => x.textContent?.trim() === 'neurology')).toBe(true);
  });

  it('shows the exact configured model and conversation-isolation notice', () => {
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector<HTMLSelectElement>('.model-picker select')?.value).toBe('gpt-5-mini');
    expect(root.textContent).toContain('Only this Brain thread is used');
    expect(root.textContent).toContain('people and group chats are never included');
  });

  it('uses a dedicated route and renders Account / Chat Brain navigation', () => {
    const root = fixture.nativeElement as HTMLElement;
    const breadcrumb = root.querySelector<HTMLElement>('.brain-breadcrumb');
    expect(routes.some(route => route.path === 'chat-brain' && !!route.loadComponent)).toBe(true);
    expect(routes.find(route => route.path === 'chat/brain')?.redirectTo).toBe('chat-brain');
    expect(root.querySelector('app-workspace-chat-navigation')).toBeNull();
    expect(breadcrumb?.querySelector('a')?.textContent?.trim()).toBe('Account');
    expect(breadcrumb?.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('Chat Brain');
  });

  it('opens and closes the mobile Brain thread drawer', () => {
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.mobile-back')?.click();
    fixture.detectChanges();
    expect(root.querySelector('.brain-shell')?.classList.contains('mobile-threads-open')).toBe(true);
    root.querySelector<HTMLButtonElement>('.mobile-thread-close')?.click();
    fixture.detectChanges();
    expect(root.querySelector('.brain-shell')?.classList.contains('mobile-threads-open')).toBe(false);
  });

  it('opens a fresh thread when New chat is clicked', async () => {
    const root = fixture.nativeElement as HTMLElement;
    const thread = { id: 17, title: 'New chat', modelId: 'gpt-5-mini', preview: '', createdAtUtc: new Date().toISOString(), updatedAtUtc: new Date().toISOString() };
    brain.createThread.mockReturnValue(of(thread));

    root.querySelector<HTMLButtonElement>('.new-thread')?.click();
    await fixture.whenStable();

    expect(brain.createThread).toHaveBeenCalledWith('gpt-5-mini');
    expect(fixture.componentInstance.activeThread()?.id).toBe(17);
    expect(fixture.componentInstance.messages()).toEqual([]);
    expect(router.navigate).toHaveBeenCalledWith(['/chat-brain', 17]);
  });

  it('enables Send for entered text even when provider status is unavailable', () => {
    fixture.componentInstance.status.set({ ...status, enabled: false });
    fixture.componentInstance.prompt = 'Hello Chat Brain';
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.send')?.disabled).toBe(false);
  });

  it('keeps web search off until the user enables it', () => {
    expect(fixture.componentInstance.webSearch).toBe(false);
    const button = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.composer-tools button')]
      .find(item => item.textContent?.includes('Web search'))!;
    button.click(); fixture.detectChanges();
    expect(fixture.componentInstance.webSearch).toBe(true);
    expect(button.classList.contains('active')).toBe(true);
  });

  it('submits composer input through the Chat Brain output pipeline', async () => {
    const thread = { id: 9, title: 'Executive plan', modelId: 'gpt-5-mini', preview: '', createdAtUtc: new Date().toISOString(), updatedAtUtc: new Date().toISOString() };
    fixture.componentInstance.activeThread.set(thread as any);
    fixture.componentInstance.prompt = 'Summarize the strategy';
    brain.stream.mockResolvedValue(undefined);

    await fixture.componentInstance.send();

    expect(brain.stream).toHaveBeenCalledWith(
      9,
      expect.objectContaining({ prompt: 'Summarize the strategy', modelId: 'gpt-5-mini', webSearch: false }),
      expect.any(Object),
      expect.any(AbortSignal)
    );
    expect(fixture.componentInstance.messages().map(message => message.role)).toEqual(['user', 'assistant']);
    expect(fixture.componentInstance.prompt).toBe('');
    expect(fixture.componentInstance.streaming()).toBe(false);
  });

  it('keeps regenerated responses available through version controls', () => {
    const base = { threadId: 10, modelId: 'gpt-5-mini', usedWebSearch: false, citations: [], attachments: [], inputTokens: 0, outputTokens: 0, createdAtUtc: new Date().toISOString() };
    const user = { ...base, id: 1, role: 'user', content: 'Explain it', status: 'completed', variantIndex: 1 } as ChatBrainMessage;
    const first = { ...base, id: 2, parentUserMessageId: 1, role: 'assistant', content: 'First response', status: 'completed', variantIndex: 1 } as ChatBrainMessage;
    const second = { ...base, id: 3, parentUserMessageId: 1, role: 'assistant', content: 'Regenerated response', status: 'completed', variantIndex: 2 } as ChatBrainMessage;

    fixture.componentInstance.messages.set([user, first, second]); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Regenerated response');
    expect(fixture.nativeElement.textContent).not.toContain('First response');
    expect(fixture.nativeElement.querySelector('.variant-picker')?.textContent).toContain('2 / 2');

    fixture.componentInstance.selectAdjacentVariant(second, -1); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('First response');
    expect(fixture.nativeElement.textContent).not.toContain('Regenerated response');
  });
});
