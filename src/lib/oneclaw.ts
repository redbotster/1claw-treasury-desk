import "server-only";

import { createClient, type OneclawClient } from "@1claw/sdk";

import { env, isDemoMode } from "./env";
import { getSession } from "./session";

/**
 * A client authenticated as the signed-in human (or, when no one is signed in,
 * as the server's own user API key).
 *
 * Order matters: a real session token always wins over the ambient API key so
 * that a signed-in user never accidentally reads the operator's org.
 */
export async function userClient(): Promise<OneclawClient> {
  const session = await getSession();
  if (session?.accessToken) {
    return createClient({ baseUrl: env.baseUrl, token: session.accessToken });
  }
  return createClient({ baseUrl: env.baseUrl, apiKey: env.apiKey });
}

/** An unauthenticated client, for public routes (OTP send, claim preview). */
export function anonClient(): OneclawClient {
  return createClient({ baseUrl: env.baseUrl });
}

/**
 * A client authenticated with the platform API key (plt_…).
 *
 * Platform keys are deliberately weaker than user keys: they can provision and
 * inspect connections but can never read a connected user's secrets or reach
 * their signing keys across the org boundary.
 */
export function platformClient(): OneclawClient | null {
  if (!env.platformKey) return null;
  return createClient({ baseUrl: env.baseUrl, apiKey: env.platformKey });
}

/** A client acting as a specific agent, using that agent's one-time API key. */
export function agentClient(agentId: string, apiKey: string): OneclawClient {
  return createClient({ baseUrl: env.baseUrl, apiKey, agentId });
}

export type Source = "live" | "demo" | "fallback";

export interface Loaded<T> {
  data: T;
  source: Source;
  /** Present when a live call was attempted and failed. */
  error?: string;
}

/** SDK response envelope, narrowed to what this app needs. */
interface Envelope<T> {
  data: T | null;
  error: { type: string; message: string } | null;
}

/**
 * Unwrap an SDK envelope, throwing on error.
 *
 * Fetchers use this so they can `await` several calls and map the results into
 * a view model without threading `error` checks through every line — `load`
 * catches the throw and degrades to the fixture.
 */
export function unwrap<T>(res: Envelope<T>): T {
  if (res.error) throw new Error(`${res.error.type}: ${res.error.message}`);
  if (res.data === null) throw new Error("empty response");
  return res.data;
}

/**
 * Load a slice of data with a fixture fallback.
 *
 * Three outcomes:
 *   - demo mode      → the fixture, marked `demo`
 *   - live success   → real data, marked `live`
 *   - live failure   → the fixture, marked `fallback`, with the error surfaced
 *
 * The fallback is what keeps this repo useful as a reference: a missing Pro
 * subscription or an expired token degrades one panel instead of blanking the
 * whole page, and the UI says plainly which one you are looking at.
 */
export async function load<T>(
  fixture: T,
  fn: (client: OneclawClient) => Promise<T>,
): Promise<Loaded<T>> {
  if (isDemoMode()) return { data: fixture, source: "demo" };

  try {
    return { data: await fn(await userClient()), source: "live" };
  } catch (err) {
    return {
      data: fixture,
      source: "fallback",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Same as `load`, but against the platform-key client. */
export async function loadPlatform<T>(
  fixture: T,
  fn: (client: OneclawClient) => Promise<T>,
): Promise<Loaded<T>> {
  if (isDemoMode()) return { data: fixture, source: "demo" };

  const client = platformClient();
  if (!client) {
    return {
      data: fixture,
      source: "fallback",
      error: "ONECLAW_PLATFORM_KEY is not set — the Platform API needs a Pro plan.",
    };
  }

  try {
    return { data: await fn(client), source: "live" };
  } catch (err) {
    return {
      data: fixture,
      source: "fallback",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Result type for server actions that mutate. */
export type ActionResult<T = unknown> =
  | { ok: true; data: T; simulated?: boolean }
  | { ok: false; error: string };

/**
 * Run a mutation, converting SDK envelopes and throws into an ActionResult.
 *
 * In demo mode nothing is sent: the caller's `demoResult` comes back flagged
 * `simulated` so the UI can say so rather than implying a real write.
 */
export async function mutate<T>(
  fn: (client: OneclawClient) => Promise<T>,
  demoResult: T,
): Promise<ActionResult<T>> {
  if (isDemoMode()) {
    return { ok: true, data: demoResult, simulated: true };
  }
  try {
    return { ok: true, data: await fn(await userClient()) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
