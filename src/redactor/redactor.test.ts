import { describe, it, expect } from "vitest";
import { redact } from "./redactor.js";
import { Mapper } from "./mapper.js";
import type { Span } from "../types.js";

describe("Redactor", () => {
  it("replaces spans with placeholders", () => {
    const text = "Email me at alice@corp.com or call 555-123-4567";
    const spans: Span[] = [
      { start: 12, end: 26, entityType: "EMAIL", text: "alice@corp.com", source: "email", confidence: 0.95 },
      { start: 35, end: 47, entityType: "PHONE", text: "555-123-4567", source: "phone", confidence: 0.9 },
    ];

    const mapper = new Mapper();
    const mapping = mapper.createMapping(spans);
    const result = redact(text, spans, mapping, false);

    expect(result).toBe("Email me at [EMAIL_1] or call [PHONE_1]");
  });

  it("returns original text when no spans", () => {
    const text = "Nothing sensitive here";
    const mapper = new Mapper();
    const mapping = mapper.createMapping([]);
    const result = redact(text, [], mapping);
    expect(result).toBe(text);
  });

  it("handles spans at start and end of text", () => {
    const text = "alice@test.com is my email";
    const spans: Span[] = [
      { start: 0, end: 14, entityType: "EMAIL", text: "alice@test.com", source: "email", confidence: 0.95 },
    ];

    const mapper = new Mapper();
    const mapping = mapper.createMapping(spans);
    const result = redact(text, spans, mapping, false);

    expect(result).toBe("[EMAIL_1] is my email");
  });

  it("numbers placeholders per entity type", () => {
    const text = "a@b.com and c@d.com and 123-45-6789";
    const spans: Span[] = [
      { start: 0, end: 7, entityType: "EMAIL", text: "a@b.com", source: "email", confidence: 0.95 },
      { start: 12, end: 19, entityType: "EMAIL", text: "c@d.com", source: "email", confidence: 0.95 },
      { start: 24, end: 35, entityType: "SSN", text: "123-45-6789", source: "ssn", confidence: 0.95 },
    ];

    const mapper = new Mapper();
    const mapping = mapper.createMapping(spans);
    const result = redact(text, spans, mapping, false);

    expect(result).toBe("[EMAIL_1] and [EMAIL_2] and [SSN_1]");
  });

  it("appends AI instruction by default", () => {
    const text = "Contact John at john@test.com";
    const spans: Span[] = [
      { start: 8, end: 12, entityType: "PERSON", text: "John", source: "ner", confidence: 0.9 },
      { start: 16, end: 28, entityType: "EMAIL", text: "john@test.com", source: "email", confidence: 0.95 },
    ];

    const mapper = new Mapper();
    const mapping = mapper.createMapping(spans);
    const result = redact(text, spans, mapping);

    expect(result).toContain("Contact [PERSON_1] at [EMAIL_1]");
    expect(result).toContain("---");
    expect(result).toContain("[PERSON_1], [EMAIL_1]");
    expect(result).toContain("keep them exactly as-is");
    expect(result).toContain("restored to the original values");
  });

  it("omits instruction when appendInstruction is false", () => {
    const text = "Contact john@test.com";
    const spans: Span[] = [
      { start: 8, end: 21, entityType: "EMAIL", text: "john@test.com", source: "email", confidence: 0.95 },
    ];

    const mapper = new Mapper();
    const mapping = mapper.createMapping(spans);
    const result = redact(text, spans, mapping, false);

    expect(result).toBe("Contact [EMAIL_1]");
    expect(result).not.toContain("---");
  });
});

describe("Mapper", () => {
  it("creates and retrieves mappings", () => {
    const mapper = new Mapper();
    const spans: Span[] = [
      { start: 0, end: 7, entityType: "EMAIL", text: "a@b.com", source: "email", confidence: 0.95 },
    ];

    const mapping = mapper.createMapping(spans);
    expect(mapping.id).toBeTruthy();
    expect(mapping.entries).toHaveLength(1);
    expect(mapping.entries[0].placeholder).toBe("[EMAIL_1]");
    expect(mapping.entries[0].original).toBe("a@b.com");

    const retrieved = mapper.getMapping(mapping.id);
    expect(retrieved).toBeDefined();
    expect(retrieved!.id).toBe(mapping.id);
  });

  it("returns undefined for unknown mapping id", () => {
    const mapper = new Mapper();
    expect(mapper.getMapping("nonexistent")).toBeUndefined();
  });
});
