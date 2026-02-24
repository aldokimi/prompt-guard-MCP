import { z } from "zod";

export const CustomRuleSchema = z.object({
  name: z.string(),
  pattern: z.string(),
  flags: z.string().optional(),
  entityType: z.enum([
    "EMAIL", "PHONE", "SSN", "CREDIT_CARD", "API_KEY", "PASSWORD", "CREDENTIAL",
    "IP_ADDRESS", "URL", "PERSON", "ORGANIZATION", "LOCATION", "CUSTOM",
  ]),
});

export const ConfigFileSchema = z.object({
  enabledDetectors: z.array(z.string()).default([
    "email", "phone", "ssn", "creditCard", "apiKey", "credential", "ipAddress", "url", "ner",
  ]),
  customRules: z.array(CustomRuleSchema).default([]),
  allowlist: z.array(z.string()).default([]),
  organizationProfileLogo: z.string().optional(),
});
