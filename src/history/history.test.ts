import { describe, it, expect } from "vitest";
import { History } from "./history.js";

describe("History", () => {
  it("records sanitize entries", () => {
    const history = new History();
    const entry = history.record(
      "sanitize",
      "Hello John at john@test.com",
      "Hello [PERSON_1] at [EMAIL_1]",
      [
        { type: "PERSON", placeholder: "[PERSON_1]" },
        { type: "EMAIL", placeholder: "[EMAIL_1]" },
      ],
      "vault-123",
    );

    expect(entry.id).toBe(1);
    expect(entry.action).toBe("sanitize");
    expect(entry.input).toBe("Hello John at john@test.com");
    expect(entry.output).toBe("Hello [PERSON_1] at [EMAIL_1]");
    expect(entry.mappingId).toBe("vault-123");
    expect(entry.detectionsCount).toBe(2);
    expect(entry.timestamp).toBeTruthy();
  });

  it("records unsanitize entries", () => {
    const history = new History();
    const entry = history.record(
      "unsanitize",
      "Hello [PERSON_1]",
      "Hello John",
      [{ type: "PERSON", placeholder: "[PERSON_1]" }],
      "vault-123",
    );

    expect(entry.action).toBe("unsanitize");
    expect(entry.output).toBe("Hello John");
  });

  it("returns all entries in reverse chronological order", () => {
    const history = new History();
    history.record("sanitize", "a", "b", []);
    history.record("unsanitize", "c", "d", []);
    history.record("sanitize", "e", "f", []);

    const all = history.getAll();
    expect(all).toHaveLength(3);
    expect(all[0].id).toBe(3);
    expect(all[1].id).toBe(2);
    expect(all[2].id).toBe(1);
  });

  it("filters by action", () => {
    const history = new History();
    history.record("sanitize", "a", "b", []);
    history.record("unsanitize", "c", "d", []);
    history.record("sanitize", "e", "f", []);

    const sanitizeOnly = history.getByAction("sanitize");
    expect(sanitizeOnly).toHaveLength(2);
    expect(sanitizeOnly.every((e) => e.action === "sanitize")).toBe(true);

    const unsanitizeOnly = history.getByAction("unsanitize");
    expect(unsanitizeOnly).toHaveLength(1);
  });

  it("retrieves by id", () => {
    const history = new History();
    history.record("sanitize", "a", "b", []);
    const second = history.record("unsanitize", "c", "d", []);

    expect(history.getById(second.id)).toBeDefined();
    expect(history.getById(second.id)!.action).toBe("unsanitize");
    expect(history.getById(999)).toBeUndefined();
  });

  it("clears history", () => {
    const history = new History();
    history.record("sanitize", "a", "b", []);
    history.record("sanitize", "c", "d", []);
    expect(history.size).toBe(2);

    history.clear();
    expect(history.size).toBe(0);
    expect(history.getAll()).toHaveLength(0);
  });

  it("respects max entries limit", () => {
    const history = new History(3);
    history.record("sanitize", "1", "a", []);
    history.record("sanitize", "2", "b", []);
    history.record("sanitize", "3", "c", []);
    history.record("sanitize", "4", "d", []);

    expect(history.size).toBe(3);
    const all = history.getAll();
    expect(all[0].input).toBe("4");
    expect(all[2].input).toBe("2");
  });

  it("assigns incrementing ids", () => {
    const history = new History();
    const e1 = history.record("sanitize", "a", "b", []);
    const e2 = history.record("sanitize", "c", "d", []);
    const e3 = history.record("unsanitize", "e", "f", []);

    expect(e1.id).toBe(1);
    expect(e2.id).toBe(2);
    expect(e3.id).toBe(3);
  });

  it("stores vault snapshots with entries", () => {
    const history = new History();
    const vault = [
      { placeholder: "[PERSON_1]", entityType: "PERSON" as const, original: "John" },
      { placeholder: "[EMAIL_1]", entityType: "EMAIL" as const, original: "john@test.com" },
    ];

    const entry = history.record(
      "sanitize",
      "Hello John at john@test.com",
      "Hello [PERSON_1] at [EMAIL_1]",
      [
        { type: "PERSON", placeholder: "[PERSON_1]" },
        { type: "EMAIL", placeholder: "[EMAIL_1]" },
      ],
      "vault-456",
      vault,
    );

    expect(entry.vault).toBeDefined();
    expect(entry.vault).toHaveLength(2);
    expect(entry.vault![0].original).toBe("John");
    expect(entry.vault![1].original).toBe("john@test.com");
  });

  it("deletes individual entries by id", () => {
    const history = new History();
    history.record("sanitize", "a", "b", []);
    const e2 = history.record("sanitize", "c", "d", []);
    history.record("sanitize", "e", "f", []);

    expect(history.size).toBe(3);
    expect(history.deleteById(e2.id)).toBe(true);
    expect(history.size).toBe(2);
    expect(history.getById(e2.id)).toBeUndefined();
  });

  it("returns false when deleting non-existent id", () => {
    const history = new History();
    expect(history.deleteById(999)).toBe(false);
  });
});
