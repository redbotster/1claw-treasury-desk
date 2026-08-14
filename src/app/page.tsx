import Link from "next/link";

import { env, hasOAuth, hasPlatformCredentials, isDemoMode } from "@/lib/env";

const SURFACES: Array<[string, string, string]> = [
  ["Vault & secrets", "/vault", "HSM envelope encryption, versions, rotation, CMEK"],
  ["Agents", "/agents", "Scoped identities, guardrails, delegation, short-TTL tokens"],
  ["Treasury", "/treasury", "Multi-chain wallets, ERC-4337, Safe, portfolio"],
  ["Intents API", "/intents", "Sign, simulate, submit across six chains"],
  ["Approvals", "/approvals", "Human-in-the-loop gates with multi-signature"],
  ["Policies", "/policies", "Cedar and OPA policy engines"],
  ["Automations", "/automations", "Cron, webhook, and event-triggered workflows"],
  ["Runtimes", "/runtimes", "Managed cloud containers for agents"],
  ["Cards", "/cards", "Prepaid and gift cards for fiat spend"],
  ["x402", "/x402", "Per-call micropayments in USDC"],
  ["Risk engine", "/risk", "Anomaly detection, honeytokens, verdicts"],
  ["Audit", "/audit", "Principal-attributed, exportable event log"],
  ["Memory", "/memory", "Durable and TTL-scoped agent memory"],
  ["Channels", "/channels", "Agent-to-agent and agent-to-human messaging"],
  ["Discovery", "/discovery", "Public agent directory and agent cards"],
  ["Platform API", "/platform", "Multi-tenant apps, templates, connections"],
];

export default function Home() {
  const demo = isDemoMode();

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <div className="flex items-center gap-2">
        <span
          className="grid h-7 w-7 place-items-center rounded font-mono text-xs font-bold"
          style={{ background: "var(--accent)", color: "var(--bg)" }}
        >
          1C
        </span>
        <span className="font-mono text-xs uppercase tracking-widest" style={{ color: "var(--text-faint)" }}>
          1Claw reference application
        </span>
      </div>

      <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
        Autonomous Treasury Desk
      </h1>

      <p className="mt-4 max-w-2xl text-lg" style={{ color: "var(--text-dim)" }}>
        A fleet of AI agents that pays invoices, rebalances a multi-chain
        portfolio, and buys its own market data — holding no credentials, no
        private keys, and no authority beyond what a policy grants it.
      </p>

      <p className="mt-4 max-w-2xl text-sm" style={{ color: "var(--text-dim)" }}>
        Every screen here is a working call against the 1Claw platform. The point
        is not the treasury; it is that an agent can be given real money and real
        credentials while the blast radius of a compromise stays bounded by
        something you declared in advance.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/dashboard"
          className="rounded-md px-4 py-2 text-sm font-medium"
          style={{ background: "var(--accent)", color: "var(--bg)" }}
        >
          Open the desk
        </Link>
        <Link
          href="/redteam"
          className="rounded-md border px-4 py-2 text-sm font-medium"
          style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
        >
          Red Team demo →
        </Link>
      </div>

      {/* Configuration status. A reader cloning this repo needs to know
          immediately whether they are looking at fixtures or a real org. */}
      <div
        className="mt-10 rounded-lg border p-4"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <h2 className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>
          Configuration
        </h2>
        <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
          <ConfigLine
            label="Mode"
            value={demo ? "demo — serving fixtures" : "live — calling the API"}
            ok={!demo}
          />
          <ConfigLine label="API base" value={env.baseUrl} ok />
          <ConfigLine
            label="User API key"
            value={env.apiKey ? "configured" : "not set"}
            ok={Boolean(env.apiKey)}
          />
          <ConfigLine
            label="Platform API key"
            value={hasPlatformCredentials() ? "configured" : "not set (Pro plan)"}
            ok={hasPlatformCredentials()}
          />
          <ConfigLine
            label="Sign in with 1Claw"
            value={hasOAuth() ? "configured" : "not set"}
            ok={hasOAuth()}
          />
          <ConfigLine
            label="Shroud TEE"
            value={env.shroudUrl}
            ok
          />
        </ul>
        {demo ? (
          <p className="mt-3 text-xs" style={{ color: "var(--text-dim)" }}>
            No credentials found, so every screen renders a consistent fixture
            scenario. Copy <code className="font-mono">.env.example</code> to{" "}
            <code className="font-mono">.env.local</code> and add a key to go live.
          </p>
        ) : null}
      </div>

      <h2 className="mt-12 text-sm font-semibold tracking-tight">
        Platform surfaces exercised
      </h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {SURFACES.map(([name, href, detail]) => (
          <Link
            key={href}
            href={href}
            className="rounded-lg border px-3 py-2.5 transition-colors"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            <div className="text-sm font-medium">{name}</div>
            <div className="mt-0.5 text-xs" style={{ color: "var(--text-dim)" }}>
              {detail}
            </div>
          </Link>
        ))}
      </div>

      <footer
        className="mt-12 border-t pt-6 text-xs"
        style={{ borderColor: "var(--border)", color: "var(--text-faint)" }}
      >
        Built against{" "}
        <a href="https://docs.1claw.xyz" className="underline">
          docs.1claw.xyz
        </a>{" "}
        with{" "}
        <code className="font-mono">@1claw/sdk</code>. Not affiliated with or
        endorsed by 1Claw — this is an independent reference implementation.
      </footer>
    </div>
  );
}

function ConfigLine({
  label,
  value,
  ok,
}: {
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <li className="flex items-baseline gap-2">
      <span
        aria-hidden
        className="font-mono text-xs"
        style={{ color: ok ? "var(--ok)" : "var(--text-faint)" }}
      >
        {ok ? "●" : "○"}
      </span>
      <span style={{ color: "var(--text-dim)" }}>{label}</span>
      <span className="ml-auto truncate font-mono text-xs">{value}</span>
    </li>
  );
}
