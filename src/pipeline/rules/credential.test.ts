import { describe, it, expect } from "vitest";
import { CredentialDetector } from "./credential.js";

describe("CredentialDetector", () => {
  const detector = new CredentialDetector();

  describe("context-based secrets", () => {
    it("detects only the quoted value, not the keyword", () => {
      const result = detector.detect('this AWS key: "THIOSKEUY" is for you');
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].entityType).toBe("CREDENTIAL");
      expect(result.spans[0].text).toBe('"THIOSKEUY"');
    });

    it("does not include 'secret =' in the span", () => {
      const result = detector.detect("my secret = 'abc123xyz789'");
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].text).toBe("'abc123xyz789'");
    });

    it("detects only the unquoted value after 'token:'", () => {
      const result = detector.detect("auth token: xK9mZ2pQ7wR5nL");
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].text).toBe("xK9mZ2pQ7wR5nL");
    });

    it("detects only the value in 'api_key =' pattern", () => {
      const result = detector.detect('api_key = "sk_Xk9f3mZpQ7wR2nL5vBcYjA8T"');
      expect(result.spans.length).toBeGreaterThanOrEqual(1);
      expect(result.spans[0].text).toBe('"sk_Xk9f3mZpQ7wR2nL5vBcYjA8T"');
    });

    it("detects only the value in 'client_secret:' pattern", () => {
      const result = detector.detect('client_secret: "dGhpcyBpcyBhIHRlc3Q="');
      expect(result.spans.length).toBeGreaterThanOrEqual(1);
      expect(result.spans[0].text).toBe('"dGhpcyBpcyBhIHRlc3Q="');
    });

    it("detects only the value in 'encryption_key is' pattern", () => {
      const result = detector.detect('The encryption_key is "myEncryptionKey123"');
      expect(result.spans.length).toBeGreaterThanOrEqual(1);
      expect(result.spans[0].text).toBe('"myEncryptionKey123"');
    });

    it("ignores short values", () => {
      const result = detector.detect('key: "ab"');
      expect(result.spans).toHaveLength(0);
    });
  });

  describe("password detection", () => {
    it("detects only the quoted value, not the keyword 'password'", () => {
      const result = detector.detect('password: "SuperSecure!123"');
      const pwSpan = result.spans.find((s) => s.entityType === "PASSWORD");
      expect(pwSpan).toBeDefined();
      expect(pwSpan!.text).toBe('"SuperSecure!123"');
    });

    it("detects only the value in pwd = pattern", () => {
      const result = detector.detect("pwd = MyS3cretPwd");
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].text).toBe("MyS3cretPwd");
    });

    it("detects only the quoted value for passphrase", () => {
      const result = detector.detect('My passphrase is "correct horse battery staple"');
      const pwSpan = result.spans.find((s) => s.entityType === "PASSWORD");
      expect(pwSpan).toBeDefined();
      expect(pwSpan!.text).toBe('"correct horse battery staple"');
    });

    it("detects only the value in passwd config", () => {
      const result = detector.detect("passwd='hunter2'");
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].text).toBe("'hunter2'");
    });
  });

  describe("connection strings", () => {
    it("detects PostgreSQL connection string", () => {
      const result = detector.detect("DATABASE_URL=postgres://admin:p4ssw0rd@db.example.com:5432/mydb");
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].entityType).toBe("CREDENTIAL");
      expect(result.spans[0].text).toContain("postgres://");
    });

    it("detects MongoDB connection string", () => {
      const result = detector.detect("Use mongodb://user:pass@cluster.example.com/testdb to connect");
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].text).toContain("mongodb://");
    });

    it("detects Redis connection string", () => {
      const result = detector.detect("REDIS_URL=redis://default:secretpass@redis.example.com:6379");
      expect(result.spans).toHaveLength(1);
      expect(result.spans[0].text).toContain("redis://");
    });

    it("detects MySQL connection string", () => {
      const result = detector.detect("mysql://root:password@localhost:3306/app");
      expect(result.spans).toHaveLength(1);
    });
  });

  describe("private key blocks", () => {
    it("detects RSA private key", () => {
      const key = `-----BEGIN RSA PRIVATE KEY-----
MIIBogIBAAJBALRiMLAH+KmF8bPKQIBSANpZlG
-----END RSA PRIVATE KEY-----`;
      const result = detector.detect(`Here is a key: ${key}`);
      const pemSpan = result.spans.find((s) => s.confidence === 0.99);
      expect(pemSpan).toBeDefined();
      expect(pemSpan!.entityType).toBe("CREDENTIAL");
      expect(pemSpan!.text).toContain("BEGIN RSA PRIVATE KEY");
    });

    it("detects generic private key", () => {
      const key = `-----BEGIN PRIVATE KEY-----
MIIBogIBAAJBALRiMLAH
-----END PRIVATE KEY-----`;
      const result = detector.detect(key);
      expect(result.spans).toHaveLength(1);
    });

    it("detects EC private key", () => {
      const key = `-----BEGIN EC PRIVATE KEY-----
MHQCAQEEIBbz1Qg
-----END EC PRIVATE KEY-----`;
      const result = detector.detect(key);
      expect(result.spans).toHaveLength(1);
    });
  });

  describe("JWT tokens", () => {
    it("detects a JWT token", () => {
      const jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIn0.Gfx6VO9tcxwk6xqx9yYzSfebfeakZp5JYIgP_edcw_A";
      const result = detector.detect(`Authorization token: ${jwt}`);
      expect(result.spans.length).toBeGreaterThanOrEqual(1);
      const jwtSpan = result.spans.find((s) => s.text.startsWith("eyJ"));
      expect(jwtSpan).toBeDefined();
      expect(jwtSpan!.entityType).toBe("CREDENTIAL");
    });
  });

  describe("hex secrets", () => {
    it("detects only the hex value, not the keyword", () => {
      const result = detector.detect("hmac: 4a6f686e20446f6520697320612074657374206b657920666f722068");
      expect(result.spans.length).toBeGreaterThanOrEqual(1);
      expect(result.spans[0].text).toBe("4a6f686e20446f6520697320612074657374206b657920666f722068");
    });
  });

  describe("user's original example", () => {
    it("redacts only the value, keeping 'key:' visible", () => {
      const text = 'Hello John , this AWS key: "THIOSKEUY" is for you to your email john@gmail.ocm';
      const result = detector.detect(text);
      const keySpan = result.spans.find((s) => s.text.includes("THIOSKEUY"));
      expect(keySpan).toBeDefined();
      expect(keySpan!.entityType).toBe("CREDENTIAL");
      expect(keySpan!.text).toBe('"THIOSKEUY"');
      expect(keySpan!.text).not.toContain("key:");
    });
  });
});
