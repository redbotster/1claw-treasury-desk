"use client";

import { useState, useTransition } from "react";

import { approvePending, cancelApproval, executeApproval, rejectPending } from "@/app/actions";
import { Badge } from "@/components/ui";

/**
 * Approve / reject / execute controls for one pending approval.
 *
 * `approvePending` re-reads the approval server-side and hashes its payload
 * before signing, so what gets approved is exactly what was displayed.
 */
export function ApprovalActions({
  approvalId,
  status,
  ready,
}: {
  approvalId: string;
  status: string;
  /** Enough signatures collected to execute. */
  ready: boolean;
}) {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<
    { tone: "ok" | "danger" | "violet"; text: string } | null
  >(null);
  const [pending, startTransition] = useTransition();

  function run(action: "approve" | "reject" | "execute" | "cancel") {
    startTransition(async () => {
      const result =
        action === "approve"
          ? await approvePending(approvalId, reason || "approved from the desk")
          : action === "reject"
            ? await rejectPending(approvalId, reason || "rejected from the desk")
            : action === "execute"
              ? await executeApproval(approvalId)
              : await cancelApproval(approvalId);

      if (!result.ok) {
        setMessage({ tone: "danger", text: result.error });
        return;
      }

      const suffix = result.simulated ? " (demo — nothing was sent)" : "";
      setMessage({
        tone: result.simulated ? "violet" : "ok",
        text:
          "collected" in result.data
            ? `signature recorded — ${result.data.collected}/${result.data.required}${suffix}`
            : `status: ${result.data.status}${suffix}`,
      });
    });
  }

  if (status !== "pending") {
    return (
      <div className="flex items-center gap-2">
        <Badge tone={status === "executed" ? "ok" : "neutral"}>{status}</Badge>
        {status === "approved" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => run("execute")}
            className="rounded px-2.5 py-1 text-xs font-medium disabled:opacity-50"
            style={{ background: "var(--ok)", color: "var(--bg)" }}
          >
            Execute
          </button>
        ) : null}
        {message ? (
          <span className="font-mono text-xs" style={{ color: `var(--${message.tone})` }}>
            {message.text}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="reason (recorded in the audit log)"
        className="min-w-0 flex-1 rounded border px-2 py-1 text-xs"
        style={{
          borderColor: "var(--border-bright)",
          background: "var(--surface-2)",
          color: "var(--text)",
        }}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => run("approve")}
        className="rounded px-2.5 py-1 text-xs font-medium disabled:opacity-50"
        style={{ background: "var(--ok)", color: "var(--bg)" }}
      >
        Sign
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => run("reject")}
        className="rounded border px-2.5 py-1 text-xs font-medium disabled:opacity-50"
        style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
      >
        Reject
      </button>
      {ready ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => run("execute")}
          className="rounded px-2.5 py-1 text-xs font-medium disabled:opacity-50"
          style={{ background: "var(--accent)", color: "var(--bg)" }}
        >
          Execute
        </button>
      ) : null}
      {message ? (
        <span className="font-mono text-xs" style={{ color: `var(--${message.tone})` }}>
          {message.text}
        </span>
      ) : null}
    </div>
  );
}
