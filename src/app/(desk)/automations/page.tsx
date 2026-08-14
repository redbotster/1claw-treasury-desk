import { AutomationTrigger } from "@/components/automation-trigger";
import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getAutomations } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since } from "@/lib/format";

export const metadata = { title: "Automations" };

export default async function AutomationsPage() {
  const automations = await getAutomations();

  const enabled = automations.data.filter((a) => a.enabled);
  const runsToday = automations.data.reduce((sum, a) => sum + a.runsToday, 0);
  const failing = automations.data.filter((a) => a.lastStatus === "failed");

  return (
    <>
      <PageHeader
        title="Automations"
        lede="The desk running without anyone watching it. Cron for the scheduled work, webhooks for the reactive work, and the same guardrails on both."
        api={[
          "GET /v1/automations",
          "POST /v1/automations",
          "POST /v1/automations/{id}/trigger",
          "GET /v1/automations/{id}/runs",
          "POST /v1/automations/{id}/rotate-webhook-token",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Automations" value={String(automations.data.length)} />
        <StatTile label="Enabled" value={String(enabled.length)} tone="ok" />
        <StatTile label="Runs today" value={String(runsToday)} tone="accent" />
        <StatTile
          label="Failing"
          value={String(failing.length)}
          tone={failing.length ? "danger" : undefined}
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Workflows"
          subtitle="Each one runs as its agent, with that agent's authority — never more."
          source={automations.source}
          error={automations.error}
        >
          <Table
            head={["Name", "Agent", "Trigger", "Schedule", "Last run", "Runs", "Status", ""]}
          >
            {automations.data.map((automation) => (
              <Row key={automation.id}>
                <Cell mono>{automation.name}</Cell>
                <Cell dim mono>
                  {automation.agentName}
                </Cell>
                <Cell>
                  <Badge tone={automation.trigger === "cron" ? "accent" : "violet"}>
                    {automation.trigger}
                  </Badge>
                </Cell>
                <Cell mono dim>
                  <span className="block max-w-xs truncate">{automation.schedule}</span>
                </Cell>
                <Cell dim>
                  {automation.lastRun ? since(automation.lastRun, DEMO_NOW) : "never"}
                </Cell>
                <Cell right mono dim>
                  {automation.runsToday}
                </Cell>
                <Cell>
                  <Badge
                    tone={
                      automation.lastStatus === "success"
                        ? "ok"
                        : automation.lastStatus === "failed"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {automation.lastStatus}
                  </Badge>
                </Cell>
                <Cell>
                  <AutomationTrigger automationId={automation.id} />
                </Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="What the nightly rebalance does"
            subtitle="Simulation is a step, not an afterthought — a failed simulation aborts before anything signs."
          >
            <div className="p-4">
              <Code>{`await client.automations.create({
  name: "nightly-rebalance",
  agent_id: rebalancerId,
  trigger_type: "cron",
  cron_expr: "0 2 * * *",
  timezone: "America/New_York",
  workflow_spec: {
    steps: [
      { action: "memory.get", namespace: "targets", key: "portfolio_weights" },
      { action: "portfolio.read" },
      { action: "intents.simulate", on_failure: "abort" },
      { action: "intents.submit", require_approval_over_usd: 10000 },
      { action: "memory.put", namespace: "runs", key: "{{run_id}}" },
    ],
  },
});`}</Code>
            </div>
          </Panel>

          <Panel
            title="Webhook triggers"
            subtitle="Reactive work, with the inbound payload treated as hostile."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                The invoice automation fires on a Stripe webhook. Its first step
                is not to read a secret — it is to run the invoice memo through
                Shroud, because that memo is attacker-controlled text that is
                about to reach a model.
              </p>
              <Code>{`workflow_spec: {
  steps: [
    // The memo is untrusted input. Inspect before anything else.
    { action: "shroud.inspect", input: "{{payload.memo}}", on_threat: "abort" },
    { action: "secrets.get", key: "stripe/live_secret_key" },
    { action: "intents.submit", require_approval_over_usd: 2500 },
  ],
}

// Rotate the webhook token if it ever leaks.
await client.automations.rotateWebhookToken(automationId);`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
