import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getConnections } from "@/lib/data";
import { hasPlatformCredentials } from "@/lib/env";
import { DEMO_NOW } from "@/lib/fixtures";
import { chainLabel, since, usd } from "@/lib/format";
import { TREASURY_DESK_TEMPLATE } from "@/lib/template";

export const metadata = { title: "Connections" };

export default async function PlatformPage() {
  const connections = await getConnections();

  const bootstrapped = connections.data.filter((c) => c.status === "bootstrapped");
  const pending = connections.data.filter((c) => c.status === "pending_claim");
  const totalCap = connections.data.reduce((sum, c) => sum + c.spendCapUsd, 0);

  return (
    <>
      <PageHeader
        title="Platform"
        lede="The desk as a product rather than an internal tool. Each customer is provisioned from one declarative template, and the platform can never read what it provisions."
        api={[
          "POST /v1/platform/apps",
          "POST /v1/platform/apps/{id}/templates",
          "POST /v1/platform/users/upsert",
          "POST /v1/platform/connections/{id}/bootstrap",
          "POST /v1/platform/apps/{id}/spend-policies",
          "GET /v1/platform/apps/{id}/users",
        ]}
      />

      {!hasPlatformCredentials() ? (
        <div
          className="mb-6 rounded-lg border p-4 text-sm"
          style={{ borderColor: "var(--warn)", color: "var(--text-dim)" }}
        >
          <strong style={{ color: "var(--warn)" }}>Platform API not configured.</strong>{" "}
          These screens need <code className="font-mono text-xs">ONECLAW_PLATFORM_KEY</code>{" "}
          and <code className="font-mono text-xs">ONECLAW_PLATFORM_APP_ID</code>, which
          require a Pro or higher subscription. Run{" "}
          <code className="font-mono text-xs">npm run bootstrap:platform</code> to
          register the app and template, then add the values to{" "}
          <code className="font-mono text-xs">.env.local</code>.
        </div>
      ) : null}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Connections" value={String(connections.data.length)} />
        <StatTile label="Bootstrapped" value={String(bootstrapped.length)} tone="ok" />
        <StatTile
          label="Awaiting claim"
          value={String(pending.length)}
          tone={pending.length ? "warn" : undefined}
          hint="claim URLs expire in 10 minutes"
        />
        <StatTile label="Combined spend cap" value={usd(totalCap)} />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Connected users"
          subtitle="Each one has its own vault, its own agents, and its own keys — in its own org."
          source={connections.source}
          error={connections.error}
        >
          <Table
            head={["Customer", "Connection", "Vault", "Agents", "Chains", "Cap", "Status", "Since"]}
          >
            {connections.data.map((connection) => (
              <Row key={connection.id}>
                <Cell>{connection.displayName}</Cell>
                <Cell mono dim>
                  {connection.id}
                </Cell>
                <Cell mono dim>
                  {connection.vaultId}
                </Cell>
                <Cell right mono>
                  {connection.agentIds.length}
                </Cell>
                <Cell dim>
                  <span className="block max-w-xs truncate">
                    {connection.chains.map(chainLabel).join(", ") || "—"}
                  </span>
                </Cell>
                <Cell right mono>
                  {usd(connection.spendCapUsd)}
                </Cell>
                <Cell>
                  <Badge
                    tone={
                      connection.status === "bootstrapped"
                        ? "ok"
                        : connection.status === "pending_claim"
                          ? "warn"
                          : "neutral"
                    }
                  >
                    {connection.status.replace("_", " ")}
                  </Badge>
                </Cell>
                <Cell dim>{since(connection.connectedAt, DEMO_NOW)}</Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <Panel
          title="The bootstrap template"
          subtitle="What every customer of this desk gets, declared once. Note what the agents deliberately do not get."
        >
          <div className="p-4">
            <Code>{JSON.stringify(TREASURY_DESK_TEMPLATE.spec, null, 2)}</Code>
          </div>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Provisioning a customer"
            subtitle="Four calls from signup to a working, funded, guardrailed agent fleet."
          >
            <div className="p-4">
              <Code>{`// 1. Register the app once. The plt_ key is shown exactly once.
const { data: app } = await client.platform.createApp({
  name: "Autonomous Treasury Desk",
  slug: "treasury-desk",
  billing_model: "hybrid",
  auth_mode: "user_signin",
  redirect_uris: ["https://desk.example.com/api/auth/callback"],
});

// 2. Store the template.
const { data: template } = await client.platform.createTemplate(app.id, {
  name: "treasury-desk-v1",
  spec: TREASURY_DESK_TEMPLATE.spec,
});

// 3. Provision the user.
const { data: user } = await client.platform.upsertUser({
  email: "finance@larkfield.co",
  display_name: "Larkfield Co",
});

// 4. Apply the template. Returns a claim URL valid for 10 minutes.
const { data: boot } = await client.platform.bootstrapUser(
  user.connection_id,
  { template_id: template.id, return_to: "https://desk.example.com/welcome" },
);

// boot.summary.agent_api_key is one-time. It is never retrievable again.`}</Code>
            </div>
          </Panel>

          <Panel
            title="What the platform cannot do"
            subtitle="The custody boundary is the reason this is safe to build on."
          >
            <div className="grid gap-3 p-4 text-sm" style={{ color: "var(--text-dim)" }}>
              <p>
                The <code className="font-mono text-xs">plt_</code> key provisions
                resources and reads their metadata. It cannot decrypt a connected
                user&apos;s secrets, cannot reach their signing keys, and cannot grant
                itself access to either.
              </p>
              <p>
                Widening access is user-initiated: the customer grants the platform
                a scoped delegation, and the platform can see it was granted but
                cannot create it. Every use is written to a delegation log the
                customer can read.
              </p>
              <p>
                This is what makes the multi-tenant story defensible. &ldquo;We host
                your agents&rdquo; usually means &ldquo;we hold your credentials&rdquo;. Here it does
                not, and the API refuses rather than the operator promising.
              </p>
            </div>
          </Panel>
        </div>

        <Panel
          title="Webhooks"
          subtitle="Delivered with an HMAC signature. Verified at /api/webhooks/1claw."
        >
          <div className="p-4">
            <Code>{`await client.webhooks.create({
  url: "https://desk.example.com/api/webhooks/1claw",
  events: [
    "connection.created",
    "connection.bootstrapped",
    "approval.requested",
    "approval.executed",
    "risk.event.high",
    "transaction.confirmed",
  ],
});
// The response carries the signing secret — store it as
// ONECLAW_WEBHOOK_SECRET. Rotate with rotateWebhookSecret(appId).`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}
