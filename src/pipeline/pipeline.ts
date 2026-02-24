import type { PromptGuardConfig, Span } from "../types.js";
import type { Detector } from "./detector.js";
import { aggregateSpans, filterAllowlisted } from "./aggregator.js";
import { EmailDetector } from "./rules/email.js";
import { PhoneDetector } from "./rules/phone.js";
import { SSNDetector } from "./rules/ssn.js";
import { CreditCardDetector } from "./rules/creditCard.js";
import { ApiKeyDetector } from "./rules/apiKey.js";
import { IpAddressDetector } from "./rules/ipAddress.js";
import { UrlDetector } from "./rules/url.js";
import { CredentialDetector } from "./rules/credential.js";
import { CustomRuleDetector } from "./rules/custom.js";
import { CompromiseDetector } from "./ner/compromise.js";

const DETECTOR_REGISTRY: Record<string, () => Detector> = {
  email: () => new EmailDetector(),
  phone: () => new PhoneDetector(),
  ssn: () => new SSNDetector(),
  creditCard: () => new CreditCardDetector(),
  apiKey: () => new ApiKeyDetector(),
  credential: () => new CredentialDetector(),
  ipAddress: () => new IpAddressDetector(),
  url: () => new UrlDetector(),
  ner: () => new CompromiseDetector(),
};

export class Pipeline {
  private detectors: Detector[];
  private allowlist: string[];

  constructor(config: PromptGuardConfig) {
    this.allowlist = config.allowlist;
    this.detectors = [];

    for (const name of config.enabledDetectors) {
      const factory = DETECTOR_REGISTRY[name];
      if (factory) {
        this.detectors.push(factory());
      }
    }

    if (config.customRules.length > 0) {
      this.detectors.push(new CustomRuleDetector(config.customRules));
    }
  }

  detect(text: string): Span[] {
    const allSpans: Span[] = [];

    for (const detector of this.detectors) {
      const result = detector.detect(text);
      allSpans.push(...result.spans);
    }

    const filtered = filterAllowlisted(allSpans, this.allowlist);
    return aggregateSpans(filtered);
  }
}
