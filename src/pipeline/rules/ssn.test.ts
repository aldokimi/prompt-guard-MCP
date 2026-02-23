import { describe, it, expect } from "vitest";
import { SSNDetector } from "./ssn.js";

describe("SSNDetector", () => {
  const detector = new SSNDetector();

  it("detects valid SSN with dashes", () => {
    const result = detector.detect("SSN: 123-45-6789");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("123-45-6789");
    expect(result.spans[0].entityType).toBe("SSN");
  });

  it("detects SSN with spaces", () => {
    const result = detector.detect("SSN: 123 45 6789");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("123 45 6789");
  });

  it("rejects SSN starting with 000", () => {
    const result = detector.detect("000-12-3456");
    expect(result.spans).toHaveLength(0);
  });

  it("rejects SSN starting with 666", () => {
    const result = detector.detect("666-12-3456");
    expect(result.spans).toHaveLength(0);
  });

  it("rejects SSN starting with 900+", () => {
    const result = detector.detect("900-12-3456");
    expect(result.spans).toHaveLength(0);
  });

  it("rejects SSN with group 00", () => {
    const result = detector.detect("123-00-3456");
    expect(result.spans).toHaveLength(0);
  });
});
