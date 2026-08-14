import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getCards } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since, usd } from "@/lib/format";

export const metadata = { title: "Cards" };

export default async function CardsPage() {
  const cards = await getCards();

  const active = cards.data.filter((c) => c.status === "active");
  const balance = active.reduce((sum, c) => sum + c.balanceUsd, 0);
  const loaded = cards.data.reduce((sum, c) => sum + c.loadedUsd, 0);

  return (
    <>
      <PageHeader
        title="Cards"
        lede="Not everything an agent needs to buy accepts crypto. Prepaid cards give the fiat side the same shape as the on-chain side: a hard balance, a named holder, and an audit trail."
        api={[
          "GET /v1/cards",
          "POST /v1/agents/{id}/cards",
          "POST /v1/cards/{id}/reveal",
          "POST /v1/cards/{id}/void",
          "GET /v1/cards/gift-cards/search",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Cards" value={String(cards.data.length)} />
        <StatTile label="Active" value={String(active.length)} tone="ok" />
        <StatTile label="Available balance" value={usd(balance)} tone="accent" />
        <StatTile label="Lifetime loaded" value={usd(loaded)} />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Issued cards"
          subtitle="A card is capital already committed — the balance is the ceiling, no policy required."
          source={cards.source}
          error={cards.error}
        >
          <Table
            head={["Card", "Kind", "Holder", "Balance", "Loaded", "Status", "Issued"]}
          >
            {cards.data.map((card) => (
              <Row key={card.id}>
                <Cell mono>
                  {card.brand} ···· {card.last4}
                </Cell>
                <Cell dim>{card.kind === "prepaid" ? "prepaid" : "gift card"}</Cell>
                <Cell mono dim>
                  {card.agentName}
                </Cell>
                <Cell right mono>
                  {usd(card.balanceUsd)}
                </Cell>
                <Cell right mono dim>
                  {usd(card.loadedUsd)}
                </Cell>
                <Cell>
                  <Badge
                    tone={
                      card.status === "active"
                        ? "ok"
                        : card.status === "voided"
                          ? "danger"
                          : "warn"
                    }
                  >
                    {card.status}
                  </Badge>
                </Cell>
                <Cell dim>{since(card.createdAt, DEMO_NOW)}</Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Ordering a card"
            subtitle="Paid for with x402, gated by its own per-agent limits."
          >
            <div className="p-4">
              <Code>{`// The agent pays for the card with USDC over x402 — no invoice,
// no account, no human in the purchase path.
await client.cards.order(agentId, {
  kind: "prepaid",
  amount_usd: "2000",
  country: "US",
});

// Card authority is separate from transaction authority. An agent that
// can move 10k on-chain does not automatically get a 10k card.
await client.agents.update(agentId, {
  cards_enabled: true,
  card_max_order_usd: "2000",
  card_daily_limit_usd: "2000",
  card_require_approval: true,   // every order still stops at a human
  card_reveal_enabled: false,    // the agent never sees the PAN
});`}</Code>
            </div>
          </Panel>

          <Panel
            title="Reveal is a separate right"
            subtitle="The card number is a credential like any other."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                An agent can hold a card, spend from it, and never be able to read
                its number. Reveal is governed by a per-card policy, and every
                reveal is a distinct audit event — so a compromised agent that
                tries to dump card details leaves a very loud trace.
              </p>
              <Code>{`// Requires card_reveal_enabled on the agent *and* a permissive
// reveal_policy on the card itself. Logged either way.
const { data, error } = await client.cards.reveal(cardId);

if (error) {
  // "policy_denied: reveal not permitted for principal type agent"
}`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
