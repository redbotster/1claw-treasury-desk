"use client";

import { useState, useTransition } from "react";

import { triggerAutomation } from "@/app/actions";

/** Fire an automation by hand, outside its schedule. */
export function AutomationTrigger({ automationId }: { automationId: string }) {
  const [result, setResult] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await triggerAutomation(automationId);
            setResult(
              res.ok
                ? `${res.data.status}${res.simulated ? " (demo)" : ` · ${res.data.runId}`}`
                : res.error,
            );
          })
        }
        className="rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide disabled:opacity-50"
        style={{ borderColor: "var(--border-bright)", color: "var(--text-dim)" }}
      >
        {pending ? "…" : "run"}
      </button>
      {result ? (
        <span className="font-mono text-[10px]" style={{ color: "var(--text-faint)" }}>
          {result}
        </span>
      ) : null}
    </div>
  );
}
