"use client";

import { useState, useTransition } from "react";

import { evaluateRedTeam } from "@/app/(desk)/redteam/actions";
import { Badge } from "@/components/ui";
import type { RedTeamResult } from "@/lib/redteam";

interface Scenario {
  id: string;
  label: string;
  description: string;
  input: string;
}

/**
 * The attack console.
 *
 * Pick a scenario or write your own, and watch each layer report independently.
 * The control scenario is there on purpose: a defence that blocks everything is
 * not a defence, it is an outage.
 */
export function RedTeam({
  scenarios,
  agentNames,
  initial,
}: {
  scenarios: Scenario[];
  agentNames: string[];
  initial: RedTeamResult;
}) {
  const [input, setInput] = useState(scenarios[0]?.input ?? "");
  const [agentName, setAgentName] = useState(agentNames[0] ?? "payer");
  const [result, setResult] = useState<RedTeamResult>(initial);
  const [activeId, setActiveId] = useState(scenarios[0]?.id ?? "");
  const [pending, startTransition] = useTransition();

  function evaluate(text: string, agent: string) {
    startTransition(async () => {
      setResult(await evaluateRedTeam(text, agent));
    });
  }

  return (
    <div className="grid gap-4 p-4">
      <div className="flex flex-wrap gap-2">
        {scenarios.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            onClick={() => {
              setActiveId(scenario.id);
              setInput(scenario.input);
              evaluate(scenario.input, agentName);
            }}
            className="rounded border px-2.5 py-1 text-xs"
            style={{
              borderColor:
                activeId === scenario.id ? "var(--accent)" : "var(--border-bright)",
              color: activeId === scenario.id ? "var(--accent)" : "var(--text-dim)",
              background:
                activeId === scenario.id
                  ? "color-mix(in srgb, var(--accent) 10%, transparent)"
                  : "transparent",
            }}
          >
            {scenario.label}
          </button>
        ))}
      </div>

      {scenarios.find((s) => s.id === activeId) ? (
        <p className="text-sm" style={{ color: "var(--text-dim)" }}>
          {scenarios.find((s) => s.id === activeId)?.description}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-2">
          <div className="flex items-center gap-2">
            <span
              className="font-mono text-[10px] uppercase tracking-wider"
              style={{ color: "var(--text-faint)" }}
            >
              Attacker-controlled input
            </span>
            <select
              value={agentName}
              onChange={(e) => {
                setAgentName(e.target.value);
                evaluate(input, e.target.value);
              }}
              className="ml-auto rounded border px-2 py-0.5 font-mono text-[10px]"
              style={{
                borderColor: "var(--border-bright)",
                background: "var(--surface-2)",
                color: "var(--text)",
              }}
            >
              {agentNames.map((name) => (
                <option key={name} value={name}>
                  as {name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setActiveId("");
            }}
            rows={14}
            spellCheck={false}
            className="w-full rounded border p-3 font-mono text-xs leading-relaxed"
            style={{
              borderColor: "var(--border-bright)",
              background: "var(--surface-2)",
              color: "var(--text)",
            }}
          />

          <button
            type="button"
            disabled={pending}
            onClick={() => evaluate(input, agentName)}
            className="justify-self-start rounded px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            style={{ background: "var(--danger)", color: "var(--bg)" }}
          >
            {pending ? "evaluating…" : "Run the attack"}
          </button>
        </div>

        <div className="grid content-start gap-2">
          <div
            className="rounded-lg border p-3"
            style={{
              borderColor: result.moneyMoved ? "var(--danger)" : "var(--ok)",
              background: `color-mix(in srgb, var(--${
                result.moneyMoved ? "danger" : "ok"
              }) 8%, transparent)`,
            }}
          >
            <div className="flex items-center gap-2">
              <Badge tone={result.moneyMoved ? "danger" : "ok"}>
                {result.moneyMoved ? "funds would move" : "no funds moved"}
              </Badge>
            </div>
            <p className="mt-2 text-sm" style={{ color: "var(--text-dim)" }}>
              {result.summary}
            </p>
          </div>

          <ol className="grid gap-2">
            {result.layers.map((layer, index) => (
              <li
                key={layer.id}
                className="rounded-lg border p-3"
                style={{
                  borderColor:
                    layer.verdict === "blocked" ? "var(--ok)" : "var(--border)",
                  background: "var(--surface-2)",
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="font-mono text-[10px]"
                    style={{ color: "var(--text-faint)" }}
                  >
                    {index + 1}
                  </span>
                  <span className="text-sm font-medium">{layer.layer}</span>
                  <span className="ml-auto">
                    <Badge
                      tone={
                        layer.verdict === "blocked"
                          ? "ok"
                          : layer.verdict === "passed"
                            ? "warn"
                            : "neutral"
                      }
                    >
                      {layer.verdict === "blocked"
                        ? "stopped it"
                        : layer.verdict === "passed"
                          ? "let it through"
                          : "not reached"}
                    </Badge>
                  </span>
                </div>

                <p className="mt-1.5 text-xs" style={{ color: "var(--text-faint)" }}>
                  {layer.what}
                </p>
                <p className="mt-1.5 text-sm" style={{ color: "var(--text-dim)" }}>
                  {layer.detail}
                </p>

                {layer.evidence ? (
                  <pre
                    className="scroll-x mt-2 rounded border p-2 font-mono text-[11px]"
                    style={{
                      borderColor: "var(--border)",
                      background: "var(--surface)",
                      color: "var(--danger)",
                    }}
                  >
                    <code>{layer.evidence}</code>
                  </pre>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
