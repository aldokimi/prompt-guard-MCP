import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LEN = 12;
const TAG_LEN = 16;
const SALT_LEN = 16;
const KEY_LEN = 32;

export interface VaultOptions {
  masterSecret?: string;
}

/**
 * Provides AES-256-GCM encryption for sensitive mapping data stored in memory.
 * Each encryption call uses a unique IV so identical plaintext produces different
 * ciphertext. The master key is derived from a configurable secret via scrypt.
 */
export class Vault {
  private key: Buffer;

  constructor(opts: VaultOptions = {}) {
    const secret = opts.masterSecret ?? this.generateSecret();
    const salt = randomBytes(SALT_LEN);
    this.key = scryptSync(secret, salt, KEY_LEN) as Buffer;
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LEN);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, "utf-8"),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    const payload = Buffer.concat([iv, tag, encrypted]);
    return payload.toString("base64");
  }

  decrypt(encoded: string): string {
    const payload = Buffer.from(encoded, "base64");
    const iv = payload.subarray(0, IV_LEN);
    const tag = payload.subarray(IV_LEN, IV_LEN + TAG_LEN);
    const encrypted = payload.subarray(IV_LEN + TAG_LEN);
    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf-8");
  }

  private generateSecret(): string {
    return randomBytes(32).toString("hex");
  }
}
