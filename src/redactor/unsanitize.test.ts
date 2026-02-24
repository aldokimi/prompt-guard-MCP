import { describe, it, expect } from "vitest";
import { unsanitize } from "./unsanitize.js";
import type { MappingRecord } from "./mapper.js";

function makeMappingRecord(entries: MappingRecord["entries"]): MappingRecord {
  return {
    id: "test-id",
    entries,
    createdAt: new Date(),
  };
}

describe("unsanitize", () => {
  it("replaces placeholders with original values", () => {
    const mapping = makeMappingRecord([
      { placeholder: "[PERSON_1]", original: "John", entityType: "PERSON" },
      { placeholder: "[EMAIL_1]", original: "john@gmail.com", entityType: "EMAIL" },
    ]);

    const result = unsanitize(
      "Hello [PERSON_1], your email [EMAIL_1] has been noted.",
      mapping,
    );

    expect(result.restored).toBe("Hello John, your email john@gmail.com has been noted.");
    expect(result.replacementsCount).toBe(2);
  });

  it("handles AI responses that reuse placeholders multiple times", () => {
    const mapping = makeMappingRecord([
      { placeholder: "[PERSON_1]", original: "John", entityType: "PERSON" },
    ]);

    const result = unsanitize(
      "Nice to meet you, I am not [PERSON_1], and [PERSON_1] is not here.",
      mapping,
    );

    expect(result.restored).toBe("Nice to meet you, I am not John, and John is not here.");
    expect(result.replacementsCount).toBe(1);
  });

  it("returns text unchanged when no placeholders match", () => {
    const mapping = makeMappingRecord([
      { placeholder: "[PERSON_1]", original: "John", entityType: "PERSON" },
    ]);

    const result = unsanitize("This is just normal text.", mapping);

    expect(result.restored).toBe("This is just normal text.");
    expect(result.replacementsCount).toBe(0);
  });

  it("handles multiple entity types", () => {
    const mapping = makeMappingRecord([
      { placeholder: "[PERSON_1]", original: "John", entityType: "PERSON" },
      { placeholder: "[EMAIL_1]", original: "john@gmail.com", entityType: "EMAIL" },
      { placeholder: "[PHONE_1]", original: "555-123-4567", entityType: "PHONE" },
      { placeholder: "[CREDENTIAL_1]", original: 'key: "THIOSKEUY"', entityType: "CREDENTIAL" },
    ]);

    const aiResponse = "I see [PERSON_1] has [EMAIL_1] and can be reached at [PHONE_1]. The [CREDENTIAL_1] should be rotated.";
    const result = unsanitize(aiResponse, mapping);

    expect(result.restored).toContain("John");
    expect(result.restored).toContain("john@gmail.com");
    expect(result.restored).toContain("555-123-4567");
    expect(result.restored).toContain("THIOSKEUY");
    expect(result.replacementsCount).toBe(4);
  });

  it("reports which placeholders were replaced", () => {
    const mapping = makeMappingRecord([
      { placeholder: "[PERSON_1]", original: "John", entityType: "PERSON" },
      { placeholder: "[EMAIL_1]", original: "john@gmail.com", entityType: "EMAIL" },
    ]);

    const result = unsanitize("Hello [PERSON_1]", mapping);

    expect(result.replacements).toHaveLength(1);
    expect(result.replacements[0].placeholder).toBe("[PERSON_1]");
    expect(result.replacements[0].original).toBe("John");
    expect(result.replacements[0].entityType).toBe("PERSON");
  });

  it("handles the user's exact example flow", () => {
    const mapping = makeMappingRecord([
      { placeholder: "[PERSON_1]", original: "John", entityType: "PERSON" },
      { placeholder: "[EMAIL_1]", original: "john@gmail.ocm", entityType: "EMAIL" },
    ]);

    const aiResponse = "Nice to meet you, I am not [PERSON_1], and my email is not [EMAIL_1]";
    const result = unsanitize(aiResponse, mapping);

    expect(result.restored).toBe(
      "Nice to meet you, I am not John, and my email is not john@gmail.ocm",
    );
    expect(result.replacementsCount).toBe(2);
  });
});
