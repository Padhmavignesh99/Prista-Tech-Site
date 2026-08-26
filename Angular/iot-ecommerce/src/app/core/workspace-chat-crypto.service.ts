import { Injectable } from '@angular/core';
import { WorkspaceChatDeviceEncryptionKey, WorkspaceChatEncryptedEnvelope, WorkspaceChatEncryptedEnvelopeRequest } from './models';
import { AuthService } from './auth.service';

interface StoredDeviceIdentity { deviceKeyId: string; privateKey: CryptoKey; publicKeyJwk: JsonWebKey; }
interface EncryptedFileMetadata { version: 1; key: string; iv: string; name: string; type: string; size: number; caption?: string; }

@Injectable({ providedIn: 'root' })
export class WorkspaceChatCryptoService {
  private readonly databaseName = 'pristatech-workspace-crypto';
  private readonly storeName = 'device-identities';

  constructor(private readonly auth: AuthService) {}

  async ensureDeviceIdentity(): Promise<{ deviceKeyId: string; publicKeyJwk: string; deviceName: string }> {
    let identity = await this.readIdentity();
    if (!identity) {
      const generated = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
      const publicKeyJwk = await crypto.subtle.exportKey('jwk', generated.publicKey);
      const privateKeyJwk = await crypto.subtle.exportKey('jwk', generated.privateKey);
      const privateKey = await crypto.subtle.importKey('jwk', privateKeyJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
      identity = { deviceKeyId: crypto.randomUUID(), privateKey, publicKeyJwk };
      await this.writeIdentity(identity);
    }
    return { deviceKeyId: identity.deviceKeyId, publicKeyJwk: JSON.stringify(identity.publicKeyJwk), deviceName: this.deviceName() };
  }

  async encrypt(plaintext: string, recipients: WorkspaceChatDeviceEncryptionKey[]): Promise<WorkspaceChatEncryptedEnvelopeRequest[]> {
    if (!plaintext || !recipients.length) throw new Error('No encryption recipients are available.');
    const contentKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, contentKey, new TextEncoder().encode(plaintext));
    const ephemeral = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const ephemeralPublicKeyJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', ephemeral.publicKey));
    const envelopes: WorkspaceChatEncryptedEnvelopeRequest[] = [];
    for (const recipient of recipients) {
      const publicKey = await crypto.subtle.importKey('jwk', JSON.parse(recipient.publicKeyJwk), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const wrappingKey = await crypto.subtle.deriveKey({ name: 'ECDH', public: publicKey }, ephemeral.privateKey, { name: 'AES-KW', length: 256 }, false, ['wrapKey']);
      const wrappedKey = await crypto.subtle.wrapKey('raw', contentKey, wrappingKey, 'AES-KW');
      envelopes.push({ recipientUserId: recipient.userId, recipientDeviceKeyId: recipient.deviceKeyId, ciphertext: this.toBase64(ciphertext), iv: this.toBase64(iv), wrappedKey: this.toBase64(wrappedKey), ephemeralPublicKeyJwk });
    }
    return envelopes;
  }

  async decrypt(envelopes: WorkspaceChatEncryptedEnvelope[]): Promise<string | null> {
    const identity = await this.readIdentity(); if (!identity) return null;
    const envelope = envelopes.find(item => item.recipientDeviceKeyId.toLowerCase() === identity!.deviceKeyId.toLowerCase()); if (!envelope) return null;
    try {
      const ephemeralPublic = await crypto.subtle.importKey('jwk', JSON.parse(envelope.ephemeralPublicKeyJwk), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const wrappingKey = await crypto.subtle.deriveKey({ name: 'ECDH', public: ephemeralPublic }, identity.privateKey, { name: 'AES-KW', length: 256 }, false, ['unwrapKey']);
      const contentKey = await crypto.subtle.unwrapKey('raw', this.fromBase64(envelope.wrappedKey), wrappingKey, 'AES-KW', { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.fromBase64(envelope.iv) }, contentKey, this.fromBase64(envelope.ciphertext));
      return new TextDecoder().decode(plaintext);
    } catch { return null; }
  }

  async encryptFile(file: File, recipients: WorkspaceChatDeviceEncryptionKey[], caption?: string): Promise<{ file: File; envelopes: WorkspaceChatEncryptedEnvelopeRequest[] }> {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12)); const plaintext = await file.arrayBuffer();
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext); const rawKey = await crypto.subtle.exportKey('raw', key);
    const metadata: EncryptedFileMetadata = { version: 1, key: this.toBase64(rawKey), iv: this.toBase64(iv), name: file.name.slice(0, 240), type: file.type || 'application/octet-stream', size: file.size, caption: caption?.trim().slice(0, 1000) || undefined };
    const envelopes = await this.encrypt(JSON.stringify(metadata), recipients);
    return { file: new File([ciphertext], `${crypto.randomUUID()}.bin`, { type: 'application/octet-stream' }), envelopes };
  }

  async decryptFile(ciphertext: Blob, envelopes: WorkspaceChatEncryptedEnvelope[]): Promise<{ blob: Blob; name: string; caption?: string }> {
    const value = await this.decrypt(envelopes); if (!value) throw new Error('No attachment key is available on this device.');
    const metadata = JSON.parse(value) as EncryptedFileMetadata; if (metadata.version !== 1 || !metadata.key || !metadata.iv || !metadata.name) throw new Error('Invalid encrypted attachment metadata.');
    const key = await crypto.subtle.importKey('raw', this.fromBase64(metadata.key), { name: 'AES-GCM' }, false, ['decrypt']);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.fromBase64(metadata.iv) }, key, await ciphertext.arrayBuffer());
    return { blob: new Blob([plaintext], { type: metadata.type || 'application/octet-stream' }), name: metadata.name, caption: metadata.caption };
  }

  async createEpochMaterial(recipients: WorkspaceChatDeviceEncryptionKey[]): Promise<{ key: CryptoKey; envelopes: Array<{ recipientUserId: number; recipientDeviceKeyId: string; wrappedKey: string; ephemeralPublicKeyJwk: string }> }> {
    if (!recipients.length) throw new Error('No encryption recipients are available.');
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const ephemeral = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const ephemeralPublicKeyJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', ephemeral.publicKey));
    const envelopes = [];
    for (const recipient of recipients) {
      const publicKey = await crypto.subtle.importKey('jwk', JSON.parse(recipient.publicKeyJwk), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const wrappingKey = await crypto.subtle.deriveKey({ name: 'ECDH', public: publicKey }, ephemeral.privateKey, { name: 'AES-KW', length: 256 }, false, ['wrapKey']);
      const wrappedKey = await crypto.subtle.wrapKey('raw', key, wrappingKey, 'AES-KW');
      envelopes.push({ recipientUserId: recipient.userId, recipientDeviceKeyId: recipient.deviceKeyId, wrappedKey: this.toBase64(wrappedKey), ephemeralPublicKeyJwk });
    }
    return { key, envelopes };
  }

  async installEpochKey(epochId: number, envelope: { recipientDeviceKeyId: string; wrappedKey: string; ephemeralPublicKeyJwk: string }): Promise<CryptoKey> {
    const existing = await this.readStoredKey(`epoch:${epochId}`); if (existing) return existing;
    const identity = await this.readIdentity(); if (!identity || envelope.recipientDeviceKeyId.toLowerCase() !== identity.deviceKeyId.toLowerCase()) throw new Error('This epoch is not addressed to this device.');
    const ephemeralPublic = await crypto.subtle.importKey('jwk', JSON.parse(envelope.ephemeralPublicKeyJwk), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const wrappingKey = await crypto.subtle.deriveKey({ name: 'ECDH', public: ephemeralPublic }, identity.privateKey, { name: 'AES-KW', length: 256 }, false, ['unwrapKey']);
    const key = await crypto.subtle.unwrapKey('raw', this.fromBase64(envelope.wrappedKey), wrappingKey, 'AES-KW', { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await this.writeStoredKey(`epoch:${epochId}`, key); return key;
  }

  async storeCreatedEpochKey(epochId: number, key: CryptoKey): Promise<void> { await this.writeStoredKey(`epoch:${epochId}`, key); }

  async encryptWithEpoch(epochId: number, plaintext: string): Promise<{ encryptedPayload: string; encryptionNonce: string }> {
    const key = await this.readStoredKey(`epoch:${epochId}`); if (!key) throw new Error('The conversation key is unavailable on this device.');
    const iv = crypto.getRandomValues(new Uint8Array(12)); const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext));
    return { encryptedPayload: this.toBase64(encrypted), encryptionNonce: this.toBase64(iv) };
  }

  async decryptWithEpoch(epochId: number, encryptedPayload: string, encryptionNonce: string): Promise<string | null> {
    const key = await this.readStoredKey(`epoch:${epochId}`); if (!key) return null;
    try { const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.fromBase64(encryptionNonce) }, key, this.fromBase64(encryptedPayload)); return new TextDecoder().decode(plain); }
    catch { return null; }
  }

  private async readStoredKey(key: string): Promise<CryptoKey | null> {
    const database = await this.openDatabase();
    try { return await new Promise((resolve, reject) => { const request = database.transaction(this.storeName, 'readonly').objectStore(this.storeName).get(key); request.onsuccess = () => resolve(request.result || null); request.onerror = () => reject(request.error); }); }
    finally { database.close(); }
  }

  private async writeStoredKey(key: string, value: CryptoKey): Promise<void> {
    const database = await this.openDatabase();
    try { await new Promise<void>((resolve, reject) => { const request = database.transaction(this.storeName, 'readwrite').objectStore(this.storeName).put(value, key); request.onsuccess = () => resolve(); request.onerror = () => reject(request.error); }); }
    finally { database.close(); }
  }

  private async openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.databaseName, 1);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(this.storeName)) request.result.createObjectStore(this.storeName); };
      request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
  }

  private async readIdentity(): Promise<StoredDeviceIdentity | null> {
    const database = await this.openDatabase();
    try { return await new Promise((resolve, reject) => { const request = database.transaction(this.storeName, 'readonly').objectStore(this.storeName).get(this.identityKey()); request.onsuccess = () => resolve(request.result || null); request.onerror = () => reject(request.error); }); }
    finally { database.close(); }
  }

  private async writeIdentity(identity: StoredDeviceIdentity): Promise<void> {
    const database = await this.openDatabase();
    try { await new Promise<void>((resolve, reject) => { const request = database.transaction(this.storeName, 'readwrite').objectStore(this.storeName).put(identity, this.identityKey()); request.onsuccess = () => resolve(); request.onerror = () => reject(request.error); }); }
    finally { database.close(); }
  }

  private toBase64(value: ArrayBuffer | ArrayBufferView): string { const bytes = value instanceof ArrayBuffer ? new Uint8Array(value) : new Uint8Array(value.buffer, value.byteOffset, value.byteLength); let binary = ''; bytes.forEach(byte => binary += String.fromCharCode(byte)); return btoa(binary); }
  private fromBase64(value: string): ArrayBuffer { return Uint8Array.from(atob(value), character => character.charCodeAt(0)).buffer; }
  private identityKey(): string { const scope = this.auth.currentUserId() || this.auth.currentUserEmail().trim().toLowerCase() || 'anonymous'; return `workspace-chat-v2:${scope}`; }
  private deviceName(): string { const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || 'Browser'; return `${platform} · ${/Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop'} browser`.slice(0, 120); }
}
