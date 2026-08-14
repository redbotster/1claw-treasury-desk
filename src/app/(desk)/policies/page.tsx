import { Badge, Code, Panel, PageHeader, StatTile } from "@/components/ui";
import { getPolicies } from "@/lib/data";

export const metadata = { title: "Policies" };

export default async function PoliciesPage() {
  const policies = await getPolicies();

  const cedar = policies.data.filter((p) => p.engine === "cedar");
  const opa = policies.data.filter((p) => p.engine === "opa");
  const enabled = policies.data.filter((p) => p.enabled);

  return (
    <>
      <PageHeader
        title="Policies"
        lede="Guardrails are numeric ceilings. Policies are the conditional logic above them — expressed in Cedar or Rego, evaluated server-side on every decision."
        api={[
          "GET /v1/agents/policies/cedar",
          "POST /v1/agents/policies/cedar",
          "POST /v1/agents/policies/cedar/test",
          "GET /v1/agents/policies/opa",
          "GET /v1/agents/policies/settings",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatTile label="Cedar policies" value={String(cedar.length)} />
        <StatTile label="OPA policies" value={String(opa.length)} />
        <StatTile
          label="Enabled"
          value={`${enabled.length} of ${policies.data.length}`}
          tone="ok"
        />
      </div>

      <div className="grid gap-6">
        {policies.data.map((policy) => (
          <Panel
            key={policy.id}
            title={policy.name}
            subtitle={`${policy.engine.toUpperCase()} · ${policy.id}`}
            source={policies.source}
            error={policies.error}
            actions={
              <div className="flex gap-1.5">
                <Badge tone={policy.effect === "forbid" ? "danger" : "ok"}>
                  {policy.effect}
                </Badge>
                {policy.enabled ? (
                  <Badge tone="accent">enabled</Badge>
                ) : (
                  <Badge>shadow mode</Badge>
                )}
              </div>
            }
          >
            <div className="p-4">
              <Code>{policy.source}</Code>
              {policy.attachedTo.length > 0 ? (
                <div className="mt-3 flex items-center gap-2">
                  <span
                    className="font-mono text-[10px] uppercase tracking-wider"
                    style={{ color: "var(--text-faint)" }}
                  >
                    Attached to
                  </span>
                  {policy.attachedTo.map((target) => (
                    <Badge key={target} tone="accent">
                      {target}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>
          </Panel>
        ))}

        <Panel
          title="Shadow mode"
          subtitle="Deploy a policy that logs what it would have done before it starts saying no."
        >
          <div className="p-4">
            <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
              A policy that blocks a legitimate payment is its own kind of
              incident. Running it in shadow first produces a divergence report:
              every decision where the new policy disagreed with the live one,
              without any of them taking effect.
            </p>
            <Code>{`// Test a policy against a concrete request before enabling it.
const { data } = await client.cedarPolicies.test({
  policy_text: policySource,
  principal: { type: "Agent", id: "rebalancer" },
  action: "intent.submit",
  context: { usd_value: 12500, approvals_collected: 0 },
});
// → { decision: "forbid", reasons: ["require-approval-over-10k"] }

// Then watch it disagree with production for a week.
const report = await client.opaPolicies.shadowReport?.();`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}
