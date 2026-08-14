"use client";

import { useState, useTransition } from "react";

import { setRuntimeState } from "@/app/actions";

/** Start / stop one cloud runtime. */
export function RuntimeControls({
  runtimeId,
  status,
}: {
  runtimeId: string;
  status: string;
}) {
  const [result, setResult] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const desired = status === "running" ? "stop" : "start";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await setRuntimeState(runtimeId, desired);
            setResult(
              res.ok ? `${res.data.status}${res.simulated ? " (demo)" : ""}` : res.error,
            );
          })
        }
        className="rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide disabled:opacity-50"
        style={{ borderColor: "var(--border-bright)", color: "var(--text-dim)" }}
      >
        {pending ? "…" : desired}
      </button>
      {result ? (
        <span className="font-mono text-[10px]" style={{ color: "var(--text-faint)" }}>
          {result}
        </span>
      ) : null}
    </div>
  );
}
