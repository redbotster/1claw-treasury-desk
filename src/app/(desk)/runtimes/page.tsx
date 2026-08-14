import { RuntimeControls } from "@/components/runtime-controls";
import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getRuntimes } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since } from "@/lib/format";

export const metadata = { title: "Runtimes" };

export default async function RuntimesPage() {
  const runtimes = await getRuntimes();
  const running = runtimes.data.filter((r) => r.status === "running");

  return (
    <>
      <PageHeader
        title="Runtimes"
        lede="Managed containers where the agents actually execute. Running them here rather than on your own infrastructure means the credential never has to leave the platform to reach the process that uses it."
        api={[
          "GET /v1/runtimes",
          "POST /v1/runtimes",
          "POST /v1/runtimes/{id}/start",
          "POST /v1/runtimes/{id}/stop",
          "GET /v1/runtimes/{id}/logs",
          "POST /v1/runtimes/{id}/shell",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatTile label="Runtimes" value={String(runtimes.data.length)} />
        <StatTile label="Running" value={String(running.length)} tone="ok" />
        <StatTile
          label="HTTP-exposed"
          value={String(runtimes.data.filter((r) => r.exposeHttp).length)}
          hint="reachable from outside"
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Containers"
          subtitle="Each runtime is bound to exactly one agent and inherits its authority."
          source={runtimes.source}
          error={runtimes.error}
        >
          <Table
            head={["Name", "Agent", "Slug", "Image", "HTTP", "Idle", "Deployed", "Status", ""]}
          >
            {runtimes.data.map((runtime) => (
              <Row key={runtime.id}>
                <Cell mono>{runtime.name}</Cell>
                <Cell dim mono>
                  {runtime.agentName}
                </Cell>
                <Cell dim mono>
                  {runtime.slug}
                </Cell>
                <Cell dim mono>
                  {runtime.image}
                </Cell>
                <Cell>
                  {runtime.exposeHttp ? <Badge tone="accent">exposed</Badge> : <Badge>—</Badge>}
                </Cell>
                <Cell right mono dim>
                  {runtime.idleTimeoutSecs}s
                </Cell>
                <Cell dim>{since(runtime.lastDeploy, DEMO_NOW)}</Cell>
                <Cell>
                  <Badge
                    tone={
                      runtime.status === "running"
                        ? "ok"
                        : runtime.status === "crashed"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {runtime.status}
                  </Badge>
                </Cell>
                <Cell>
                  <RuntimeControls runtimeId={runtime.id} status={runtime.status} />
                </Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <Panel
          title="Deploying an agent"
          subtitle="The runtime authenticates as its agent; no key is baked into the image."
        >
          <div className="p-4">
            <Code>{`await client.runtimes.create({
  name: "rebalancer-worker",
  agent_id: rebalancerId,
  preset: "node22",

  // Scales to zero. Cost follows work, not uptime.
  idle_timeout_secs: 900,

  // Not reachable from the internet — it only makes outbound calls.
  expose_http: false,

  // Non-secret configuration only. Anything sensitive is read from the
  // vault at runtime, so it is never in an image layer or an env dump.
  env_public: { TARGET_NAMESPACE: "targets", DRIFT_BPS: "250" },
});

// Shell access is off by default and, when enabled, gated behind a passkey.
await client.runtimes.createShellSession(runtimeId);`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}
