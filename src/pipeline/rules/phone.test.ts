import { describe, it, expect } from "vitest";
import { PhoneDetector } from "./phone.js";

describe("PhoneDetector", () => {
  const detector = new PhoneDetector();

  it("detects US phone with dashes", () => {
    const result = detector.detect("Call 555-123-4567 now");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("555-123-4567");
    expect(result.spans[0].entityType).toBe("PHONE");
  });

  it("detects phone with parentheses", () => {
    const result = detector.detect("Phone: (555) 123-4567");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("(555) 123-4567");
  });

  it("detects phone with country code", () => {
    const result = detector.detect("Intl: +1-555-123-4567");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("+1-555-123-4567");
  });

  it("detects phone with dots", () => {
    const result = detector.detect("555.123.4567");
    expect(result.spans).toHaveLength(1);
  });

  it("returns no spans for short numbers", () => {
    const result = detector.detect("Call 123-456");
    expect(result.spans).toHaveLength(0);
  });
});
