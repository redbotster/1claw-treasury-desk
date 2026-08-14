import Link from "next/link";

import { TxStatus } from "@/components/status";
import { Badge, Cell, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import {
  getAgents,
  getApprovals,
  getPortfolio,
  getRiskEvents,
  getTransactions,
} from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { chainLabel, compactUsd, since, truncate, usd } from "@/lib/format";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  // Independent reads — fetch them together rather than waterfalling.
  const [portfolio, agents, transactions, approvals, risk] = await Promise.all([
    getPortfolio(),
    getAgents(),
    getTransactions(),
    getApprovals(),
    getRiskEvents(),
  ]);

  const pending = approvals.data.filter((a) => a.status === "pending");
  const blocked = transactions.data.filter((t) => t.status === "blocked");
  const critical = risk.data.filter((r) => r.severity === "critical");
  const spentToday = agents.data.reduce((sum, a) => sum + a.spentTodayUsd, 0);

  return (
    <>
      <PageHeader
        title="Overview"
        lede="What the desk holds, what the agents did today, and what is waiting on a human."
        api={[
          "GET /v1/portfolio",
          "GET /v1/agents",
          "GET /v1/agents/{id}/transactions",
          "GET /v1/pending-approvals",
          "GET /v1/risk/events",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Treasury value"
          value={compactUsd(portfolio.data.totalUsd)}
          hint={`${portfolio.data.wallets.length} wallets across ${
            new Set(portfolio.data.wallets.map((w) => w.chain)).size
          } chains`}
        />
        <StatTile
          label="Moved today"
          value={compactUsd(spentToday)}
          hint={`${agents.data.filter((a) => a.intentsEnabled).length} agents with signing authority`}
          tone="accent"
        />
        <StatTile
          label="Awaiting approval"
          value={String(pending.length)}
          hint={pending.length ? "a human must sign" : "nothing queued"}
          tone={pending.length ? "warn" : undefined}
        />
        <StatTile
          label="Blocked today"
          value={String(blocked.length + critical.length)}
          hint="guardrail + risk-engine rejections"
          tone={blocked.length || critical.length ? "danger" : undefined}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel
            title="Recent transactions"
            subtitle="Every submit is attributed to the agent that made it."
            source={transactions.source}
            error={transactions.error}
          >
            {transactions.data.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm" style={{ color: "var(--text-faint)" }}>
                No transactions yet.
              </div>
            ) : (
              <Table head={["Agent", "Chain", "To", "Value", "Status", "When"]}>
                {transactions.data.slice(0, 8).map((tx) => (
                  <Row key={tx.id}>
                    <Cell mono>{tx.agentName}</Cell>
                    <Cell dim>{chainLabel(tx.chain)}</Cell>
                    <Cell mono dim>
                      {truncate(tx.to, 10, 6)}
                    </Cell>
                    <Cell right mono>
                      {tx.value} {tx.symbol}
                    </Cell>
                    <Cell>
                      <TxStatus status={tx.status} />
                    </Cell>
                    <Cell dim>{since(tx.createdAt, DEMO_NOW)}</Cell>
                  </Row>
                ))}
              </Table>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel
            title="Agent fleet"
            subtitle="Authority is per-agent, not per-org."
            source={agents.source}
            error={agents.error}
          >
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {agents.data.map((agent) => (
                <li key={agent.id} className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">{agent.name}</span>
                    {agent.intentsEnabled ? (
                      <Badge tone="accent">signs</Badge>
                    ) : (
                      <Badge>read-only</Badge>
                    )}
                    {agent.shroudEnabled ? <Badge tone="violet">shroud</Badge> : null}
                  </div>
                  <div className="mt-1 text-xs" style={{ color: "var(--text-dim)" }}>
                    {agent.role} · token TTL {agent.tokenTtlSeconds}s
                  </div>
                  <div className="mt-1 font-mono text-xs" style={{ color: "var(--text-faint)" }}>
                    cap {usd(Number(agent.guardrails.maxValue))} / tx ·{" "}
                    {usd(agent.spentTodayUsd)} today
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel
            title="Needs a human"
            subtitle="Gates that fired since midnight."
            source={approvals.source}
            error={approvals.error}
          >
            {pending.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm" style={{ color: "var(--text-faint)" }}>
                Nothing waiting.
              </div>
            ) : (
              <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
                {pending.map((a) => (
                  <li key={a.id} className="px-4 py-3">
                    <div className="text-sm">{a.summary}</div>
                    <div className="mt-1 font-mono text-xs" style={{ color: "var(--text-faint)" }}>
                      {a.collectedSignatures}/{a.requiredSignatures} signatures ·{" "}
                      {a.triggeredBy}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t px-4 py-2" style={{ borderColor: "var(--border)" }}>
              <Link href="/approvals" className="text-xs" style={{ color: "var(--accent)" }}>
                Review approvals →
              </Link>
            </div>
          </Panel>
        </div>
      </div>

      {critical.length > 0 ? (
        <div className="mt-6">
          <Panel
            title="Critical risk events"
            subtitle="The risk engine stopped these without waiting to be asked."
            source={risk.source}
            error={risk.error}
          >
            <Table head={["Severity", "Kind", "Principal", "Detail", "When"]}>
              {critical.map((event) => (
                <Row key={event.id}>
                  <Cell>
                    <Badge tone="danger">{event.severity}</Badge>
                  </Cell>
                  <Cell mono>{event.kind}</Cell>
                  <Cell mono dim>
                    {event.principal}
                  </Cell>
                  <Cell dim>
                    <span className="block max-w-md truncate">{event.detail}</span>
                  </Cell>
                  <Cell dim>{since(event.at, DEMO_NOW)}</Cell>
                </Row>
              ))}
            </Table>
            <div className="border-t px-4 py-2" style={{ borderColor: "var(--border)" }}>
              <Link href="/redteam" className="text-xs" style={{ color: "var(--danger)" }}>
                See how these were caught →
              </Link>
            </div>
          </Panel>
        </div>
      ) : null}
    </>
  );
}
