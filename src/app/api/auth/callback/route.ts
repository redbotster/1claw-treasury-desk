import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";
import { anonClient } from "@/lib/oneclaw";
import { setSession, takePkceVerifier } from "@/lib/session";

/**
 * OAuth callback.
 *
 * Completes the PKCE exchange. The state check is not decorative: without it a
 * third party can hand the browser an authorization code of their choosing and
 * log the user into an account they control.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const oauthError = params.get("error");

  const fail = (reason: string) =>
    NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(reason)}`, request.url),
    );

  if (oauthError) return fail(oauthError);
  if (!code) return fail("missing authorization code");

  const stored = await takePkceVerifier();
  if (!stored) return fail("no PKCE verifier — the login attempt expired");
  if (!state || state !== stored.state) return fail("state mismatch");

  try {
    const client = anonClient();
    const res = await client.auth.exchangeOAuthCode({
      grant_type: "authorization_code",
      code,
      redirect_uri: env.oauthRedirectUri,
      client_id: env.oauthClientId,
      code_verifier: stored.verifier,
    });

    if (res.error || !res.data) {
      return fail(res.error?.message ?? "token exchange failed");
    }

    await setSession({
      accessToken: res.data.access_token,
      method: "oauth",
      issuedAt: Date.now(),
    });

    return NextResponse.redirect(new URL("/dashboard", request.url));
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }
}
