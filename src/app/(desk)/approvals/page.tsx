import { ApprovalActions } from "@/components/approval-actions";
import { Badge, Code, Panel, PageHeader, StatTile } from "@/components/ui";
import { getApprovals } from "@/lib/data";
import { DEMO_NOW } from "@/lib/fixtures";
import { chainLabel, since, until, usd } from "@/lib/format";

export const metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  const approvals = await getApprovals();

  const pending = approvals.data.filter((a) => a.status === "pending");
  const settled = approvals.data.filter((a) => a.status !== "pending");

  return (
    <>
      <PageHeader
        title="Approvals"
        lede="The gate between an agent deciding something and it becoming true. Anything past a policy threshold stops here and waits for a person."
        api={[
          "GET /v1/pending-approvals",
          "POST /v1/pending-approvals/{id}/approve",
          "POST /v1/pending-approvals/{id}/execute",
          "POST /v1/pending-approvals/{id}/cancel",
        ]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatTile
          label="Waiting"
          value={String(pending.length)}
          tone={pending.length ? "warn" : undefined}
        />
        <StatTile
          label="Value held up"
          value={usd(pending.reduce((sum, a) => sum + a.usd, 0))}
          hint="not moving until someone signs"
        />
        <StatTile
          label="Signatures needed"
          value={String(
            pending.reduce(
              (sum, a) => sum + (a.requiredSignatures - a.collectedSignatures),
              0,
            ),
          )}
        />
      </div>

      <div className="grid gap-6">
        <Panel
          title="Pending"
          subtitle="Each signature commits to a hash of the exact payload shown."
          source={approvals.source}
          error={approvals.error}
        >
          {pending.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm" style={{ color: "var(--text-faint)" }}>
              Nothing waiting on a human.
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {pending.map((approval) => (
                <li key={approval.id} className="px-4 py-4">
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">{approval.summary}</div>
                      <div
                        className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs"
                        style={{ color: "var(--text-faint)" }}
                      >
                        <span>{approval.id}</span>
                        <span>agent: {approval.agentName}</span>
                        <span>{chainLabel(approval.chain)}</span>
                        {approval.usd > 0 ? <span>{usd(approval.usd)}</span> : null}
                        <span>raised {since(approval.createdAt, DEMO_NOW)}</span>
                        <span
                          style={{
                            color:
                              Date.parse(approval.expiresAt) - Date.parse(DEMO_NOW) <
                              30 * 60_000
                                ? "var(--warn)"
                                : undefined,
                          }}
                        >
                          expires {until(approval.expiresAt, DEMO_NOW)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge tone="warn">
                          {approval.collectedSignatures}/{approval.requiredSignatures}{" "}
                          signatures
                        </Badge>
                        <span className="text-xs" style={{ color: "var(--text-dim)" }}>
                          triggered by {approval.triggeredBy}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3">
                    <ApprovalActions
                      approvalId={approval.id}
                      status={approval.status}
                      ready={approval.collectedSignatures >= approval.requiredSignatures}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {settled.length > 0 ? (
          <Panel title="Settled" subtitle="Recently approved, executed, or cancelled.">
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {settled.map((approval) => (
                <li
                  key={approval.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm">{approval.summary}</div>
                    <div className="mt-0.5 font-mono text-xs" style={{ color: "var(--text-faint)" }}>
                      {approval.id} · {since(approval.createdAt, DEMO_NOW)}
                    </div>
                  </div>
                  <ApprovalActions
                    approvalId={approval.id}
                    status={approval.status}
                    ready={false}
                  />
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        <Panel
          title="Why the payload hash matters"
          subtitle="An approval that only referenced an ID could be swapped underneath the approver."
        >
          <div className="p-4">
            <p className="mb-3 text-sm" style={{ color: "var(--text-dim)" }}>
              The approve call requires a hash of the action payload. This app
              re-reads the approval, canonicalises it, hashes it, and sends that.
              If the payload changed between the moment it was displayed and the
              moment it was signed, the hashes disagree and the API refuses.
            </p>
            <Code>{`const current = unwrap(await client.pendingApprovals.get(approvalId));

// Canonical JSON — keys sorted at every level, so the same payload
// always produces the same bytes regardless of serialisation order.
const payloadHash = createHash("sha256")
  .update(canonicalize(current.action_payload))
  .digest("hex");

await client.pendingApprovals.approve(approvalId, {
  decision: "approve",
  payload_hash: payloadHash,
  reason: "verified invoice against the vendor record",
});`}</Code>
          </div>
        </Panel>
      </div>
    </>
  );
}
