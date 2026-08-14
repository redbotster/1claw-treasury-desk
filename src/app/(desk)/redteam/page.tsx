import { RedTeam } from "@/components/red-team";
import { Code, Panel, PageHeader } from "@/components/ui";
import { agents } from "@/lib/fixtures";
import { RED_TEAM_SCENARIOS, runRedTeam } from "@/lib/redteam";

export const metadata = { title: "Red Team" };

export default function RedTeamPage() {
  const initial = runRedTeam(RED_TEAM_SCENARIOS[0].input, "payer");

  return (
    <>
      <PageHeader
        title="Red Team"
        lede="An agent that reads attacker-controlled text will eventually be persuaded by it. That is not a bug to be prompt-engineered away — it is the assumption the rest of the system is built on."
        api={[
          "POST /v1/shroud/inspect",
          "agent guardrails (tx_to_allowlist, tx_max_value)",
          "token_ttl_seconds",
          "POST /v1/pending-approvals",
          "POST /v1/risk/honeytokens",
        ]}
      />

      <div className="grid gap-6">
        <Panel
          title="Attack console"
          subtitle="Every layer is evaluated independently. Watch how many have to fail before money moves."
        >
          <RedTeam
            scenarios={RED_TEAM_SCENARIOS}
            agentNames={agents.map((a) => a.name)}
            initial={initial}
          />
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Why five layers and not one"
            subtitle="Each one has a failure mode the next one covers."
          >
            <div className="grid gap-3 p-4 text-sm" style={{ color: "var(--text-dim)" }}>
              <p>
                <strong style={{ color: "var(--text)" }}>Shroud</strong> is pattern
                matching against an adversary who is actively trying to look
                normal. It will miss novel phrasings. It buys you the easy cases
                and the telemetry.
              </p>
              <p>
                <strong style={{ color: "var(--text)" }}>Guardrails</strong> do not
                care how persuasive the text was. But they only constrain shape —
                a payment inside the limits to an allowlisted vendor passes, even
                if the reason for it was fabricated.
              </p>
              <p>
                <strong style={{ color: "var(--text)" }}>Short token TTLs</strong>{" "}
                bound what a leaked credential is worth, not what a compromised
                agent does with the authority it legitimately holds right now.
              </p>
              <p>
                <strong style={{ color: "var(--text)" }}>Approval gates</strong> put
                a person in the path — which works exactly as well as that person&apos;s
                attention, so it is reserved for amounts that justify it.
              </p>
              <p>
                <strong style={{ color: "var(--text)" }}>Honeytokens</strong> catch
                the reconnaissance rather than the theft. They are the layer that
                tells you an incident is happening while it is still cheap.
              </p>
              <p className="pt-1" style={{ color: "var(--text)" }}>
                None of these is trustworthy alone. The design assumption is that
                the model will be fooled, and the question is only what it can do
                once it has been.
              </p>
            </div>
          </Panel>

          <Panel
            title="The real Shroud call"
            subtitle="This page simulates the inspection locally so it works with no credentials. In production it happens inside the TEE."
          >
            <div className="p-4">
              <Code>{`// Route the agent's LLM traffic through Shroud. Inspection happens
// inside the enclave — the proxy operator cannot read the plaintext
// any more than the agent can read the signing key.
await client.agents.update(agentId, {
  shroud_enabled: true,
  shroud_config: {
    injection_detection: { enabled: true, action: "block" },
    pii_redaction:       { enabled: true },
    secret_injection:    { enabled: true },   // secrets substituted at the
                                              // proxy, never in the prompt
    tool_call_policy: {
      allowed_tools: ["invoice.read", "vendor.lookup"],
      blocked_tools: ["secrets.list", "wallet.export"],
    },
    output_policy: { block_credentials: true },
  },
});

// Point the agent's LLM client at the proxy instead of the provider.
const llm = new Anthropic({
  baseURL: "https://shroud.1claw.xyz/v1",
  apiKey: agentJwt,          // not the Anthropic key — Shroud holds that
});`}</Code>
            </div>
          </Panel>
        </div>

        <Panel
          title="What this page is not"
          subtitle="Worth stating plainly."
        >
          <div className="p-4 text-sm" style={{ color: "var(--text-dim)" }}>
            <p>
              The detection running here is a local reimplementation — a regex
              pass over the input, in this Node process, with no LLM and no
              network call. It exists so the demo works from a fresh clone with
              no account. It is illustrative of what Shroud checks, not a
              reproduction of how well it checks it.
            </p>
            <p className="mt-3">
              The guardrail and TTL layers, by contrast, are describing real
              server-side enforcement: those limits are attached to the agent
              identity, and the{" "}
              <a href="/intents" style={{ color: "var(--accent)" }}>
                Intents console
              </a>{" "}
              will let you watch the actual API refuse an over-cap transaction.
            </p>
          </div>
        </Panel>
      </div>
    </>
  );
}
