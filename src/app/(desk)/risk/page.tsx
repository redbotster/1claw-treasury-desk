import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getRiskEvents, getSecrets } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since } from "@/lib/format";

export const metadata = { title: "Risk engine" };

export default async function RiskPage() {
  const [risk, secrets] = await Promise.all([getRiskEvents(), getSecrets()]);

  const blocked = risk.data.filter((e) => e.action === "blocked");
  const critical = risk.data.filter((e) => e.severity === "critical");
  const honeytokens = secrets.data.filter((s) => s.readableBy.length === 0);

  return (
    <>
      <PageHeader
        title="Risk engine"
        lede="Guardrails answer 'is this allowed'. The risk engine answers 'is this normal' — scoring principals on behaviour, and catching the compromise that stays inside the rules."
        api={[
          "GET /v1/risk/events",
          "GET /v1/risk/verdicts",
          "GET /v1/risk/verdicts/{type}/{id}",
          "POST /v1/risk/honeytokens",
          "GET /v1/risk/honeytokens",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Events" value={String(risk.data.length)} />
        <StatTile
          label="Critical"
          value={String(critical.length)}
          tone={critical.length ? "danger" : undefined}
        />
        <StatTile label="Blocked" value={String(blocked.length)} tone="ok" />
        <StatTile
          label="Honeytokens"
          value={String(honeytokens.length)}
          tone="violet"
          hint="reads are always suspicious"
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Events"
          subtitle="Severity comes from the rolling verdict on the principal, not the single event."
          source={risk.source}
          error={risk.error}
        >
          <Table head={["Severity", "Kind", "Principal", "Detail", "Action", "When"]}>
            {risk.data.map((event) => (
              <Row key={event.id}>
                <Cell>
                  <Badge
                    tone={
                      event.severity === "critical" || event.severity === "high"
                        ? "danger"
                        : event.severity === "medium"
                          ? "warn"
                          : "neutral"
                    }
                  >
                    {event.severity}
                  </Badge>
                </Cell>
                <Cell mono>{event.kind}</Cell>
                <Cell mono dim>
                  {event.principal}
                </Cell>
                <Cell dim>
                  <span className="block max-w-lg truncate">{event.detail}</span>
                </Cell>
                <Cell>
                  <Badge
                    tone={
                      event.action === "blocked"
                        ? "ok"
                        : event.action === "flagged"
                          ? "warn"
                          : "neutral"
                    }
                  >
                    {event.action}
                  </Badge>
                </Cell>
                <Cell dim>{since(event.at, DEMO_NOW)}</Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Honeytokens"
            subtitle="A secret nobody has a reason to read."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                <code className="font-mono text-xs">internal/canary_token</code> sits
                in the vault with no policy pointing at it. No legitimate workflow
                touches it. A read attempt is not a policy violation to be measured
                against a threshold — it is proof that something is enumerating the
                vault, and it fires immediately.
              </p>
              <Code>{`await client.risk.createHoneytoken({
  vault_id: vaultId,
  secret_path: "internal/canary_token",
  notes: "No grants. Any read is exfiltration.",
});

// Later, in the events feed:
// { event_type: "honeytoken_read", principal_id: "payer",
//   severity: "high", action: "blocked" }`}</Code>
            </div>
          </Panel>

          <Panel
            title="Verdicts"
            subtitle="A score per principal, decaying over time, that other systems can gate on."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                Individually, three of today&apos;s events look survivable. Together, on
                one agent, inside ten minutes, they are an incident. The verdict is
                what lets a policy say &ldquo;require two approvals from anything the risk
                engine currently rates high&rdquo;.
              </p>
              <Code>{`const { verdict } = await client.risk.getVerdict("agent", payerId);
// {
//   score: 87,
//   severity: "critical",
//   reasons: [
//     { detector: "prompt_injection",     severity: "critical", … },
//     { detector: "guardrail_violation",  severity: "critical", … },
//     { detector: "honeytoken_read",      severity: "high",     … },
//   ],
// }

// Feed it straight into a Cedar condition:
//   when { context.risk_severity == "critical" } → forbid`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
