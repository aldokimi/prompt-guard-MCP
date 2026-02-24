import { randomUUID } from "node:crypto";
import type { Span, EntityType } from "../types.js";
import { Vault } from "../vault/vault.js";

export interface MappingEntry {
  placeholder: string;
  original: string;
  entityType: EntityType;
}

export interface MappingRecord {
  id: string;
  entries: MappingEntry[];
  createdAt: Date;
}

interface EncryptedRecord {
  id: string;
  ciphertext: string;
  createdAt: Date;
}

const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour
const DEFAULT_MAX_SIZE = 1000;

/**
 * Stores mappings between placeholders and original values.
 * All sensitive data (original text) is encrypted at rest using AES-256-GCM
 * via the Vault. Decryption happens only when retrieving a mapping.
 *
 * Records are evicted after a configurable TTL and the store is
 * capped at a maximum size to prevent unbounded memory growth.
 */
export class Mapper {
  private store = new Map<string, EncryptedRecord>();
  private ttlMs: number;
  private maxSize: number;
  private vault: Vault;

  constructor(ttlMs = DEFAULT_TTL_MS, maxSize = DEFAULT_MAX_SIZE, vault?: Vault) {
    this.ttlMs = ttlMs;
    this.maxSize = maxSize;
    this.vault = vault ?? new Vault();
  }

  createMapping(spans: Span[]): MappingRecord {
    this.evictExpired();

    if (this.store.size >= this.maxSize) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }

    const id = randomUUID();
    const counters = new Map<EntityType, number>();
    const entries: MappingEntry[] = [];

    for (const span of spans) {
      const count = (counters.get(span.entityType) ?? 0) + 1;
      counters.set(span.entityType, count);

      entries.push({
        placeholder: `[${span.entityType}_${count}]`,
        original: span.text,
        entityType: span.entityType,
      });
    }

    const record: MappingRecord = { id, entries, createdAt: new Date() };

    const ciphertext = this.vault.encrypt(JSON.stringify(entries));
    this.store.set(id, { id, ciphertext, createdAt: record.createdAt });

    return record;
  }

  getMapping(id: string): MappingRecord | undefined {
    const encrypted = this.store.get(id);
    if (!encrypted) return undefined;

    if (Date.now() - encrypted.createdAt.getTime() > this.ttlMs) {
      this.store.delete(id);
      return undefined;
    }

    const entries: MappingEntry[] = JSON.parse(this.vault.decrypt(encrypted.ciphertext));
    return { id: encrypted.id, entries, createdAt: encrypted.createdAt };
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [key, record] of this.store) {
      if (now - record.createdAt.getTime() > this.ttlMs) {
        this.store.delete(key);
      }
    }
  }
}
