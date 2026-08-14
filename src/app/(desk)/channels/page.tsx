import { Badge, Code, Panel, PageHeader, StatTile } from "@/components/ui";
import { getChannels } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since } from "@/lib/format";

export const metadata = { title: "Channels" };

export default async function ChannelsPage() {
  const channels = await getChannels();
  const messages = channels.data.reduce((sum, c) => sum + c.messageCount, 0);

  return (
    <>
      <PageHeader
        title="Channels"
        lede="How the agents talk to each other and to the people responsible for them. A channel is addressable, permissioned, and logged — not a shared prompt."
        api={[
          "GET /v1/agents/{id}/channels",
          "POST /v1/agents/{id}/channels",
          "POST /v1/agents/{id}/channels/{cid}/messages",
          "GET /v1/agents/{id}/chat/conversations",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatTile label="Channels" value={String(channels.data.length)} />
        <StatTile label="Messages" value={String(messages)} />
        <StatTile
          label="With a human"
          value={String(channels.data.filter((c) => c.kind.includes("human")).length)}
          tone="violet"
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Channels"
          source={channels.source}
          error={channels.error}
        >
          <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
            {channels.data.map((channel) => (
              <li key={channel.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm">#{channel.name}</span>
                  <Badge tone={channel.kind.includes("human") ? "violet" : "accent"}>
                    {channel.kind}
                  </Badge>
                  <span
                    className="ml-auto font-mono text-xs"
                    style={{ color: "var(--text-faint)" }}
                  >
                    {channel.messageCount} messages ·{" "}
                    {since(channel.lastMessageAt, DEMO_NOW)}
                  </span>
                </div>
                <div className="mt-1.5 text-sm" style={{ color: "var(--text-dim)" }}>
                  {channel.lastMessage}
                </div>
                <div
                  className="mt-1 font-mono text-xs"
                  style={{ color: "var(--text-faint)" }}
                >
                  {channel.members.join(", ")}
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Delegation, not impersonation"
            subtitle="When one agent asks another to act, the authority is explicit and bounded."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                The researcher cannot sign anything. When it concludes the desk
                should rebalance, it does not borrow the rebalancer&apos;s key — it
                sends a message, and the rebalancer decides under its own limits.
                Where a real handoff of authority is needed, a delegation makes it
                explicit, scoped, and expiring.
              </p>
              <Code>{`await client.agents.createDelegation(researcherId, {
  to_agent_id: rebalancerId,
  scopes: ["intents:simulate"],   // simulate only — never submit
  max_value: "0",
  expires_at: new Date(Date.now() + 3600_000).toISOString(),
});

// Every use of it is recorded against both agents.
const { data } = await client.platform.getDelegationLog(connectionId);`}</Code>
            </div>
          </Panel>

          <Panel
            title="Reaching a human"
            subtitle="An approval nobody sees is an outage."
          >
            <div className="p-4">
              <Code>{`await client.channels.sendMessage(rebalancerId, approvalsChannelId, {
  content: [
    "Rebalance needs a second signature.",
    "",
    "  12,500 USDC → 0xA1b2…5678 (ethereum)",
    "  reason: exceeds tx_max_value (10000)",
    "  expires: in 46m",
    "",
    "Review: https://desk.meridianlabs.dev/approvals",
  ].join("\\n"),
});`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
