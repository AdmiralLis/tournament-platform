// Сессия админки: HMAC-подписанная cookie.
// Модуль используется и в middleware (Edge runtime), и в server actions (Node),
// поэтому здесь только Web Crypto — без node:crypto и без внешних зависимостей.

export const ADMIN_COOKIE = "2easy_admin";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 дней

const encoder = new TextEncoder();

/** Ключ подписи. Берётся из окружения, в клиент не попадает. */
function secret(): string {
  return (
    process.env.SESSION_SECRET ||
    `${process.env.ADMIN_USER ?? ""}:${process.env.ADMIN_PASSWORD ?? ""}:2easy-session`
  );
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASSWORD);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const normalised = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalised + "=".repeat((4 - (normalised.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function signPayload(encodedPayload: string): Promise<string> {
  const key = await hmacKey();
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(encodedPayload),
  );
  return toBase64Url(new Uint8Array(signature));
}

/** Создаёт токен сессии: base64url(payload) + HMAC-подпись. */
export async function createSession(username: string): Promise<string> {
  const payload = JSON.stringify({
    sub: username,
    exp: Date.now() + SESSION_MAX_AGE * 1000,
  });
  const encodedPayload = toBase64Url(encoder.encode(payload));
  return `${encodedPayload}.${await signPayload(encodedPayload)}`;
}

/**
 * Проверяет подпись, срок жизни и владельца токена.
 * Подпись считается заново и сравнивается целиком — так одинаково работает
 * и в Edge, и в Node, без передачи буферов в subtle.verify.
 */
export async function isValidSession(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) return false;

  const [encodedPayload, encodedSignature] = token.split(".");
  if (!encodedPayload || !encodedSignature) return false;

  try {
    const expected = await signPayload(encodedPayload);
    if (!constantTimeEqual(expected, encodedSignature)) return false;

    const payload = JSON.parse(
      new TextDecoder().decode(fromBase64Url(encodedPayload)),
    ) as { sub?: string; exp?: number };

    if (typeof payload.exp !== "number" || payload.exp < Date.now()) {
      return false;
    }
    return payload.sub === (process.env.ADMIN_USER ?? "");
  } catch {
    return false;
  }
}

/** Сравнение без раннего выхода, чтобы не подсказывать пароль по времени ответа. */
function constantTimeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

/** Проверка логина и пароля из .env. */
export async function checkCredentials(
  username: string,
  password: string,
): Promise<boolean> {
  const expectedUser = process.env.ADMIN_USER;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPassword) return false;

  const userOk = constantTimeEqual(username, expectedUser);
  const passwordOk = constantTimeEqual(password, expectedPassword);
  return userOk && passwordOk;
}
