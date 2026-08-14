"use server";

import { redirect } from "next/navigation";

import { anonClient } from "@/lib/oneclaw";
import { env, hasOAuth, isDemoMode } from "@/lib/env";
import { setPkceVerifier, setSession } from "@/lib/session";

import { buildAuthorizeUrl, generatePKCE } from "@1claw/sdk";

export type LoginState = { error?: string; sent?: boolean; email?: string };

/**
 * Step one of the embedded-wallet flow: send a six-digit code.
 *
 * No password, no extension, no seed phrase. The user gets a wallet on the
 * strength of an email address they can already receive mail at.
 */
export async function sendOtp(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter an email address." };

  if (isDemoMode()) {
    return { sent: true, email };
  }

  try {
    const client = anonClient();
    const res = await client.auth.sendEmailOtp({
      email,
      platform_app_id: env.platformAppId || undefined,
    });
    if (res.error) return { error: `${res.error.type}: ${res.error.message}` };
    return { sent: true, email };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Step two: verify the code.
 *
 * `auto_provision_chains` is what makes this an embedded-wallet flow rather
 * than a login — the wallets are generated during verification, so the user
 * lands with addresses already in place.
 */
export async function verifyOtp(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();

  if (!code) return { error: "Enter the code.", sent: true, email };

  if (isDemoMode()) {
    await setSession({
      accessToken: "demo-token",
      email,
      userId: "usr_demo000000",
      orgId: "org_demo000000",
      method: "email_otp",
      issuedAt: Date.now(),
    });
    redirect("/dashboard");
  }

  try {
    const client = anonClient();
    const res = await client.auth.verifyEmailOtp({
      email,
      code,
      platform_app_id: env.platformAppId || undefined,
      auto_provision_chains: ["ethereum", "base", "solana"],
    });

    if (res.error || !res.data) {
      return {
        error: res.error ? `${res.error.type}: ${res.error.message}` : "no response",
        sent: true,
        email,
      };
    }

    await setSession({
      accessToken: res.data.access_token,
      userId: res.data.user_id,
      orgId: res.data.org_id,
      email,
      method: "email_otp",
      issuedAt: Date.now(),
    });
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : String(err),
      sent: true,
      email,
    };
  }

  redirect("/dashboard");
}

/** Password login, for operators who already have a 1Claw account. */
export async function passwordLogin(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Email and password are both required." };

  if (isDemoMode()) {
    await setSession({
      accessToken: "demo-token",
      email,
      method: "password",
      issuedAt: Date.now(),
    });
    redirect("/dashboard");
  }

  try {
    const client = anonClient();
    const res = await client.auth.login({ email, password });
    if (res.error || !res.data) {
      return {
        error: res.error ? `${res.error.type}: ${res.error.message}` : "no response",
      };
    }

    await setSession({
      accessToken: res.data.access_token,
      email,
      method: "password",
      issuedAt: Date.now(),
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }

  redirect("/dashboard");
}

/**
 * "Sign in with 1Claw" — OAuth 2.0 with PKCE (S256 required).
 *
 * The verifier is held in a short-lived httpOnly cookie so the callback can
 * complete the exchange without it ever reaching the browser's JS.
 */
export async function startOAuth(): Promise<void> {
  if (!hasOAuth()) {
    throw new Error("ONECLAW_OAUTH_CLIENT_ID is not configured.");
  }

  const pkce = await generatePKCE();
  const state = crypto.randomUUID();
  await setPkceVerifier(pkce.codeVerifier, state);

  const url = buildAuthorizeUrl(env.baseUrl, {
    clientId: env.oauthClientId,
    redirectUri: env.oauthRedirectUri,
    scopes: ["openid", "profile", "email"],
    state,
    codeChallenge: pkce.codeChallenge,
    codeChallengeMethod: "S256",
    responseType: "code",
  });

  redirect(url);
}
