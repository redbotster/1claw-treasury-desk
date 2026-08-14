import { Badge, Code, Panel, PageHeader, StatTile } from "@/components/ui";
import { getAgents } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { chainLabel, since, truncate, usd } from "@/lib/format";
import type { AgentView } from "@/lib/types";

export const metadata = { title: "Agents" };

export default async function AgentsPage() {
  const agents = await getAgents();

  const signers = agents.data.filter((a) => a.intentsEnabled);
  const shortestTtl = Math.min(...agents.data.map((a) => a.tokenTtlSeconds));

  return (
    <>
      <PageHeader
        title="Agents"
        lede="Each agent is a separate identity with its own key, its own grants, and its own ceiling. Compromising one does not widen into the others."
        api={[
          "GET /v1/agents",
          "POST /v1/agents",
          "PATCH /v1/agents/{id}",
          "POST /v1/agents/{id}/rotate-key",
          "GET /v1/agents/{id}/signing-keys",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Agents" value={String(agents.data.length)} />
        <StatTile
          label="With signing authority"
          value={`${signers.length} of ${agents.data.length}`}
          tone="accent"
          hint="the rest cannot move money at all"
        />
        <StatTile
          label="Shortest token TTL"
          value={`${shortestTtl}s`}
          tone="ok"
          hint="stolen tokens expire before they are useful"
        />
        <StatTile
          label="Daily ceiling"
          value={usd(
            agents.data.reduce((sum, a) => sum + Number(a.guardrails.dailyLimit), 0),
          )}
          hint="sum of per-agent limits"
        />
      </div>

      <div className="grid gap-6">
        {agents.data.map((agent) => (
          <AgentCard key={agent.id} agent={agent} source={agents.source} error={agents.error} />
        ))}

        <Panel
          title="Guardrails are server-side"
          subtitle="This app cannot loosen them. It can only ask, and be told no."
        >
          <div className="p-4">
            <Code>{`// Registering the payer. Every constraint below is enforced by the API,
// not by the agent's code and not by this dashboard.
await client.agents.create({
  name: "payer",
  auth_method: "api_key",
  intents_api_enabled: true,
  shroud_enabled: true,

  // Three seconds. Enough to sign one transaction; useless to an attacker
  // who exfiltrates it from a prompt.
  token_ttl_seconds: 3,

  // Hard ceilings, in native major units.
  tx_max_value: "2500",
  tx_daily_limit: "10000",

  // Where it may send, and what it may send.
  tx_to_allowlist: ["0xC4d7E9a2F1b6835D0c9A4e7B2f8D1c6A3e5B9d70"],
  tx_allowed_chains: ["ethereum", "base"],
  tx_known_tokens_only: true,
  tx_token_allowlist: ["USDC", "USDT"],
});`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}

function AgentCard({
  agent,
  source,
  error,
}: {
  agent: AgentView;
  source: "live" | "demo" | "fallback";
  error?: string;
}) {
  return (
    <Panel
      title={agent.name}
      subtitle={agent.description}
      source={source}
      error={error}
      actions={
        <div className="flex gap-1.5">
          {agent.active ? <Badge tone="ok">active</Badge> : <Badge>inactive</Badge>}
          {agent.intentsEnabled ? (
            <Badge tone="accent">intents</Badge>
          ) : (
            <Badge>no signing</Badge>
          )}
          {agent.shroudEnabled ? <Badge tone="violet">shroud</Badge> : null}
        </div>
      }
    >
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <dl className="grid gap-2 text-sm">
          <Field label="Agent ID" value={agent.id} mono />
          <Field label="Role" value={agent.role} />
          <Field label="Token TTL" value={`${agent.tokenTtlSeconds}s`} mono />
          <Field label="EVM address" value={agent.evmAddress} mono />
          <Field label="Last seen" value={since(agent.lastSeen, DEMO_NOW)} />
          <Field
            label="Scopes"
            value={agent.scopes.length ? agent.scopes.join(", ") : "—"}
            mono
          />
        </dl>

        <div>
          <div
            className="mb-2 font-mono text-[10px] uppercase tracking-wider"
            style={{ color: "var(--text-faint)" }}
          >
            Guardrails
          </div>

          {agent.intentsEnabled ? (
            <dl className="grid gap-2 text-sm">
              <Field
                label="Max per transaction"
                value={usd(Number(agent.guardrails.maxValue))}
                mono
              />
              <Field
                label="Daily limit"
                value={`${usd(Number(agent.guardrails.dailyLimit))}  ·  ${usd(
                  agent.spentTodayUsd,
                )} used`}
                mono
              />
              <Field
                label="Chains"
                value={
                  agent.guardrails.allowedChains.map(chainLabel).join(", ") || "—"
                }
              />
              <Field
                label="Tokens"
                value={
                  agent.guardrails.knownTokensOnly
                    ? `${agent.guardrails.tokenAllowlist.join(", ")} (known only)`
                    : "unrestricted"
                }
                mono
              />
              <div>
                <dt
                  className="font-mono text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--text-faint)" }}
                >
                  Destination allowlist
                </dt>
                <dd className="mt-1 flex flex-col gap-0.5">
                  {agent.guardrails.allowlist.length === 0 ? (
                    <span className="text-sm" style={{ color: "var(--text-dim)" }}>
                      —
                    </span>
                  ) : (
                    agent.guardrails.allowlist.map((addr) => (
                      <code key={addr} className="font-mono text-xs">
                        {truncate(addr, 14, 8)}
                      </code>
                    ))
                  )}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm" style={{ color: "var(--text-dim)" }}>
              This agent has no signing keys and no Intents access. It can read the
              secrets its policies allow and write to memory — nothing else. A total
              compromise of it moves no money.
            </p>
          )}
        </div>
      </div>
    </Panel>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt
        className="font-mono text-[10px] uppercase tracking-wider"
        style={{ color: "var(--text-faint)" }}
      >
        {label}
      </dt>
      <dd className={mono ? "font-mono text-xs" : "text-sm"}>{value}</dd>
    </div>
  );
}
