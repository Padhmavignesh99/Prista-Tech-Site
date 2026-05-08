import { Injectable, signal } from '@angular/core';

export type DraftUserAddress = {
  id: number;
  addressLine: string;
  area: string;
  landmark: string;
  countryId: number;
  countryName: string;
  stateId: number;
  stateName: string;
  pincode: string;
  isDefault: boolean;
};

type DraftState = {
  nextId: number;
  items: DraftUserAddress[];
};

const storageKey = 'admin_user_address_drafts_v1';

function safeParse(value: string | null): DraftState | null {
  if (!value) {
    return null;
  }
  try {
    const raw = JSON.parse(value);
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    const nextId = Number((raw as any).nextId);
    const items = Array.isArray((raw as any).items) ? (raw as any).items : [];
    if (!Number.isFinite(nextId) || nextId < 1) {
      return null;
    }
    return { nextId, items };
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AdminUserAddressDraftService {
  readonly items = signal<DraftUserAddress[]>([]);
  private nextId = 1;

  constructor() {
    const restored = safeParse(sessionStorage.getItem(storageKey));
    if (restored) {
      this.nextId = restored.nextId;
      this.items.set(restored.items as DraftUserAddress[]);
    }
  }

  clear(): void {
    this.nextId = 1;
    this.items.set([]);
    sessionStorage.removeItem(storageKey);
  }

  add(address: Omit<DraftUserAddress, 'id'>): void {
    const item: DraftUserAddress = { ...address, id: this.nextId++ };
    this.items.update((items) => {
      const next = [...items, item];
      return item.isDefault ? next.map((x) => (x.id === item.id ? x : { ...x, isDefault: false })) : next;
    });
    this.persist();
  }

  update(id: number, patch: Omit<DraftUserAddress, 'id'>): void {
    this.items.update((items) => {
      const updated = items.map((x) => (x.id === id ? { ...patch, id } : x));
      return patch.isDefault ? updated.map((x) => (x.id === id ? x : { ...x, isDefault: false })) : updated;
    });
    this.persist();
  }

  remove(id: number): void {
    this.items.update((items) => items.filter((x) => x.id !== id));
    this.persist();
  }

  private persist(): void {
    const state: DraftState = { nextId: this.nextId, items: this.items() };
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  }
}

