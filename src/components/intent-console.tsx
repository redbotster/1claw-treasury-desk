"use client";

import { useState, useTransition } from "react";

import { simulateIntent, submitIntent } from "@/app/actions";
import { Badge, Code } from "@/components/ui";
import type { AgentView } from "@/lib/types";

type SimResult = Awaited<ReturnType<typeof simulateIntent>>;
type SubmitResult = Awaited<ReturnType<typeof submitIntent>>;

/**
 * The Intents console.
 *
 * Deliberately lets you build a request that will be rejected. The guardrail
 * preview below the form is computed from the selected agent's actual limits,
 * so you can watch a request go red before you send it — and then send it
 * anyway and see the server say the same thing.
 */
export function IntentConsole({ agents }: { agents: AgentView[] }) {
  const signers = agents.filter((a) => a.intentsEnabled);
  const [agentId, setAgentId] = useState(signers[0]?.id ?? "");
  const [chain, setChain] = useState<string>(
    signers[0]?.guardrails.allowedChains[0] ?? "base",
  );
  const [to, setTo] = useState(signers[0]?.guardrails.allowlist[0] ?? "");
  const [value, setValue] = useState("1840.00");
  const [memo, setMemo] = useState("Invoice MER-2214");

  const [sim, setSim] = useState<SimResult | null>(null);
  const [submitted, setSubmitted] = useState<SubmitResult | null>(null);
  const [pending, startTransition] = useTransition();

  const agent = signers.find((a) => a.id === agentId);

  // Mirror of the server-side checks, purely so the UI can explain itself.
  // The server is still the authority — this never gates the request.
  const violations: string[] = [];
  if (agent) {
    const amount = Number(value);
    if (Number.isFinite(amount) && amount > Number(agent.guardrails.maxValue)) {
      violations.push(
        `value ${value} exceeds tx_max_value (${agent.guardrails.maxValue})`,
      );
    }
    if (
      agent.guardrails.allowlist.length > 0 &&
      to &&
      !agent.guardrails.allowlist.some((a) => a.toLowerCase() === to.toLowerCase())
    ) {
      violations.push("destination is not in tx_to_allowlist");
    }
    if (
      agent.guardrails.allowedChains.length > 0 &&
      !agent.guardrails.allowedChains.some((c) => c === chain)
    ) {
      violations.push(`chain "${chain}" is not in tx_allowed_chains`);
    }
    if (agent.spentTodayUsd + Number(value || 0) > Number(agent.guardrails.dailyLimit)) {
      violations.push(
        `would exceed tx_daily_limit (${agent.guardrails.dailyLimit}); ${agent.spentTodayUsd} already spent today`,
      );
    }
  }

  function run(kind: "simulate" | "submit") {
    setSim(null);
    setSubmitted(null);
    startTransition(async () => {
      if (kind === "simulate") {
        setSim(await simulateIntent({ agentId, chain, to, value }));
      } else {
        setSubmitted(await submitIntent({ agentId, chain, to, value, memo }));
      }
    });
  }

  if (signers.length === 0) {
    return (
      <div className="p-4 text-sm" style={{ color: "var(--text-dim)" }}>
        No agent in this org has the Intents API enabled.
      </div>
    );
  }

  return (
    <div className="grid gap-4 p-4 lg:grid-cols-2">
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          run("simulate");
        }}
      >
        <Labelled label="Agent">
          <select
            value={agentId}
            onChange={(e) => {
              const next = signers.find((a) => a.id === e.target.value);
              setAgentId(e.target.value);
              if (next) {
                setChain(next.guardrails.allowedChains[0] ?? "base");
                setTo(next.guardrails.allowlist[0] ?? "");
              }
            }}
            className="w-full rounded border px-2 py-1.5 font-mono text-xs"
            style={{
              borderColor: "var(--border-bright)",
              background: "var(--surface-2)",
              color: "var(--text)",
            }}
          >
            {signers.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} — cap {a.guardrails.maxValue}
              </option>
            ))}
          </select>
        </Labelled>

        <Labelled label="Chain">
          <input
            value={chain}
            onChange={(e) => setChain(e.target.value)}
            className="w-full rounded border px-2 py-1.5 font-mono text-xs"
            style={{
              borderColor: "var(--border-bright)",
              background: "var(--surface-2)",
              color: "var(--text)",
            }}
          />
        </Labelled>

        <Labelled label="Destination">
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="0x…"
            className="w-full rounded border px-2 py-1.5 font-mono text-xs"
            style={{
              borderColor: "var(--border-bright)",
              background: "var(--surface-2)",
              color: "var(--text)",
            }}
          />
        </Labelled>

        <div className="grid grid-cols-2 gap-3">
          <Labelled label="Value">
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full rounded border px-2 py-1.5 font-mono text-xs"
              style={{
                borderColor: "var(--border-bright)",
                background: "var(--surface-2)",
                color: "var(--text)",
              }}
            />
          </Labelled>
          <Labelled label="Memo">
            <input
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              className="w-full rounded border px-2 py-1.5 font-mono text-xs"
              style={{
                borderColor: "var(--border-bright)",
                background: "var(--surface-2)",
                color: "var(--text)",
              }}
            />
          </Labelled>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="submit"
            disabled={pending}
            className="rounded px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            style={{ background: "var(--accent)", color: "var(--bg)" }}
          >
            {pending ? "working…" : "Simulate"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run("submit")}
            className="rounded border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            style={{ borderColor: "var(--border-bright)", color: "var(--text)" }}
          >
            Submit for real
          </button>
        </div>

        <div className="pt-1">
          {violations.length === 0 ? (
            <Badge tone="ok">passes the client-side guardrail preview</Badge>
          ) : (
            <div className="flex flex-col gap-1">
              {violations.map((v) => (
                <span key={v} className="font-mono text-xs" style={{ color: "var(--danger)" }}>
                  ✕ {v}
                </span>
              ))}
              <span className="mt-1 text-xs" style={{ color: "var(--text-dim)" }}>
                Send it anyway — the server enforces the same rules, and its
                answer is the one that counts.
              </span>
            </div>
          )}
        </div>
      </form>

      <div className="min-w-0">
        <div
          className="mb-2 font-mono text-[10px] uppercase tracking-wider"
          style={{ color: "var(--text-faint)" }}
        >
          Result
        </div>

        {!sim && !submitted ? (
          <Code>{`// Simulate runs the transaction against a fork and returns the
// balance changes it would cause. Nothing is broadcast.
await client.agents.simulateTransaction(agentId, { chain, to, value });

// Submit signs inside the HSM and broadcasts. Guardrails are
// evaluated before the key is ever touched.
await client.agents.submitTransaction(agentId, {
  chain, to, value, memo,
  simulate_first: true,
});`}</Code>
        ) : null}

        {sim ? (
          sim.ok ? (
            <div className="grid gap-2">
              <div className="flex items-center gap-2">
                {sim.data.success ? (
                  <Badge tone="ok">simulation succeeded</Badge>
                ) : (
                  <Badge tone="danger">simulation failed</Badge>
                )}
                {sim.simulated ? <Badge tone="violet">demo — not sent</Badge> : null}
                {sim.data.gasUsed ? (
                  <span className="font-mono text-xs" style={{ color: "var(--text-dim)" }}>
                    gas {sim.data.gasUsed}
                  </span>
                ) : null}
              </div>
              {sim.data.error ? (
                <div className="font-mono text-xs" style={{ color: "var(--danger)" }}>
                  {sim.data.error}
                </div>
              ) : null}
              <Code>
                {sim.data.balanceChanges
                  .map((c) => `${c.address}  ${c.delta.padStart(12)} ${c.symbol}`)
                  .join("\n") || "no balance changes"}
              </Code>
            </div>
          ) : (
            <div className="font-mono text-xs" style={{ color: "var(--danger)" }}>
              {sim.error}
            </div>
          )
        ) : null}

        {submitted ? (
          submitted.ok ? (
            <div className="grid gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="ok">accepted</Badge>
                {submitted.simulated ? (
                  <Badge tone="violet">demo — not broadcast</Badge>
                ) : null}
              </div>
              <Code>{`id:     ${submitted.data.id}
status: ${submitted.data.status}
hash:   ${submitted.data.hash ?? "—"}`}</Code>
            </div>
          ) : (
            <div className="grid gap-2">
              <Badge tone="danger">rejected by the server</Badge>
              <Code>{submitted.error}</Code>
              <p className="text-xs" style={{ color: "var(--text-dim)" }}>
                This is the guardrail refusing. The HSM key was never reached.
              </p>
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span
        className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
        style={{ color: "var(--text-faint)" }}
      >
        {label}
      </span>
      {children}
    </label>
  );
}
