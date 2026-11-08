const privateKeys = ['workspace-chat-conversation-drafts-v1', 'workspace-chat-offline-outbox', 'workspace-chat-quick-replies'];
export function isPrivateApplicationKey(key: string): boolean { return privateKeys.includes(key); }

export function stateDeviceId(): string {
  let id = localStorage.getItem('prista:state-device');
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('prista:state-device', id); }
  return id;
}

async function deviceKey(scope: string): Promise<CryptoKey> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('prista-private-application-state', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('keys');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const read = () => new Promise<CryptoKey | undefined>((resolve, reject) => {
      const request = db.transaction('keys', 'readonly').objectStore('keys').get(scope);
      request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    const existing = await read();
    if (existing) return existing;
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('keys', 'readwrite');
      transaction.objectStore('keys').add(key, scope);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => transaction.error?.name === 'ConstraintError' ? resolve() : reject(transaction.error);
      transaction.onerror = event => { if (transaction.error?.name === 'ConstraintError') event.preventDefault(); };
    });
    // Another tab can win creation. Always read the committed key.
    const committed = await read();
    if (!committed) throw new Error('Private application state key could not be stored.');
    return committed;
  } finally { db.close(); }
}

function base64(bytes: Uint8Array): string {
  let text = '';
  for (let index = 0; index < bytes.length; index += 32768) text += String.fromCharCode(...bytes.subarray(index, index + 32768));
  return btoa(text);
}
function bytes(value: string): Uint8Array<ArrayBuffer> { return Uint8Array.from(atob(value), c => c.charCodeAt(0)); }

export async function encryptApplicationState(scope: string, key: string, value: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(`${scope}:${key}`) },
    await deviceKey(scope), new TextEncoder().encode(value));
  return `encrypted:v1:${base64(iv)}.${base64(new Uint8Array(cipher))}`;
}

export async function decryptApplicationState(scope: string, key: string, value: string): Promise<string> {
  if (!value.startsWith('encrypted:v1:')) throw new Error('Private application state must be encrypted.');
  const [iv, cipher] = value.slice('encrypted:v1:'.length).split('.');
  const result = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv), additionalData: new TextEncoder().encode(`${scope}:${key}`) },
    await deviceKey(scope), bytes(cipher));
  return new TextDecoder().decode(result);
}

export function privateLocalKey(serverKey: string): string | null {
  if (!serverKey.includes(':device:')) return null;
  for (const key of privateKeys) if (serverKey === `${key}:device:${stateDeviceId()}`) return key;
  return null;
}
