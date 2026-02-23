import { describe, it, expect } from "vitest";
import { CreditCardDetector } from "./creditCard.js";

describe("CreditCardDetector", () => {
  const detector = new CreditCardDetector();

  it("detects valid Visa card number", () => {
    const result = detector.detect("Card: 4111 1111 1111 1111");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].entityType).toBe("CREDIT_CARD");
  });

  it("detects valid card with dashes", () => {
    const result = detector.detect("4111-1111-1111-1111");
    expect(result.spans).toHaveLength(1);
  });

  it("rejects numbers that fail Luhn check", () => {
    const result = detector.detect("1234 5678 9012 3456");
    expect(result.spans).toHaveLength(0);
  });

  it("detects Mastercard number", () => {
    // Valid test MC number
    const result = detector.detect("5500 0000 0000 0004");
    expect(result.spans).toHaveLength(1);
  });
});
