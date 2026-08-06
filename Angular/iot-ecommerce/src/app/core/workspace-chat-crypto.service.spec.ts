// @vitest-environment node
import { WorkspaceChatCryptoService } from './workspace-chat-crypto.service';

describe('WorkspaceChatCryptoService', () => {
  it('encrypts and decrypts a recipient device envelope without exposing plaintext', async () => {
    const service = new WorkspaceChatCryptoService();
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
    const service = new WorkspaceChatCryptoService();
    const generated = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const publicKeyJwk = await crypto.subtle.exportKey('jwk', generated.publicKey);
    const privateKeyJwk = await crypto.subtle.exportKey('jwk', generated.privateKey);
    const privateKey = await crypto.subtle.importKey('jwk', privateKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
    Object.defineProperty(service, 'readIdentity', { value: async () => ({ deviceKeyId: crypto.randomUUID(), privateKey, publicKeyJwk }) });

    const envelopes = await service.encrypt('device-specific secret', [{ userId: 42, userName: 'Recipient', deviceKeyId: crypto.randomUUID(), publicKeyJwk: JSON.stringify(publicKeyJwk), deviceName: 'Other device' }]);

    await expect(service.decrypt(envelopes)).resolves.toBeNull();
  });
});
