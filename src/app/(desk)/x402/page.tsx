import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { x402Calls } from "@/lib/fixtures";
import { DEMO_NOW } from "@/lib/fixtures";
import { since, usd } from "@/lib/format";

export const metadata = { title: "x402" };

export default function X402Page() {
  const paid = x402Calls.filter((c) => c.status === "paid");
  const spent = paid.reduce((sum, c) => sum + c.priceUsd, 0);
  const cached = x402Calls.filter((c) => c.status === "cached");

  return (
    <>
      <PageHeader
        title="x402 micropayments"
        lede="An agent that needs data can buy it directly. No API key to provision, no account to create, no subscription to forget about — a 402 response carries a price, and the SDK pays it in USDC if the price is under the ceiling you set."
        api={[
          "HTTP 402 → X-PAYMENT",
          "GET /v1/billing/x402-config",
          "client.x402.getPaymentRequirement()",
          "client.x402.pay()",
          "client.x402.withPayment()",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Calls" value={String(x402Calls.length)} />
        <StatTile label="Paid" value={String(paid.length)} tone="ok" />
        <StatTile label="Spent" value={usd(spent)} tone="accent" hint="USDC on Base" />
        <StatTile
          label="Served from cache"
          value={String(cached.length)}
          hint="paid once, reused"
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Recent purchases"
          subtitle="Fractions of a cent, attributed to the agent that spent them."
          source="demo"
        >
          <Table head={["Resource", "Agent", "Price", "Network", "Status", "When"]}>
            {x402Calls.map((call) => (
              <Row key={call.id}>
                <Cell mono dim>
                  <span className="block max-w-md truncate">{call.resource}</span>
                </Cell>
                <Cell mono>{call.agentName}</Cell>
                <Cell right mono>
                  {usd(call.priceUsd)}
                </Cell>
                <Cell mono dim>
                  {call.network}
                </Cell>
                <Cell>
                  <Badge
                    tone={
                      call.status === "paid"
                        ? "ok"
                        : call.status === "cached"
                          ? "accent"
                          : "danger"
                    }
                  >
                    {call.status}
                  </Badge>
                </Cell>
                <Cell dim>{since(call.at, DEMO_NOW)}</Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Autopay with a ceiling"
            subtitle="The ceiling is the whole safety story — without it, a 402 loop drains the wallet."
          >
            <div className="p-4">
              <Code>{`const client = createClient({
  baseUrl: "https://api.1claw.xyz",
  apiKey: process.env.AGENT_KEY,

  // Sign x402 payment payloads with the agent's HSM key.
  x402Signer: signer,

  // Never auto-pay more than a cent for a single call. Anything
  // pricier comes back as PaymentRequiredError for a human to look at.
  maxAutoPayUsd: 0.01,
  network: "eip155:8453",   // Base
});

// A 402 is retried once, transparently, with an X-PAYMENT header.
const { data } = await client.secrets.get(vaultId, "coingecko/pro_api_key");`}</Code>
            </div>
          </Panel>

          <Panel
            title="Handling the refusal"
            subtitle="An over-ceiling price is a decision, not an error to swallow."
          >
            <div className="p-4">
              <Code>{`import { PaymentRequiredError } from "@1claw/sdk";

try {
  await agent.x402.withPayment(vaultId, "premium/feed");
} catch (err) {
  if (err instanceof PaymentRequiredError) {
    // err.paymentRequirement carries the asking price and the payTo
    // address. Queue it for a human rather than raising the ceiling.
    await requestApproval({
      summary: \`Pay \${err.paymentRequirement.amount} for \${resource}\`,
    });
  }
}`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
