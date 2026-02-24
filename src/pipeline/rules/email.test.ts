import { describe, it, expect } from "vitest";
import { EmailDetector } from "./email.js";

describe("EmailDetector", () => {
  const detector = new EmailDetector();

  it("detects simple email addresses", () => {
    const result = detector.detect("Contact us at hello@example.com for info.");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("hello@example.com");
    expect(result.spans[0].entityType).toBe("EMAIL");
  });

  it("detects multiple emails", () => {
    const result = detector.detect("Send to alice@corp.io and bob@company.org");
    expect(result.spans).toHaveLength(2);
    expect(result.spans[0].text).toBe("alice@corp.io");
    expect(result.spans[1].text).toBe("bob@company.org");
  });

  it("handles emails with dots and plus signs", () => {
    const result = detector.detect("user.name+tag@example.co.uk");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("user.name+tag@example.co.uk");
  });

  it("returns no spans for text without emails", () => {
    const result = detector.detect("No emails here, just regular text.");
    expect(result.spans).toHaveLength(0);
  });

  it("records correct positions", () => {
    const text = "Email: test@test.com";
    const result = detector.detect(text);
    expect(result.spans[0].start).toBe(7);
    expect(result.spans[0].end).toBe(20);
    expect(text.slice(result.spans[0].start, result.spans[0].end)).toBe("test@test.com");
  });
});
