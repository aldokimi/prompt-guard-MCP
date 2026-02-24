import { describe, it, expect, vi } from "vitest";
import { Mapper } from "./mapper.js";
import { Vault } from "../vault/vault.js";
import type { Span } from "../types.js";

function makeSpans(): Span[] {
  return [
    { start: 6, end: 10, entityType: "PERSON", text: "John", source: "ner", confidence: 0.9 },
    { start: 20, end: 34, entityType: "EMAIL", text: "john@gmail.com", source: "email", confidence: 0.95 },
  ];
}

describe("Mapper with Vault encryption", () => {
  it("stores and retrieves mappings through encryption", () => {
    const mapper = new Mapper();
    const spans = makeSpans();

    const record = mapper.createMapping(spans);
    expect(record.id).toBeTruthy();
    expect(record.entries).toHaveLength(2);
    expect(record.entries[0].placeholder).toBe("[PERSON_1]");
    expect(record.entries[0].original).toBe("John");
    expect(record.entries[1].placeholder).toBe("[EMAIL_1]");
    expect(record.entries[1].original).toBe("john@gmail.com");

    const retrieved = mapper.getMapping(record.id);
    expect(retrieved).toBeDefined();
    expect(retrieved!.entries).toEqual(record.entries);
  });

  it("returns undefined for non-existent mapping", () => {
    const mapper = new Mapper();
    expect(mapper.getMapping("non-existent")).toBeUndefined();
  });

  it("evicts expired mappings", () => {
    const mapper = new Mapper(100); // 100ms TTL
    const record = mapper.createMapping(makeSpans());

    expect(mapper.getMapping(record.id)).toBeDefined();

    vi.useFakeTimers();
    vi.advanceTimersByTime(200);

    expect(mapper.getMapping(record.id)).toBeUndefined();

    vi.useRealTimers();
  });

  it("uses a shared vault for all mappings", () => {
    const vault = new Vault({ masterSecret: "shared-secret" });
    const mapper = new Mapper(undefined, undefined, vault);

    const r1 = mapper.createMapping(makeSpans());
    const r2 = mapper.createMapping(makeSpans());

    expect(mapper.getMapping(r1.id)).toBeDefined();
    expect(mapper.getMapping(r2.id)).toBeDefined();
    expect(mapper.getMapping(r1.id)!.entries[0].original).toBe("John");
    expect(mapper.getMapping(r2.id)!.entries[0].original).toBe("John");
  });

  it("data at rest is encrypted (not stored as plaintext)", () => {
    const vault = new Vault({ masterSecret: "test" });
    const encryptSpy = vi.spyOn(vault, "encrypt");
    const mapper = new Mapper(undefined, undefined, vault);

    mapper.createMapping(makeSpans());

    expect(encryptSpy).toHaveBeenCalledTimes(1);
    const encryptedArg = encryptSpy.mock.results[0].value;
    expect(encryptedArg).not.toContain("John");
    expect(encryptedArg).not.toContain("john@gmail.com");
  });
});
