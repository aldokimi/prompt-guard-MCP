import { describe, it, expect } from "vitest";
import { aggregateSpans, filterAllowlisted } from "./aggregator.js";
import type { Span } from "../types.js";

function span(start: number, end: number, confidence = 0.9, entityType = "EMAIL" as const): Span {
  return {
    start,
    end,
    entityType,
    text: `text_${start}_${end}`,
    source: "test",
    confidence,
  };
}

describe("aggregateSpans", () => {
  it("returns empty array for no spans", () => {
    expect(aggregateSpans([])).toEqual([]);
  });

  it("returns single span unchanged", () => {
    const spans = [span(0, 10)];
    expect(aggregateSpans(spans)).toHaveLength(1);
  });

  it("preserves non-overlapping spans", () => {
    const spans = [span(0, 5), span(10, 15), span(20, 25)];
    expect(aggregateSpans(spans)).toHaveLength(3);
  });

  it("merges overlapping spans, keeping higher confidence", () => {
    const low = span(0, 10, 0.5);
    const high = span(3, 8, 0.9);
    const result = aggregateSpans([low, high]);
    expect(result).toHaveLength(1);
    expect(result[0].confidence).toBe(0.9);
  });

  it("keeps first span if overlapping spans have equal confidence", () => {
    const first = span(0, 10, 0.9);
    const second = span(5, 15, 0.9);
    const result = aggregateSpans([first, second]);
    expect(result).toHaveLength(1);
    expect(result[0].start).toBe(0);
  });

  it("sorts spans by start position", () => {
    const result = aggregateSpans([span(20, 25), span(0, 5), span(10, 15)]);
    expect(result[0].start).toBe(0);
    expect(result[1].start).toBe(10);
    expect(result[2].start).toBe(20);
  });
});

describe("filterAllowlisted", () => {
  it("removes allowlisted values (case-insensitive)", () => {
    const spans: Span[] = [
      { start: 0, end: 8, entityType: "PERSON", text: "John Doe", source: "ner", confidence: 0.8 },
      { start: 20, end: 33, entityType: "EMAIL", text: "test@test.com", source: "email", confidence: 0.95 },
    ];
    const result = filterAllowlisted(spans, ["john doe"]);
    expect(result).toHaveLength(1);
    expect(result[0].entityType).toBe("EMAIL");
  });

  it("returns all spans when allowlist is empty", () => {
    const spans = [span(0, 5), span(10, 15)];
    expect(filterAllowlisted(spans, [])).toHaveLength(2);
  });
});
