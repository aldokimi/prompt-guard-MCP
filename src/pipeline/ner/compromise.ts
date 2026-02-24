import nlp from "compromise";
import type { Detector } from "../detector.js";
import type { DetectionResult, EntityType, Span } from "../../types.js";

interface NerMapping {
  tag: string;
  entityType: EntityType;
  confidence: number;
}

const NER_MAPPINGS: NerMapping[] = [
  { tag: "Person", entityType: "PERSON", confidence: 0.8 },
  { tag: "Organization", entityType: "ORGANIZATION", confidence: 0.75 },
  { tag: "Place", entityType: "LOCATION", confidence: 0.7 },
];

export class CompromiseDetector implements Detector {
  readonly name = "ner";

  detect(text: string): DetectionResult {
    const doc = nlp(text);
    const spans: Span[] = [];
    const usedOffsets = new Set<number>();

    for (const mapping of NER_MAPPINGS) {
      const matches = doc.match(`#${mapping.tag}+`);

      matches.forEach((m) => {
        const matched = (m as any).text() as string;
        if (!matched || matched.length < 2) return;

        if (matched.split(/\s+/).length === 1 && matched[0] === matched[0].toLowerCase()) {
          return;
        }

        // Search from successive positions to handle duplicate entity text
        let searchFrom = 0;
        let offset = text.indexOf(matched, searchFrom);
        while (offset !== -1 && usedOffsets.has(offset)) {
          searchFrom = offset + 1;
          offset = text.indexOf(matched, searchFrom);
        }
        if (offset === -1) return;

        usedOffsets.add(offset);

        spans.push({
          start: offset,
          end: offset + matched.length,
          entityType: mapping.entityType,
          text: matched,
          source: this.name,
          confidence: mapping.confidence,
        });
      });
    }

    return { spans };
  }
}
