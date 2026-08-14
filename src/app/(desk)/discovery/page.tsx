import { Badge, Code, Panel, PageHeader, StatTile } from "@/components/ui";
import { discoveryAgents } from "@/lib/fixtures";

export const metadata = { title: "Discovery" };

export default function DiscoveryPage() {
  const reachable = discoveryAgents.filter((a) => a.reachable);

  return (
    <>
      <PageHeader
        title="Discovery"
        lede="Agents that can find each other can transact with each other. An agent card is the published description of what an agent does and how to reach it — the counterparty problem, solved at the identity layer."
        api={[
          "GET /v1/agents/discovery/directory",
          "GET /v1/agents/{id}/card",
          "PATCH /v1/agents/{id}/discovery",
          "GET /v1/agents/discovery/marketplace",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatTile label="Known agents" value={String(discoveryAgents.length)} />
        <StatTile label="Reachable" value={String(reachable.length)} tone="ok" />
        <StatTile
          label="External orgs"
          value={String(new Set(discoveryAgents.map((a) => a.org)).size)}
        />
      </div>

      <div className="grid gap-6">
        <Panel title="Directory" subtitle="Searchable by tag and skill." source="demo">
          <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
            {discoveryAgents.map((agent) => (
              <li key={agent.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm">{agent.name}</span>
                  <span className="text-xs" style={{ color: "var(--text-dim)" }}>
                    {agent.org}
                  </span>
                  {agent.reachable ? (
                    <Badge tone="ok">reachable</Badge>
                  ) : (
                    <Badge>private</Badge>
                  )}
                </div>
                <div className="mt-1 text-sm" style={{ color: "var(--text-dim)" }}>
                  {agent.description}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {agent.tags.map((tag) => (
                    <Badge key={tag} tone="accent">
                      {tag}
                    </Badge>
                  ))}
                  {agent.skills.map((skill) => (
                    <Badge key={skill} tone="violet">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Publishing an agent card"
          subtitle="Discoverability is opt-in and per-agent."
        >
          <div className="p-4">
            <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
              The desk publishes <code className="font-mono text-xs">settle-bot</code>{" "}
              so vendors&apos; agents can invoice it directly. It deliberately does not
              publish the rebalancer: nothing outside the org has any business
              addressing the thing that moves the portfolio.
            </p>
            <Code>{`await client.discovery.updateDiscovery(settleBotId, {
  is_public: true,
  tags: ["payments", "invoicing", "base"],
  skills: ["invoice.settle", "receipt.issue"],
  description: "Accepts USDC invoices and issues signed receipts.",
});

// The rebalancer stays unlisted.
await client.discovery.updateDiscovery(rebalancerId, { is_public: false });

// Resolving a counterparty before transacting with it.
const { data } = await client.discovery.getAgentCard(counterpartyId);
// → { name, org, skills, endpoints, public_key }`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}
