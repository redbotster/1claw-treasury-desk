/**
 * One-time platform setup.
 *
 *   npm run bootstrap:platform
 *
 * Registers the platform app, stores the bootstrap template, and prints the
 * environment variables to add to `.env.local`.
 *
 * Requires ONECLAW_API_KEY (a user key, ocv_…) and a Pro or higher plan. The
 * platform key it returns is shown exactly once — this script prints it to
 * stdout and never writes it to disk, so nothing sensitive lands in the repo
 * by accident.
 */

import { createClient } from "@1claw/sdk";

import { TREASURY_DESK_TEMPLATE } from "../src/lib/template";

const BASE_URL = process.env.ONECLAW_BASE_URL || "https://api.1claw.xyz";
const API_KEY = process.env.ONECLAW_API_KEY || "";
const REDIRECT_URI =
  process.env.ONECLAW_OAUTH_REDIRECT_URI || "http://localhost:3000/api/auth/callback";

function die(message: string): never {
  console.error(`\n  ✗ ${message}\n`);
  process.exit(1);
}

async function main() {
  if (!API_KEY) {
    die(
      "ONECLAW_API_KEY is not set.\n" +
        "    Create a user API key in the dashboard (Settings → API Keys), then:\n" +
        "      export ONECLAW_API_KEY=ocv_…",
    );
  }

  const client = createClient({ baseUrl: BASE_URL, apiKey: API_KEY });

  console.log(`\n  Registering the platform app against ${BASE_URL}…`);

  const app = await client.platform.createApp({
    name: "Autonomous Treasury Desk",
    slug: `treasury-desk-${Math.random().toString(36).slice(2, 8)}`,
    description:
      "Reference application: agent-operated multi-chain treasury with guardrails and human approvals.",
    billing_model: "hybrid",
    auth_mode: "user_signin",
    redirect_uris: [REDIRECT_URI],
    max_connected_users: 100,
  });

  if (app.error || !app.data) {
    die(
      `Could not create the platform app: ${app.error?.type ?? "unknown"} — ` +
        `${app.error?.message ?? "no response"}\n` +
        "    The Platform API requires a Pro or higher subscription.",
    );
  }

  const appId = app.data.id;
  const platformKey = (app.data as unknown as { api_key?: string }).api_key ?? "";

  console.log(`  ✓ App registered: ${appId}`);

  console.log("  Storing the bootstrap template…");

  const template = await client.platform.createTemplate(appId, {
    name: TREASURY_DESK_TEMPLATE.name,
    description: TREASURY_DESK_TEMPLATE.description,
    spec: TREASURY_DESK_TEMPLATE.spec as unknown as Record<string, unknown>,
  });

  if (template.error || !template.data) {
    die(
      `App created (${appId}) but the template failed: ` +
        `${template.error?.type ?? "unknown"} — ${template.error?.message ?? "no response"}`,
    );
  }

  console.log(`  ✓ Template stored: ${template.data.id}`);

  console.log(
    [
      "",
      "  Add these to .env.local:",
      "",
      `    ONECLAW_PLATFORM_APP_ID=${appId}`,
      `    ONECLAW_PLATFORM_TEMPLATE_ID=${template.data.id}`,
      `    ONECLAW_OAUTH_CLIENT_ID=${app.data.slug}`,
      platformKey
        ? `    ONECLAW_PLATFORM_KEY=${platformKey}`
        : "    ONECLAW_PLATFORM_KEY=<not returned — rotate it in the dashboard>",
      "",
      platformKey
        ? "  The platform key above is shown once and is not retrievable later."
        : "",
      "",
    ].join("\n"),
  );
}

main().catch((err) => {
  die(err instanceof Error ? err.message : String(err));
});
