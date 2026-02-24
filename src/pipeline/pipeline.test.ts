import { describe, it, expect } from "vitest";
import { Pipeline } from "./pipeline.js";
import type { PromptGuardConfig } from "../types.js";

const defaultConfig: PromptGuardConfig = {
  enabledDetectors: ["email", "phone", "ssn", "creditCard", "apiKey", "credential", "ipAddress", "url", "ner"],
  customRules: [],
  allowlist: [],
};

describe("Pipeline", () => {
  it("detects multiple entity types in a single text", () => {
    const pipeline = new Pipeline(defaultConfig);
    const text =
      "Contact John Smith at john@acme.com or 555-123-4567. " +
      "SSN: 123-45-6789. Server: 10.0.0.1";

    const spans = pipeline.detect(text);

    const types = new Set(spans.map((s) => s.entityType));
    expect(types.has("EMAIL")).toBe(true);
    expect(types.has("PHONE")).toBe(true);
    expect(types.has("SSN")).toBe(true);
    expect(types.has("IP_ADDRESS")).toBe(true);
  });

  it("respects enabledDetectors config", () => {
    const pipeline = new Pipeline({
      ...defaultConfig,
      enabledDetectors: ["email"],
    });

    const text = "Email: test@test.com, Phone: 555-123-4567";
    const spans = pipeline.detect(text);

    expect(spans.every((s) => s.entityType === "EMAIL")).toBe(true);
  });

  it("filters allowlisted values", () => {
    const pipeline = new Pipeline({
      ...defaultConfig,
      allowlist: ["test@test.com"],
    });

    const text = "test@test.com and other@corp.com";
    const spans = pipeline.detect(text);

    expect(spans).toHaveLength(1);
    expect(spans[0].text).toBe("other@corp.com");
  });

  it("supports custom rules", () => {
    const pipeline = new Pipeline({
      ...defaultConfig,
      customRules: [
        {
          name: "Employee ID",
          pattern: "EMP[A-Z]\\d{6}",
          entityType: "CUSTOM",
        },
      ],
    });

    const text = "Employee EMPA123456 reported the issue";
    const spans = pipeline.detect(text);

    expect(spans.some((s) => s.entityType === "CUSTOM")).toBe(true);
    expect(spans.find((s) => s.entityType === "CUSTOM")!.text).toBe("EMPA123456");
  });

  it("returns empty array for clean text", () => {
    const pipeline = new Pipeline({
      ...defaultConfig,
      enabledDetectors: ["email", "phone", "ssn"],
    });

    const text = "This is a normal sentence with no sensitive data.";
    const spans = pipeline.detect(text);
    expect(spans).toHaveLength(0);
  });

  it("detects context-based secrets and passwords", () => {
    const pipeline = new Pipeline(defaultConfig);
    const text =
      'Hello John , this AWS key: "THIOSKEUY" is for you to your email john@gmail.ocm';

    const spans = pipeline.detect(text);
    const types = new Set(spans.map((s) => s.entityType));

    expect(types.has("PERSON")).toBe(true);
    expect(types.has("EMAIL")).toBe(true);
    expect(types.has("CREDENTIAL")).toBe(true);
  });

  it("detects passwords through the full pipeline", () => {
    const pipeline = new Pipeline(defaultConfig);
    const text = 'The database password: "hunter2" and the server is at 192.168.1.100';

    const spans = pipeline.detect(text);
    const types = new Set(spans.map((s) => s.entityType));

    expect(types.has("PASSWORD")).toBe(true);
    expect(types.has("IP_ADDRESS")).toBe(true);
  });

  it("detects connection strings through the full pipeline", () => {
    const pipeline = new Pipeline(defaultConfig);
    const text = "Connect using postgres://admin:secret@db.internal.com:5432/prod";

    const spans = pipeline.detect(text);
    expect(spans.some((s) => s.entityType === "CREDENTIAL")).toBe(true);
  });
});
