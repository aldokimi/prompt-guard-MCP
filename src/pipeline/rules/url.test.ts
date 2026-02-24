import { describe, it, expect } from "vitest";
import { UrlDetector } from "./url.js";

describe("UrlDetector", () => {
  const detector = new UrlDetector();

  it("detects internal URLs", () => {
    const result = detector.detect("Deploy to https://internal.corp.net/api/v2");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].entityType).toBe("URL");
  });

  it("skips common public URLs", () => {
    const result = detector.detect("See https://github.com/org/repo for docs");
    expect(result.spans).toHaveLength(0);
  });

  it("skips stackoverflow and google", () => {
    const result = detector.detect(
      "Check https://stackoverflow.com/q/123 and https://google.com/search",
    );
    expect(result.spans).toHaveLength(0);
  });

  it("detects non-public URLs", () => {
    const result = detector.detect("Dashboard: https://admin.mycompany.io/dashboard");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("https://admin.mycompany.io/dashboard");
  });
});
