import type { Detector } from "../detector.js";
import type { CustomRule, DetectionResult, Span } from "../../types.js";

export class CustomRuleDetector implements Detector {
  readonly name = "custom";
  private rules: CustomRule[];

  constructor(rules: CustomRule[]) {
    this.rules = rules;
  }

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const rule of this.rules) {
      const flags = (rule.flags ?? "g").includes("g")
        ? rule.flags ?? "g"
        : (rule.flags ?? "") + "g";

      const regex = new RegExp(rule.pattern, flags);

      for (const match of text.matchAll(regex)) {
        spans.push({
          start: match.index!,
          end: match.index! + match[0].length,
          entityType: rule.entityType,
          text: match[0],
          source: `custom:${rule.name}`,
          confidence: 0.8,
        });
      }
    }

    return { spans };
  }
}
