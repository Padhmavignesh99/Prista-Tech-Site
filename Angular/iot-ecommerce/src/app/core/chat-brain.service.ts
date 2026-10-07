import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Capacitor } from '@capacitor/core';
import { appConfigValues } from './config';
import { AuthService } from './auth.service';

export interface ChatBrainModel { id: string; supportsImages: boolean; supportsFiles: boolean; supportsWebSearch: boolean; supportsImageGeneration: boolean; }
export interface ChatBrainStatus { enabled: boolean; defaultModel?: string; models: ChatBrainModel[]; webSearchEnabled: boolean; imageGenerationEnabled: boolean; maxPromptCharacters: number; maxAttachments: number; maxAttachmentBytes: number; }
export interface ChatBrainThread { id: number; title: string; modelId: string; createdAtUtc: string; updatedAtUtc: string; preview?: string; }
export interface ChatBrainCitation { url: string; title: string; startIndex?: number; endIndex?: number; }
export interface ChatBrainAttachment { id: number; threadId: number; messageId?: number; name: string; contentType: string; sizeBytes: number; isGenerated: boolean; url: string; createdAtUtc: string; }
export interface ChatBrainMessage { id: number; threadId: number; parentUserMessageId?: number; role: 'user' | 'assistant'; content: string; status: 'streaming' | 'completed' | 'cancelled' | 'failed'; modelId?: string; usedWebSearch: boolean; citations: ChatBrainCitation[]; attachments: ChatBrainAttachment[]; inputTokens: number; outputTokens: number; variantIndex: number; myFeedback?: number; createdAtUtc: string; completedAtUtc?: string; }
export interface ChatBrainMessagePage { items: ChatBrainMessage[]; beforeId?: number; }
export interface ChatBrainStreamCallbacks {
  started?: (value: { userMessageId: number; assistantMessageId: number; variant: number }) => void;
  delta?: (value: { text: string }) => void;
  tool?: (value: { message: string }) => void;
  citation?: (value: ChatBrainCitation) => void;
  image?: (value: ChatBrainAttachment) => void;
  completed?: (value: { message: ChatBrainMessage }) => void;
  error?: (value: { message: string; assistantMessageId?: number }) => void;
}

@Injectable({ providedIn: 'root' })
export class ChatBrainService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = `${appConfigValues.apiBaseUrl}/chat-brain`;

  status(): Observable<ChatBrainStatus> { return this.http.get<ChatBrainStatus>(`${this.base}/status`); }
  threads(search = ''): Observable<ChatBrainThread[]> { return this.http.get<ChatBrainThread[]>(`${this.base}/threads${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`); }
  createThread(modelId?: string): Observable<ChatBrainThread> { return this.http.post<ChatBrainThread>(`${this.base}/threads`, { modelId }); }
  updateThread(id: number, changes: { title?: string; modelId?: string }): Observable<ChatBrainThread> { return this.http.patch<ChatBrainThread>(`${this.base}/threads/${id}`, changes); }
  deleteThread(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/threads/${id}`); }
  messages(id: number, beforeId?: number): Observable<ChatBrainMessagePage> { return this.http.get<ChatBrainMessagePage>(`${this.base}/threads/${id}/messages${beforeId ? `?beforeId=${beforeId}` : ''}`); }
  upload(id: number, files: File[]): Observable<ChatBrainAttachment[]> { const body = new FormData(); files.forEach(file => body.append('files', file)); return this.http.post<ChatBrainAttachment[]>(`${this.base}/threads/${id}/attachments`, body); }
  feedback(messageId: number, rating: -1 | 1): Observable<void> { return this.http.put<void>(`${this.base}/messages/${messageId}/feedback`, { rating }); }
  attachmentUrl(value: string): string {
    if (/^https?:\/\//i.test(value)) return value;
    if (typeof window === 'undefined') return value;
    try { return new URL(value, /^https?:\/\//i.test(appConfigValues.apiBaseUrl) ? appConfigValues.apiBaseUrl : window.location.origin).toString(); }
    catch { return value; }
  }

  stream(id: number, body: { prompt: string; modelId: string; webSearch: boolean; attachmentIds: number[] }, callbacks: ChatBrainStreamCallbacks, signal: AbortSignal): Promise<void> {
    return this.streamRequest(`${this.base}/threads/${id}/responses`, body, callbacks, signal);
  }

  regenerate(messageId: number, callbacks: ChatBrainStreamCallbacks, signal: AbortSignal): Promise<void> {
    return this.streamRequest(`${this.base}/messages/${messageId}/regenerate`, undefined, callbacks, signal);
  }

  private async streamRequest(url: string, body: object | undefined, callbacks: ChatBrainStreamCallbacks, signal: AbortSignal): Promise<void> {
    let xsrf = this.readCookie('XSRF-TOKEN');
    if (!xsrf && !Capacitor.isNativePlatform()) {
      await fetch(`${appConfigValues.apiBaseUrl}/auth/session`, { credentials: 'include', headers: { Accept: 'application/json' } }).catch(() => undefined);
      xsrf = this.readCookie('XSRF-TOKEN');
    }
    const headers: Record<string, string> = { Accept: 'text/event-stream' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = this.auth.getToken(); if (token) headers['Authorization'] = `Bearer ${token}`;
    if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;
    if (Capacitor.isNativePlatform()) headers['X-Prista-Client'] = 'capacitor';
    const response = await fetch(url, { method: 'POST', credentials: 'include', headers, body: body === undefined ? undefined : JSON.stringify(body), signal });
    if (!response.ok) throw new Error((await response.text()).replace(/^"|"$/g, '') || `Chat Brain request failed (${response.status}).`);
    if (!response.body) throw new Error('Streaming is unavailable in this browser.');
    const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let boundary: number;
      while ((boundary = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, boundary); buffer = buffer.slice(boundary + 2); this.dispatch(block, callbacks);
      }
    }
    if (buffer.trim()) this.dispatch(buffer, callbacks);
  }

  private dispatch(block: string, callbacks: ChatBrainStreamCallbacks): void {
    let event = ''; const data: string[] = [];
    block.split('\n').forEach(line => { if (line.startsWith('event:')) event = line.slice(6).trim(); else if (line.startsWith('data:')) data.push(line.slice(5).trim()); });
    if (!event || !data.length) return;
    try { const value = JSON.parse(data.join('\n')); (callbacks as Record<string, ((value: unknown) => void) | undefined>)[event]?.(value); } catch { /* Ignore malformed provider event fragments. */ }
  }

  private readCookie(name: string): string {
    if (typeof document === 'undefined') return '';
    const value = document.cookie.split('; ').find(item => item.startsWith(`${name}=`))?.split('=').slice(1).join('=') || '';
    try { return decodeURIComponent(value); } catch { return ''; }
  }
}
