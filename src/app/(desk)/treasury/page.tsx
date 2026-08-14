import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getPortfolio } from "@/lib/data";
import { chainLabel, compactUsd, truncate, usd } from "@/lib/format";

export const metadata = { title: "Treasury" };

export default async function TreasuryPage() {
  const portfolio = await getPortfolio();
  const { wallets, tokens, totalUsd } = portfolio.data;

  const active = wallets.filter((w) => w.active);
  const byChain = [...wallets].sort((a, b) => b.usd - a.usd);

  return (
    <>
      <PageHeader
        title="Treasury"
        lede="One wallet per chain, each backed by an HSM keypair. The private keys are not exportable by this app, by the agents, or by anyone without a password-gated export."
        api={[
          "GET /v1/portfolio",
          "GET /v1/treasury/wallets",
          "POST /v1/treasury/wallets/generate",
          "POST /v1/treasury/wallets/{chain}/send",
          "POST /v1/treasury/wallets/{chain}/swap",
          "GET /v1/treasury/wallets/spend-policy",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total value" value={compactUsd(totalUsd)} />
        <StatTile
          label="Active wallets"
          value={`${active.length} of ${wallets.length}`}
          hint={`${new Set(wallets.map((w) => w.chain)).size} chains`}
        />
        <StatTile
          label="Largest position"
          value={byChain[0] ? compactUsd(byChain[0].usd) : "—"}
          hint={byChain[0] ? chainLabel(byChain[0].chain) : undefined}
        />
        <StatTile
          label="Token positions"
          value={String(tokens.length)}
          hint="ERC-20 / SPL balances"
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Wallets"
          subtitle="Generated in one call across every supported chain."
          source={portfolio.source}
          error={portfolio.error}
        >
          <Table head={["Chain", "Address", "Balance", "Value", "Status"]}>
            {byChain.map((wallet) => (
              <Row key={`${wallet.chain}-${wallet.address}`}>
                <Cell>{chainLabel(wallet.chain)}</Cell>
                <Cell mono dim>
                  {truncate(wallet.address, 16, 8)}
                </Cell>
                <Cell right mono>
                  {wallet.balance} {wallet.symbol}
                </Cell>
                <Cell right mono>
                  {usd(wallet.usd)}
                </Cell>
                <Cell>
                  {wallet.active ? (
                    <Badge tone="ok">active</Badge>
                  ) : (
                    <Badge>deactivated</Badge>
                  )}
                </Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <Panel title="Token positions" subtitle="Held inside the wallets above.">
          <Table head={["Token", "Chain", "Amount", "Value"]}>
            {tokens.map((token) => (
              <Row key={`${token.chain}-${token.symbol}`}>
                <Cell mono>{token.symbol}</Cell>
                <Cell dim>{chainLabel(token.chain)}</Cell>
                <Cell right mono>
                  {token.amount}
                </Cell>
                <Cell right mono>
                  {usd(token.usd)}
                </Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Account abstraction"
            subtitle="ERC-4337 smart accounts and Safe multisigs, with the agent EOA as a signer."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                A smart account lets the desk sponsor gas and enforce on-chain
                co-signing. The agent holds one signer key; the threshold is set so
                that key alone cannot move funds.
              </p>
              <Code>{`// Register a Safe with the agent's HSM key as one of its signers.
await client.agents.createSmartAccount(agentId, {
  chain_id: 8453,                       // Base
  address: "0x…",                       // deployed Safe
  type: "safe",
});

// Submit through it. \`gasless\` routes via the ERC-4337 paymaster,
// so the treasury never has to hold ETH for fees on every chain.
await client.agents.submitTransaction(agentId, {
  chain: "base",
  to: vendor,
  value: "1840.00",
  mode: "smart_account",
  gasless: true,
});`}</Code>
            </div>
          </Panel>

          <Panel
            title="Spend policy"
            subtitle="Applied above the per-agent guardrails — the platform's ceiling on the whole org."
          >
            <div className="p-4">
              <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
                Where guardrails bound a single agent, a spend policy bounds every
                wallet in the connection. A platform can set it once per customer
                and no agent, however configured, can exceed it.
              </p>
              <Code>{`// Set by the platform when it provisions the customer.
await platform.platform.setUserSpendPolicy(connectionId, {
  max_value_per_tx_eth: "10000",
  daily_limit_eth: "50000",
  allowed_chains: ["ethereum", "base", "solana"],
  allowed_tokens: ["USDC", "WETH", "cbBTC", "SOL"],
  max_transactions_per_day: 200,
});

// What actually applies right now, after merging every layer:
const { data } = await client.treasuryWallets.getEffectiveSpendPolicy();
// → { source: "platform_app", daily_limit_eth: "50000", … }`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
