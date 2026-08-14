import { Badge, Cell, Code, Panel, PageHeader, Row, StatTile, Table } from "@/components/ui";
import { getSecrets, getVault } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { since } from "@/lib/format";

export const metadata = { title: "Vault" };

export default async function VaultPage() {
  const [vault, secrets] = await Promise.all([getVault(), getSecrets()]);

  const dueSoon = secrets.data.filter(
    (s) => s.rotatesInDays !== null && s.rotatesInDays <= 14,
  );
  const orphaned = secrets.data.filter((s) => s.readableBy.length === 0);

  return (
    <>
      <PageHeader
        title="Vault"
        lede="Credentials encrypted by keys that never leave the HSM. Agents receive a decrypted value only for the moment of use, and only if a path-scoped policy allows it."
        api={[
          "GET /v1/vaults",
          "GET /v1/vaults/{id}/secrets",
          "POST /v1/vaults/{id}/secrets/{key}/rotate",
          "GET /v1/vaults/{id}/policies",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Secrets" value={String(secrets.data.length)} hint={vault.data.name} />
        <StatTile
          label="Rotation due ≤14d"
          value={String(dueSoon.length)}
          tone={dueSoon.length ? "warn" : undefined}
          hint="swept weekly by an automation"
        />
        <StatTile
          label="CMEK"
          value={vault.data.cmek ? "enabled" : "off"}
          tone={vault.data.cmek ? "ok" : undefined}
          hint="customer-managed encryption key"
        />
        <StatTile
          label="MPC custody"
          value={vault.data.mpc ? "enabled" : "off"}
          hint="2-of-3 multi-HSM available"
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Secrets"
          subtitle="Values are never listed — only metadata, versions, and who holds a grant."
          source={secrets.source}
          error={secrets.error}
        >
          <Table
            head={["Path", "Ver", "Readable by", "Rotates", "Updated", "Purpose"]}
          >
            {secrets.data.map((secret) => (
              <Row key={secret.key}>
                <Cell mono>{secret.key}</Cell>
                <Cell right mono dim>
                  v{secret.version}
                </Cell>
                <Cell>
                  {secret.readableBy.length === 0 ? (
                    <Badge tone="danger">no grants</Badge>
                  ) : (
                    <span className="flex gap-1">
                      {secret.readableBy.map((agent) => (
                        <Badge key={agent} tone="accent">
                          {agent}
                        </Badge>
                      ))}
                    </span>
                  )}
                </Cell>
                <Cell right mono dim>
                  {secret.rotatesInDays === null ? (
                    "—"
                  ) : secret.rotatesInDays <= 14 ? (
                    <span style={{ color: "var(--warn)" }}>{secret.rotatesInDays}d</span>
                  ) : (
                    `${secret.rotatesInDays}d`
                  )}
                </Cell>
                <Cell dim>{since(secret.updatedAt, DEMO_NOW)}</Cell>
                <Cell dim>
                  <span className="block max-w-xs truncate">{secret.description}</span>
                </Cell>
              </Row>
            ))}
          </Table>
        </Panel>

        {orphaned.length > 0 ? (
          <Panel
            title="Reachable by nobody"
            subtitle="Secrets with no policy pointing at them. Usually that is a mistake — here, one of them is deliberate."
          >
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {orphaned.map((secret) => (
                <li key={secret.key} className="px-4 py-3">
                  <div className="font-mono text-sm">{secret.key}</div>
                  <div className="mt-1 text-xs" style={{ color: "var(--text-dim)" }}>
                    {secret.description}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        <Panel
          title="How an agent actually reads a secret"
          subtitle="Just-in-time, scoped, and audited — the value never enters the agent's environment or prompt."
        >
          <div className="p-4">
            <Code>{`// The agent authenticates with its own key and gets a short-lived JWT.
// For \`payer\` that token is valid for 3 seconds.
const agent = createClient({
  baseUrl: "https://api.1claw.xyz",
  apiKey: process.env.AGENT_KEY,   // ocv_…
  agentId: "agt_3d9f1c7a2b84",
});

// The read is checked against the path-scoped policy at request time.
const { data, error } = await agent.secrets.get(vaultId, "stripe/live_secret_key");

if (error) {
  // \`payer\` asking for kraken/* lands here: 403, and the attempt is audited.
  throw new Error(error.message);
}

// Use it immediately, then drop it. Never log it, never persist it,
// never hand it to the model.
await settleInvoice(data.value);`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}
