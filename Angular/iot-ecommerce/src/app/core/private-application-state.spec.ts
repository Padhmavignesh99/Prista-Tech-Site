import { IDBFactory } from 'fake-indexeddb';
import { vi } from 'vitest';
import { decryptApplicationState, encryptApplicationState } from './private-application-state';

describe('Private application state', () => {
  beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()));
  afterEach(() => vi.unstubAllGlobals());

  it('stores ciphertext and restores it with the non-exportable device key', async () => {
    const scope = 'user:1:7';
    const key = 'workspace-chat-conversation-drafts-v1:device:example';
    const message = 'Private draft — test';
    const encrypted = await encryptApplicationState(scope, key, message);
    expect(encrypted.startsWith('encrypted:v1:')).toBe(true);
    expect(encrypted).not.toContain(message);
    expect(await decryptApplicationState(scope, key, encrypted)).toBe(message);
    await expect(decryptApplicationState(scope, key + '-other', encrypted)).rejects.toThrow();
    await expect(decryptApplicationState('user:2:7', key, encrypted)).rejects.toThrow();
    const storedKey = await new Promise<CryptoKey>((resolve, reject) => {
      const open = indexedDB.open('prista-private-application-state', 1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const request = open.result.transaction('keys').objectStore('keys').get(scope);
        request.onsuccess = () => { resolve(request.result); open.result.close(); };
        request.onerror = () => reject(request.error);
      };
    });
    expect(storedKey.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', storedKey)).rejects.toThrow();
  });

  it('keeps concurrent first writes decryptable when two tabs race to create the key', async () => {
    const scope = 'user:1:1';
    const key = 'workspace-chat-offline-outbox:device:example';
    const values = await Promise.all(['first', 'second'].map(value => encryptApplicationState(scope, key, value)));
    expect(await decryptApplicationState(scope, key, values[0])).toBe('first');
    expect(await decryptApplicationState(scope, key, values[1])).toBe('second');
  });
});
