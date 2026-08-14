import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

import { env } from "./env";

const COOKIE = "1claw_desk_session";
const MAX_AGE = 60 * 60 * 8; // 8 hours

export interface Session {
  accessToken: string;
  userId?: string;
  orgId?: string;
  email?: string;
  /** How this session was established — shown in the UI. */
  method: "email_otp" | "password" | "oauth" | "social" | "claim";
  issuedAt: number;
}

/**
 * Whether to mark cookies `Secure`.
 *
 * Keying this off `NODE_ENV === "production"` alone is the obvious thing and it
 * is wrong for LAN testing: a browser silently *discards* a Secure cookie
 * delivered over plain HTTP, so a production build served on
 * `http://192.168.x.x:3000` accepts the login, redirects, and lands back on a
 * signed-out page with no error anywhere.
 *
 * So decide from the actual connection. HTTPS always gets Secure. Production
 * over a public host still gets it — if you are serving a real deployment over
 * plain HTTP, the broken cookie is the least of the problem. Only localhost and
 * private ranges are exempted.
 */
async function secureCookieEnabled(): Promise<boolean> {
  const store = await headers();

  const proto = store.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto === "https") return true;

  const host = (store.get("host") ?? "").split(":")[0].toLowerCase();
  const isLoopbackOrLan =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);

  return process.env.NODE_ENV === "production" && !isLoopbackOrLan;
}

function secret(): string {
  // A dev fallback keeps `npm run dev` working with no .env at all. It is
  // deliberately obvious so it can never be mistaken for a configured secret.
  return env.sessionSecret || "dev-only-insecure-session-secret";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encode(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decode(raw: string): Session | null {
  const idx = raw.lastIndexOf(".");
  if (idx < 1) return null;

  const payload = raw.slice(0, idx);
  const provided = raw.slice(idx + 1);
  const expected = sign(payload);

  // Constant-time compare; length mismatch is itself a rejection.
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Session;
    if (Date.now() - session.issuedAt > MAX_AGE * 1000) return null;
    return session;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  return raw ? decode(raw) : null;
}

export async function setSession(session: Session): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, encode(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCookieEnabled(),
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/** Short-lived cookie holding the PKCE verifier between authorize and callback. */
const PKCE_COOKIE = "1claw_pkce";

export async function setPkceVerifier(verifier: string, state: string) {
  const store = await cookies();
  store.set(PKCE_COOKIE, `${verifier}.${state}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCookieEnabled(),
    path: "/",
    maxAge: 600, // authorize codes are short-lived; so is this
  });
}

export async function takePkceVerifier(): Promise<{
  verifier: string;
  state: string;
} | null> {
  const store = await cookies();
  const raw = store.get(PKCE_COOKIE)?.value;
  if (!raw) return null;
  store.delete(PKCE_COOKIE);

  const idx = raw.lastIndexOf(".");
  if (idx < 1) return null;
  return { verifier: raw.slice(0, idx), state: raw.slice(idx + 1) };
}
