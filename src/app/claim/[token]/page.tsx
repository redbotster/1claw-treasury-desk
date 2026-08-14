import Link from "next/link";

import { Badge, Code } from "@/components/ui";
import { isDemoMode } from "@/lib/env";
import { anonClient } from "@/lib/oneclaw";

export const metadata = { title: "Claim your desk" };

/**
 * Claim redemption.
 *
 * The end of the Platform API flow: the platform provisioned resources into a
 * new org, and this page is where the human takes ownership of them. The token
 * is short-lived by design — ten minutes, reissuable.
 */
export default async function ClaimPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const preview = await loadPreview(token);

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <Link href="/" className="flex items-center gap-2">
        <span
          className="grid h-6 w-6 place-items-center rounded font-mono text-xs font-bold"
          style={{ background: "var(--accent)", color: "var(--bg)" }}
        >
          1C
        </span>
        <span className="text-sm font-semibold tracking-tight">Treasury Desk</span>
      </Link>

      <h1 className="mt-8 text-2xl font-semibold tracking-tight">
        Claim your treasury desk
      </h1>

      {preview.error ? (
        <>
          <p className="mt-3 text-sm" style={{ color: "var(--danger)" }}>
            {preview.error}
          </p>
          <p className="mt-3 text-sm" style={{ color: "var(--text-dim)" }}>
            Claim links expire ten minutes after they are issued. Ask the desk to
            reissue one — the resources are already provisioned and waiting.
          </p>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm" style={{ color: "var(--text-dim)" }}>
            These resources have already been created in an organisation that
            belongs to you. Claiming transfers ownership. The platform that
            provisioned them cannot read your secrets or reach your signing keys —
            before or after you claim.
          </p>

          <div
            className="mt-6 rounded-lg border p-4"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{preview.appName}</span>
              <Badge tone="accent">{preview.templateName}</Badge>
            </div>
            <ul className="mt-3 grid gap-1.5 text-sm" style={{ color: "var(--text-dim)" }}>
              {preview.resources.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden style={{ color: "var(--ok)" }}>
                    ✓
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <form action="/api/auth/logout" method="post" className="mt-6">
            <Link
              href="/dashboard"
              className="block w-full rounded px-3 py-2 text-center text-sm font-medium"
              style={{ background: "var(--accent)", color: "var(--bg)" }}
            >
              Claim and open the desk
            </Link>
          </form>
        </>
      )}

      <div className="mt-8">
        <div
          className="mb-2 font-mono text-[10px] uppercase tracking-wider"
          style={{ color: "var(--text-faint)" }}
        >
          What this page calls
        </div>
        <Code>{`// Read-only preview of what is waiting, before committing.
const { data } = await client.platform.claimPreview(token);

// Redeem. From here the resources are the user's, in the user's org.
const { data: claimed } = await client.platform.claimRedeem(token);`}</Code>
      </div>
    </div>
  );
}

async function loadPreview(token: string): Promise<{
  appName: string;
  templateName: string;
  resources: string[];
  error?: string;
}> {
  const demoPreview = {
    appName: "Autonomous Treasury Desk",
    templateName: "treasury-desk-v1",
    resources: [
      "1 vault — treasury-ops, HSM-encrypted",
      "3 agents — payer, rebalancer, researcher",
      "6 access policies, path-scoped per agent",
      "5 signing keys across Ethereum, Base, and Solana",
      "2 automations — nightly rebalance, invoice settlement",
      "1 cloud runtime — rebalancer-worker",
    ],
  };

  if (isDemoMode()) return demoPreview;

  try {
    const res = await anonClient().platform.claimPreview(token);
    if (res.error || !res.data) {
      return {
        ...demoPreview,
        resources: [],
        error: res.error
          ? `${res.error.type}: ${res.error.message}`
          : "This claim link is no longer valid.",
      };
    }

    const preview = res.data as unknown as {
      app_name?: string;
      template_name?: string;
      summary?: Record<string, unknown>;
    };

    const summary = preview.summary ?? {};
    const count = (key: string) =>
      Array.isArray(summary[key]) ? (summary[key] as unknown[]).length : 0;

    return {
      appName: preview.app_name ?? "Treasury Desk",
      templateName: preview.template_name ?? "template",
      resources: [
        summary.vault_id ? "1 vault" : null,
        count("agent_ids") ? `${count("agent_ids")} agents` : null,
        count("policy_ids") ? `${count("policy_ids")} access policies` : null,
        count("signing_key_chains")
          ? `${count("signing_key_chains")} signing keys`
          : null,
        count("automation_ids") ? `${count("automation_ids")} automations` : null,
        count("runtime_ids") ? `${count("runtime_ids")} cloud runtimes` : null,
      ].filter((line): line is string => Boolean(line)),
    };
  } catch (err) {
    return {
      ...demoPreview,
      resources: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
