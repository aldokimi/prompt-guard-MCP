import { describe, it, expect } from "vitest";
import { Vault } from "./vault.js";

describe("Vault", () => {
  it("encrypts and decrypts text correctly", () => {
    const vault = new Vault({ masterSecret: "test-secret-key" });
    const plaintext = "john@gmail.com";

    const encrypted = vault.encrypt(plaintext);
    expect(encrypted).not.toBe(plaintext);
    expect(typeof encrypted).toBe("string");

    const decrypted = vault.decrypt(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it("produces different ciphertext for same plaintext (unique IV)", () => {
    const vault = new Vault({ masterSecret: "test-secret-key" });
    const plaintext = "sensitive-data";

    const enc1 = vault.encrypt(plaintext);
    const enc2 = vault.encrypt(plaintext);

    expect(enc1).not.toBe(enc2);
    expect(vault.decrypt(enc1)).toBe(plaintext);
    expect(vault.decrypt(enc2)).toBe(plaintext);
  });

  it("handles complex JSON data", () => {
    const vault = new Vault({ masterSecret: "test-secret-key" });
    const data = JSON.stringify([
      { placeholder: "[PERSON_1]", original: "John Doe", entityType: "PERSON" },
      { placeholder: "[EMAIL_1]", original: "john@gmail.com", entityType: "EMAIL" },
    ]);

    const encrypted = vault.encrypt(data);
    const decrypted = vault.decrypt(encrypted);
    expect(JSON.parse(decrypted)).toEqual(JSON.parse(data));
  });

  it("handles unicode and special characters", () => {
    const vault = new Vault({ masterSecret: "test-secret-key" });
    const plaintext = "Hello \u00e9\u00e8\u00ea \u4f60\u597d \ud83d\ude00 <script>alert('xss')</script>";

    const encrypted = vault.encrypt(plaintext);
    expect(vault.decrypt(encrypted)).toBe(plaintext);
  });

  it("fails to decrypt with a different vault instance", () => {
    const vault1 = new Vault({ masterSecret: "secret-1" });
    const vault2 = new Vault({ masterSecret: "secret-2" });

    const encrypted = vault1.encrypt("sensitive");
    expect(() => vault2.decrypt(encrypted)).toThrow();
  });

  it("works without an explicit master secret (auto-generated)", () => {
    const vault = new Vault();
    const plaintext = "auto-key-test";

    const encrypted = vault.encrypt(plaintext);
    expect(vault.decrypt(encrypted)).toBe(plaintext);
  });

  it("detects tampered ciphertext", () => {
    const vault = new Vault({ masterSecret: "tamper-test" });
    const encrypted = vault.encrypt("original-data");

    const bytes = Buffer.from(encrypted, "base64");
    bytes[bytes.length - 1] ^= 0xff;
    const tampered = bytes.toString("base64");

    expect(() => vault.decrypt(tampered)).toThrow();
  });
});
