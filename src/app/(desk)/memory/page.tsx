import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getMemory } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since } from "@/lib/format";

export const metadata = { title: "Memory" };

export default async function MemoryPage() {
  const memory = await getMemory();

  const namespaces = [...new Set(memory.data.map((e) => e.namespace))];
  const durable = memory.data.filter((e) => e.ttlSeconds === null);
  const ephemeral = memory.data.filter((e) => e.ttlSeconds !== null);

  return (
    <>
      <PageHeader
        title="Memory"
        lede="State that outlives a single run. Durable entries hold the desk's intent — target weights, vendor records. TTL-scoped entries hold what was true a moment ago and should not be trusted tomorrow."
        api={[
          "GET /v1/agents/{id}/memory/namespaces",
          "GET /v1/agents/{id}/memory/{ns}",
          "PUT /v1/agents/{id}/memory/{ns}/{key}",
          "POST /v1/agents/{id}/memory/search",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Entries" value={String(memory.data.length)} />
        <StatTile label="Namespaces" value={String(namespaces.length)} />
        <StatTile label="Durable" value={String(durable.length)} tone="accent" />
        <StatTile label="Expiring" value={String(ephemeral.length)} hint="TTL-scoped" />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Entries"
          subtitle="Scoped per agent — one agent cannot read another's memory."
          source={memory.source}
          error={memory.error}
        >
          <Table head={["Namespace", "Key", "Value", "TTL", "Updated"]}>
            {memory.data.map((entry) => (
              <Row key={`${entry.namespace}/${entry.key}`}>
                <Cell>
                  <Badge tone="violet">{entry.namespace}</Badge>
                </Cell>
                <Cell mono>{entry.key}</Cell>
                <Cell mono dim>
                  <span className="block max-w-lg truncate">{entry.preview}</span>
                </Cell>
                <Cell right mono dim>
                  {entry.ttlSeconds === null ? "durable" : `${entry.ttlSeconds}s`}
                </Cell>
                <Cell dim>{since(entry.updatedAt, DEMO_NOW)}</Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Durable vs scratch"
            subtitle="The TTL is a correctness control, not a storage optimisation."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                A stale price snapshot is worse than no snapshot: the rebalancer
                would act confidently on it. Giving it a 15-minute TTL means the
                agent is forced to re-fetch rather than quietly using yesterday&apos;s
                number.
              </p>
              <Code>{`// Intent. Survives restarts, redeploys, and key rotations.
await client.memory.put(agentId, "targets", "portfolio_weights", {
  value: { USDC: 0.45, WETH: 0.30, cbBTC: 0.15, SOL: 0.10 },
});

// Observation. Expires, deliberately.
await client.memory.put(agentId, "scratch", "last_price_snapshot", {
  value: prices,
  ttl_seconds: 900,
});`}</Code>
            </div>
          </Panel>

          <Panel
            title="Search"
            subtitle="Retrieval across an agent's own namespaces."
          >
            <div className="p-4">
              <Code>{`const { data } = await client.memory.search(agentId, {
  query: "what did we decide about Base liquidity depth",
  namespaces: ["findings", "targets"],
  limit: 5,
});

// Feed the hits back into the model as grounded context, instead of
// letting it reconstruct the decision from an ageing prompt.`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
