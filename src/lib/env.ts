import "server-only";

/**
 * Environment configuration.
 *
 * Every value is optional. With none of them set the app runs in demo mode and
 * renders fixtures, so the repo is explorable without a 1Claw account.
 */
export const env = {
  baseUrl: process.env.ONECLAW_BASE_URL || "https://api.1claw.xyz",
  shroudUrl: process.env.ONECLAW_SHROUD_URL || "https://shroud.1claw.xyz",

  /** User API key (ocv_…) — auto-exchanges for a JWT on first request. */
  apiKey: process.env.ONECLAW_API_KEY || "",

  /**
   * Platform API key (plt_…) — required for multi-tenant provisioning.
   *
   * `ONECLAW_PLATFORM_API_KEY` is accepted as an alias because that is the
   * name the 1Claw dashboard uses when it hands you the key.
   */
  platformKey:
    process.env.ONECLAW_PLATFORM_KEY ||
    process.env.ONECLAW_PLATFORM_API_KEY ||
    "",
  platformAppId: process.env.ONECLAW_PLATFORM_APP_ID || "",
  platformTemplateId: process.env.ONECLAW_PLATFORM_TEMPLATE_ID || "",

  oauthClientId: process.env.ONECLAW_OAUTH_CLIENT_ID || "",
  oauthRedirectUri:
    process.env.ONECLAW_OAUTH_REDIRECT_URI ||
    "http://localhost:3000/api/auth/callback",

  webhookSecret: process.env.ONECLAW_WEBHOOK_SECRET || "",
  sessionSecret: process.env.SESSION_SECRET || "",
} as const;

/**
 * Demo mode short-circuits every network call and serves fixtures.
 *
 * `DEMO_MODE=1` forces it on, `DEMO_MODE=0` forces it off. Unset auto-detects:
 * demo when no credentials are configured.
 */
export function isDemoMode(): boolean {
  if (process.env.DEMO_MODE === "1") return true;
  if (process.env.DEMO_MODE === "0") return false;
  return !env.apiKey && !env.platformKey;
}

/** True when the Platform API screens can talk to a real app. */
export function hasPlatformCredentials(): boolean {
  return Boolean(env.platformKey && env.platformAppId);
}

/** True when "Sign in with 1Claw" is wired up. */
export function hasOAuth(): boolean {
  return Boolean(env.oauthClientId && env.oauthRedirectUri);
}
