import { IntentConsole } from "@/components/intent-console";
import { TxStatus } from "@/components/status";
import { Cell, Code, Panel, PageHeader, Row, Table } from "@/components/ui";
import { getAgents, getTransactions } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { chainLabel, since, truncate } from "@/lib/format";

export const metadata = { title: "Intents" };

const CHAIN_NOTES: Array<[string, string]> = [
  ["Ethereum / Base", "Legacy, EIP-1559, 2930, 4844, and 7702 transaction types"],
  ["Bitcoin", "UTXO selection and fee-rate override in sat/vByte"],
  ["Solana", "Native and SPL transfers, with memo and ATA allowlisting"],
  ["XRP Ledger", "30+ transaction types via raw XRPL JSON, plus destination tags"],
  ["Cardano", "TTL-bounded transactions"],
  ["Tron", "Native and TRC-20, with an energy fee limit"],
];

export default async function IntentsPage() {
  const [agents, transactions] = await Promise.all([getAgents(), getTransactions()]);

  return (
    <>
      <PageHeader
        title="Intents"
        lede="The agent describes what it wants to happen. The HSM decides whether to sign it. The private key is never in the agent's process, its environment, or its context window."
        api={[
          "POST /v1/agents/{id}/transactions",
          "POST /v1/agents/{id}/transactions/simulate",
          "POST /v1/agents/{id}/sign",
          "GET /v1/agents/{id}/transactions",
          "GET /v1/chains",
        ]}
      />

      <div className="grid gap-6">
        <Panel
          title="Console"
          subtitle="Build a request and watch the guardrails evaluate it."
          source={agents.source}
          error={agents.error}
        >
          <IntentConsole agents={agents.data} />
        </Panel>

        <Panel
          title="History"
          subtitle="Including the ones that were refused — a rejection is a first-class, audited outcome."
          source={transactions.source}
          error={transactions.error}
        >
          <Table head={["Agent", "Chain", "To", "Value", "Status", "Memo", "When"]}>
            {transactions.data.map((tx) => (
              <Row key={tx.id}>
                <Cell mono>{tx.agentName}</Cell>
                <Cell dim>{chainLabel(tx.chain)}</Cell>
                <Cell mono dim>
                  {truncate(tx.to, 10, 6)}
                </Cell>
                <Cell right mono>
                  {tx.value} {tx.symbol}
                </Cell>
                <Cell>
                  <TxStatus status={tx.status} />
                </Cell>
                <Cell dim>
                  <span className="block max-w-xs truncate">
                    {tx.blockedReason ? (
                      <span style={{ color: "var(--danger)" }}>{tx.blockedReason}</span>
                    ) : (
                      tx.memo || "—"
                    )}
                  </span>
                </Cell>
                <Cell dim>{since(tx.createdAt, DEMO_NOW)}</Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Chain coverage"
            subtitle="One API shape, six chains, and the per-chain fields each one needs."
          >
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {CHAIN_NOTES.map(([chain, note]) => (
                <li key={chain} className="px-4 py-2.5">
                  <div className="text-sm font-medium">{chain}</div>
                  <div className="mt-0.5 text-xs" style={{ color: "var(--text-dim)" }}>
                    {note}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel
            title="Signing without broadcasting"
            subtitle="For EIP-712, ERC-1271, and anything that needs a signature rather than a transaction."
          >
            <div className="p-4">
              <Code>{`// Typed-data signing, bounded by an EIP-712 domain allowlist so an
// agent cannot be tricked into signing for an unexpected contract.
await client.agents.sign(agentId, {
  intent_type: "typed_data",
  chain: "base",
  typed_data: {
    domain: { name: "Meridian Payments", chainId: 8453, verifyingContract },
    types: { Settlement: [
      { name: "invoice", type: "string" },
      { name: "amount",  type: "uint256" },
    ]},
    primaryType: "Settlement",
    message: { invoice: "MER-2214", amount: "1840000000" },
  },
});

// A plain message signature.
await client.agents.sign(agentId, {
  intent_type: "personal_sign",
  chain: "base",
  message: "Confirming settlement of MER-2214",
});`}</Code>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
