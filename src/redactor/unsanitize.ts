import type { MappingRecord } from "./mapper.js";

export interface UnsanitizeResult {
  restored: string;
  replacementsCount: number;
  replacements: Array<{
    placeholder: string;
    original: string;
    entityType: string;
  }>;
}

/**
 * Replaces placeholders like [PERSON_1], [EMAIL_1] in AI-generated text
 * with the original sensitive values from the encrypted vault mapping.
 */
export function unsanitize(
  text: string,
  mapping: MappingRecord,
): UnsanitizeResult {
  let restored = text;
  const replacements: UnsanitizeResult["replacements"] = [];

  for (const entry of mapping.entries) {
    if (restored.includes(entry.placeholder)) {
      restored = restored.replaceAll(entry.placeholder, entry.original);
      replacements.push({
        placeholder: entry.placeholder,
        original: entry.original,
        entityType: entry.entityType,
      });
    }
  }

  return {
    restored,
    replacementsCount: replacements.length,
    replacements,
  };
}
