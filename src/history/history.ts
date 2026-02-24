import type { EntityType } from "../types.js";

export type HistoryAction = "sanitize" | "unsanitize";

export interface HistoryDetection {
  type: EntityType;
  placeholder: string;
}

export interface HistoryEntry {
  id: number;
  action: HistoryAction;
  timestamp: string;
  input: string;
  output: string;
  mappingId?: string;
  detectionsCount: number;
  detections: HistoryDetection[];
}

const DEFAULT_MAX_ENTRIES = 500;

export class History {
  private entries: HistoryEntry[] = [];
  private nextId = 1;
  private maxEntries: number;

  constructor(maxEntries = DEFAULT_MAX_ENTRIES) {
    this.maxEntries = maxEntries;
  }

  record(
    action: HistoryAction,
    input: string,
    output: string,
    detections: HistoryDetection[],
    mappingId?: string,
  ): HistoryEntry {
    if (this.entries.length >= this.maxEntries) {
      this.entries.shift();
    }

    const entry: HistoryEntry = {
      id: this.nextId++,
      action,
      timestamp: new Date().toISOString(),
      input,
      output,
      mappingId,
      detectionsCount: detections.length,
      detections,
    };

    this.entries.push(entry);
    return entry;
  }

  getAll(): HistoryEntry[] {
    return [...this.entries].reverse();
  }

  getById(id: number): HistoryEntry | undefined {
    return this.entries.find((e) => e.id === id);
  }

  getByAction(action: HistoryAction): HistoryEntry[] {
    return this.entries.filter((e) => e.action === action).reverse();
  }

  clear(): void {
    this.entries = [];
  }

  get size(): number {
    return this.entries.length;
  }
}
