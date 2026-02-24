import { describe, it, expect } from "vitest";
import { ApiKeyDetector } from "./apiKey.js";

describe("ApiKeyDetector", () => {
  const detector = new ApiKeyDetector();

  it("detects AWS access key", () => {
    const result = detector.detect("aws_key = AKIAIOSFODNN7EXAMPLE");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].entityType).toBe("API_KEY");
    expect(result.spans[0].text).toBe("AKIAIOSFODNN7EXAMPLE");
  });

  it("detects GitHub token", () => {
    const result = detector.detect("token: ghp_ABCDEFabcdef1234567890abcdef1234567890");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toMatch(/^ghp_/);
  });

  it("detects Stripe secret key", () => {
    const result = detector.detect("sk_live_1234567890abcdefghijklmn");
    expect(result.spans).toHaveLength(1);
  });

  it("detects Bearer tokens", () => {
    const result = detector.detect("Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0");
    expect(result.spans.some((s) => s.text.startsWith("Bearer"))).toBe(true);
  });

  it("detects generic api_key assignments", () => {
    const result = detector.detect('api_key = "sk_Xk9f3mZpQ7wR2nL5vBcYjA8T"');
    expect(result.spans.length).toBeGreaterThanOrEqual(1);
  });
});
