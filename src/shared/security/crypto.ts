import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scrypt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const ENC_PREFIX = "enc:v1:";

// Valid pre-computed scrypt hash format for constant-time user-not-found checks.
export const DUMMY_SECRET_HASH =
  "scrypt$16384$8$1$0000000000000000000000==$00000000000000000000000000000000000000000000000000000000000000000000000000000000000000==";

let cachedEncKey: Buffer | null = null;
let warnedMissingEncKey = false;

function getEncryptionKey(): Buffer {
  if (cachedEncKey) return cachedEncKey;

  const raw =
    process.env.DATA_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "";

  if (!raw) {
    if (
      process.env.VERCEL_ENV === "production" ||
      process.env.NEXT_PUBLIC_APP_ENV === "production"
    ) {
      throw new Error(
        "DATA_ENCRYPTION_KEY or AUTH_SECRET must be set in production."
      );
    }
    if (!warnedMissingEncKey) {
      warnedMissingEncKey = true;
      console.warn(
        "[Outlay Security] DATA_ENCRYPTION_KEY / AUTH_SECRET not set; using local development fallback key."
      );
    }
  }

  const secretMaterial = raw || "outlay-local-dev-only-key-material-do-not-use-in-prod";
  cachedEncKey = scryptSync(secretMaterial, "outlay-aes256-gcm-v1", 32);
  return cachedEncKey;
}

export async function hashSecret(plain: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(
      plain,
      salt,
      SCRYPT_KEYLEN,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, key) => {
        if (err) reject(err);
        else resolve(key);
      }
    );
  });

  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("base64")}$${derived.toString("base64")}`;
}

export async function verifySecret(plain: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");

  if (!n || !r || !p || salt.length === 0 || expected.length === 0) {
    return false;
  }

  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(plain, salt, expected.length, { N: n, r, p }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });

  if (derived.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(derived, expected);
}

export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function encryptField(
  plaintext: string | null | undefined,
  aad: string
): string | null {
  if (plaintext === null || plaintext === undefined) return null;
  if (plaintext === "") return "";
  if (plaintext.startsWith(ENC_PREFIX)) return plaintext;

  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function encryptRequiredField(plaintext: string, aad: string): string {
  return encryptField(plaintext, aad) ?? "";
}

export function decryptField(
  stored: string | null | undefined,
  aad: string
): string | null {
  if (stored === null || stored === undefined) return null;
  if (stored === "") return "";
  if (!stored.startsWith(ENC_PREFIX)) return stored;

  const body = stored.slice(ENC_PREFIX.length);
  const parts = body.split(":");
  if (parts.length !== 3) return stored;

  try {
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const ciphertext = Buffer.from(dataB64, "base64url");

    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(Buffer.from(aad, "utf8"));
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return "[Encrypted data unavailable]";
  }
}

export function decryptRequiredField(stored: string, aad: string): string {
  return decryptField(stored, aad) ?? "";
}

export function generateCodeVerifier(): string {
  return randomBytes(32).toString("base64url");
}

export function computeS256Challenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}
