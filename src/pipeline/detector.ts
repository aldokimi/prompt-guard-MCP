import type { DetectionResult } from "../types.js";

export interface Detector {
  readonly name: string;
  detect(text: string): DetectionResult;
}
