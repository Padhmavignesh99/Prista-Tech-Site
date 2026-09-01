// @vitest-environment node
import { WorkspaceChatCryptoService } from './workspace-chat-crypto.service';
import { AuthService } from './auth.service';

const authStub = {} as AuthService;

describe('WorkspaceChatCryptoService', () => {
  it('encrypts and decrypts a recipient device envelope without exposing plaintext', async () => {
    const service = new WorkspaceChatCryptoService(authStub);
    const generated = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', generated.publicKey);
    const privateKeyJwk = await crypto.subtle.exportKey('jwk', generated.privateKey);
    const privateKey = await crypto.subtle.importKey('jwk', privateKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
    const deviceKeyId = crypto.randomUUID();
    Object.defineProperty(service, 'readIdentity', { value: async () => ({ deviceKeyId, privateKey, publicKeyJwk }) });

    const envelopes = await service.encrypt('confidential design review', [{ userId: 42, userName: 'Recipient', deviceKeyId, publicKeyJwk: JSON.stringify(publicKeyJwk), deviceName: 'Test device' }]);

    expect(envelopes).toHaveLength(1);
    expect(envelopes[0].ciphertext).not.toContain('confidential');
    expect(envelopes[0].wrappedKey).not.toContain('confidential');
    await expect(service.decrypt(envelopes)).resolves.toBe('confidential design review');
  });

  it('cannot decrypt an envelope addressed to another device', async () => {
    const service = new WorkspaceChatCryptoService(authStub);
    const generated = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', generated.publicKey);
    const privateKeyJwk = await crypto.subtle.exportKey('jwk', generated.privateKey);
    const privateKey = await crypto.subtle.importKey('jwk', privateKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
    Object.defineProperty(service, 'readIdentity', { value: async () => ({ deviceKeyId: crypto.randomUUID(), privateKey, publicKeyJwk }) });

    const envelopes = await service.encrypt('device-specific secret', [{ userId: 42, userName: 'Recipient', deviceKeyId: crypto.randomUUID(), publicKeyJwk: JSON.stringify(publicKeyJwk), deviceName: 'Other device' }]);

    await expect(service.decrypt(envelopes)).resolves.toBeNull();
  });

  it('protects structured poll and task fields inside a device envelope', async () => {
    const service = new WorkspaceChatCryptoService(authStub);
    const generated = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', generated.publicKey);
    const privateKeyJwk = await crypto.subtle.exportKey('jwk', generated.privateKey);
    const privateKey = await crypto.subtle.importKey('jwk', privateKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
    const deviceKeyId = crypto.randomUUID();
    Object.defineProperty(service, 'readIdentity', { value: async () => ({ deviceKeyId, privateKey, publicKeyJwk }) });
    const payload = JSON.stringify({ version: 1, kind: 'poll', question: 'Approve confidential launch?', options: ['Approve', 'Reject'] });

    const envelopes = await service.encrypt(payload, [{ userId: 42, userName: 'Recipient', deviceKeyId, publicKeyJwk: JSON.stringify(publicKeyJwk), deviceName: 'Test device' }]);

    expect(envelopes[0].ciphertext).not.toContain('confidential launch');
    await expect(service.decrypt(envelopes)).resolves.toBe(payload);
  });

  it('encrypts attachment bytes and restores their protected name and media type', async () => {
    const service = new WorkspaceChatCryptoService(authStub);
    const generated = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', generated.publicKey);
    const privateKeyJwk = await crypto.subtle.exportKey('jwk', generated.privateKey);
    const privateKey = await crypto.subtle.importKey('jwk', privateKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
    const deviceKeyId = crypto.randomUUID();
    Object.defineProperty(service, 'readIdentity', { value: async () => ({ deviceKeyId, privateKey, publicKeyJwk }) });
    const recipients = [{ userId: 42, userName: 'Recipient', deviceKeyId, publicKeyJwk: JSON.stringify(publicKeyJwk), deviceName: 'Test device' }];
    const original = new File([new TextEncoder().encode('private attachment body')], 'quarterly-plan.txt', { type: 'text/plain' });

    const encrypted = await service.encryptFile(original, recipients, 'Board review only');
    expect(new TextDecoder().decode(await encrypted.file.arrayBuffer())).not.toContain('private attachment body');
    expect(encrypted.file.name).not.toContain('quarterly-plan');

    const restored = await service.decryptFile(encrypted.file, encrypted.envelopes.map((envelope, index) => ({ id: index + 1, ...envelope })));
    expect(restored.name).toBe('quarterly-plan.txt');
    expect(restored.caption).toBe('Board review only');
    expect(restored.blob.type).toBe('text/plain');
    await expect(restored.blob.text()).resolves.toBe('private attachment body');
  });

  it('wraps a conversation epoch to a device and uses it for multiple AES-GCM payloads', async () => {
    const service = new WorkspaceChatCryptoService(authStub);
    const generated = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', generated.publicKey);
    const privateKeyJwk = await crypto.subtle.exportKey('jwk', generated.privateKey);
    const privateKey = await crypto.subtle.importKey('jwk', privateKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
    const deviceKeyId = crypto.randomUUID(); const stored = new Map<string, CryptoKey>();
    Object.defineProperty(service, 'readIdentity', { value: async () => ({ deviceKeyId, privateKey, publicKeyJwk }) });
    Object.defineProperty(service, 'readStoredKey', { value: async (key: string) => stored.get(key) || null });
    Object.defineProperty(service, 'writeStoredKey', { value: async (key: string, value: CryptoKey) => { stored.set(key, value); } });
    const material = await service.createEpochMaterial([{ userId: 7, userName: 'Member', deviceKeyId, publicKeyJwk: JSON.stringify(publicKeyJwk), deviceName: 'Browser' }]);

    await service.installEpochKey(12, material.envelopes[0]);
    const first = await service.encryptWithEpoch(12, 'first epoch message');
    const second = await service.encryptWithEpoch(12, 'second epoch message');

    await expect(service.decryptWithEpoch(12, first.encryptedPayload, first.encryptionNonce)).resolves.toBe('first epoch message');
    await expect(service.decryptWithEpoch(12, second.encryptedPayload, second.encryptionNonce)).resolves.toBe('second epoch message');
    expect(first.encryptionNonce).not.toBe(second.encryptionNonce);

    const longMessages = [
      'x'.repeat(527),
      `${'multiline text\n'.repeat(500)}${'y'.repeat(2500)}`.slice(0, 10_000),
      'z'.repeat(65_536)
    ];
    for (const plaintext of longMessages) {
      const encrypted = await service.encryptWithEpoch(12, plaintext);
      expect(encrypted.encryptedPayload).not.toContain(plaintext.slice(0, 32));
      await expect(service.decryptWithEpoch(12, encrypted.encryptedPayload, encrypted.encryptionNonce)).resolves.toBe(plaintext);
    }
  });
});
