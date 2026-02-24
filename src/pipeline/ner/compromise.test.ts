import { describe, it, expect } from "vitest";
import { CompromiseDetector } from "./compromise.js";

describe("CompromiseDetector", () => {
  const detector = new CompromiseDetector();

  describe("person detection", () => {
    it("detects person names", () => {
      const result = detector.detect("Contact John Smith about the project");
      const persons = result.spans.filter((s) => s.entityType === "PERSON");
      expect(persons.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("organization false positive suppression", () => {
    it("does NOT tag 'API' as organization", () => {
      const result = detector.detect("the API key is secret");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("does NOT tag 'AWS' as organization", () => {
      const result = detector.detect("the AWS credentials are expired");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("does NOT tag 'HTTP' as organization", () => {
      const result = detector.detect("use the HTTP endpoint");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("does NOT tag 'DNS' as organization", () => {
      const result = detector.detect("check the DNS records");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("does NOT tag 'SDK' as organization", () => {
      const result = detector.detect("use the SDK for integration");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("does NOT tag 'SSL' as organization", () => {
      const result = detector.detect("the SSL certificate expired");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("does NOT tag 'CEO' as organization", () => {
      const result = detector.detect("talk to CEO about it");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("suppresses arbitrary short uppercase acronyms (2-4 chars)", () => {
      const result = detector.detect("check the LDAP directory");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs).toHaveLength(0);
    });

    it("still detects real organizations when compromise finds them", () => {
      const result = detector.detect("I work at Microsoft");
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      expect(orgs.length).toBeGreaterThanOrEqual(1);
      expect(orgs[0].text).toBe("Microsoft");
    });
  });

  describe("the user's exact example", () => {
    it("does not tag API as org in 'this AWS key'", () => {
      const text = 'Hello John , this AWS key: "THIOSKEUY" is for you to your email john@gmail.ocm';
      const result = detector.detect(text);
      const orgs = result.spans.filter((s) => s.entityType === "ORGANIZATION");
      for (const org of orgs) {
        expect(org.text).not.toBe("AWS");
      }
      const persons = result.spans.filter((s) => s.entityType === "PERSON");
      expect(persons.length).toBeGreaterThanOrEqual(1);
    });
  });
});
