import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getAuditEvents } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since, stamp } from "@/lib/format";

export const metadata = { title: "Audit log" };

export default async function AuditPage() {
  const audit = await getAuditEvents();

  const denied = audit.data.filter((e) => e.outcome === "denied");
  const byAgent = audit.data.filter((e) => e.actorType === "agent");
  const byHuman = audit.data.filter((e) => e.actorType === "user");

  return (
    <>
      <PageHeader
        title="Audit log"
        lede="Every read, every submit, every refusal — attributed to a specific principal. The denials matter as much as the successes: they are the record of the system working."
        api={["GET /v1/audit/events", "GET /v1/agents/audit", "GET /v1/platform/apps/{id}/audit"]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Events" value={String(audit.data.length)} />
        <StatTile label="By agents" value={String(byAgent.length)} tone="accent" />
        <StatTile label="By humans" value={String(byHuman.length)} />
        <StatTile
          label="Denied"
          value={String(denied.length)}
          tone={denied.length ? "warn" : undefined}
          hint="refusals are first-class events"
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Events"
          subtitle="Principal-typed: you can always tell whether a human or an agent did it."
          source={audit.source}
          error={audit.error}
        >
          <Table head={["When", "Actor", "Type", "Action", "Resource", "Outcome", "IP"]}>
            {audit.data.map((event) => (
              <Row key={event.id}>
                <Cell dim mono>
                  <span title={stamp(event.at)}>{since(event.at, DEMO_NOW)}</span>
                </Cell>
                <Cell mono>{event.actor}</Cell>
                <Cell>
                  <Badge
                    tone={
                      event.actorType === "agent"
                        ? "accent"
                        : event.actorType === "user"
                          ? "violet"
                          : "neutral"
                    }
                  >
                    {event.actorType}
                  </Badge>
                </Cell>
                <Cell mono>{event.action}</Cell>
                <Cell mono dim>
                  <span className="block max-w-sm truncate">{event.resource}</span>
                </Cell>
                <Cell>
                  <Badge
                    tone={
                      event.outcome === "success"
                        ? "ok"
                        : event.outcome === "denied"
                          ? "danger"
                          : "warn"
                    }
                  >
                    {event.outcome}
                  </Badge>
                </Cell>
                <Cell mono dim>
                  {event.ip}
                </Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <Panel
          title="Querying and export"
          subtitle="Compliance wants a filterable record, not a log file."
        >
          <div className="p-4">
            <Code>{`// Everything one agent did in a window — the question you actually
// ask during an incident.
const { data } = await client.audit.query({
  actor_id: payerId,
  from: "2026-08-14T00:00:00Z",
  to:   "2026-08-14T23:59:59Z",
  limit: 500,
});

// Just the refusals.
const denials = data.events.filter((e) => e.details.outcome === "denied");

// Full org export, for a retention archive or an auditor.
const { data: dump } = await client.auth.exportData();`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}
