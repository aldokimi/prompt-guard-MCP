import { randomUUID } from "node:crypto";
import type { Span, EntityType } from "../types.js";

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

const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour
const DEFAULT_MAX_SIZE = 1000;

/**
 * Stores mappings between placeholders and original values.
 * Each sanitize call produces a MappingRecord keyed by a unique ID,
 * enabling future re-hydration of AI responses.
 *
 * Records are evicted after a configurable TTL and the store is
 * capped at a maximum size to prevent unbounded memory growth.
 */
export class Mapper {
  private store = new Map<string, MappingRecord>();
  private ttlMs: number;
  private maxSize: number;

  constructor(ttlMs = DEFAULT_TTL_MS, maxSize = DEFAULT_MAX_SIZE) {
    this.ttlMs = ttlMs;
    this.maxSize = maxSize;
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
    this.store.set(id, record);
    return record;
  }

  getMapping(id: string): MappingRecord | undefined {
    const record = this.store.get(id);
    if (!record) return undefined;

    if (Date.now() - record.createdAt.getTime() > this.ttlMs) {
      this.store.delete(id);
      return undefined;
    }

    return record;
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
