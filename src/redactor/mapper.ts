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

/**
 * Stores mappings between placeholders and original values.
 * Each sanitize call produces a MappingRecord keyed by a unique ID,
 * enabling future re-hydration of AI responses.
 */
export class Mapper {
  private store = new Map<string, MappingRecord>();

  createMapping(spans: Span[]): MappingRecord {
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
    return this.store.get(id);
  }

  clear(): void {
    this.store.clear();
  }
}
