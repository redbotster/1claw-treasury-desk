import type { ReactNode } from "react";

import type { Source } from "@/lib/oneclaw";

/* --------------------------------------------------------------------------
   Primitives. Deliberately small — this app is mostly tables and status, and a
   handful of well-behaved pieces beats a component library.
   -------------------------------------------------------------------------- */

export function Panel({
  title,
  subtitle,
  actions,
  children,
  source,
  error,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  source?: Source;
  error?: string;
}) {
  return (
    <section
      className="rounded-lg border"
      style={{ borderColor: "var(--border)", background: "var(--surface)" }}
    >
      <header
        className="flex flex-wrap items-center gap-3 border-b px-4 py-3"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-dim)" }}>
              {subtitle}
            </p>
          ) : null}
        </div>
        {source ? <SourceBadge source={source} /> : null}
        {actions}
      </header>
      {error ? (
        <div
          className="border-b px-4 py-2 font-mono text-xs"
          style={{ borderColor: "var(--border)", color: "var(--warn)" }}
        >
          live call failed → showing fixtures · {error}
        </div>
      ) : null}
      <div>{children}</div>
    </section>
  );
}

export function SourceBadge({ source }: { source: Source }) {
  const map = {
    live: { label: "live", color: "var(--ok)" },
    demo: { label: "demo data", color: "var(--violet)" },
    fallback: { label: "fixture fallback", color: "var(--warn)" },
  } as const;
  const { label, color } = map[source];

  return (
    <span
      className="rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider"
      style={{
        color,
        borderColor: color,
        background: `color-mix(in srgb, ${color} 12%, transparent)`,
      }}
    >
      {label}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "ok" | "warn" | "danger" | "accent" | "violet";
}) {
  const colors = {
    neutral: "var(--text-faint)",
    ok: "var(--ok)",
    warn: "var(--warn)",
    danger: "var(--danger)",
    accent: "var(--accent)",
    violet: "var(--violet)",
  } as const;
  const color = colors[tone];

  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide"
      style={{
        color,
        background: `color-mix(in srgb, ${color} 14%, transparent)`,
      }}
    >
      {children}
    </span>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "ok" | "warn" | "danger" | "accent" | "violet";
}) {
  const color = tone ? `var(--${tone})` : "var(--text)";

  return (
    <div
      className="rounded-lg border px-4 py-3"
      style={{ borderColor: "var(--border)", background: "var(--surface)" }}
    >
      <div
        className="font-mono text-[10px] uppercase tracking-wider"
        style={{ color: "var(--text-faint)" }}
      >
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold tabular-nums" style={{ color }}>
        {value}
      </div>
      {hint ? (
        <div className="mt-0.5 text-xs" style={{ color: "var(--text-dim)" }}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export function Table({
  head,
  children,
}: {
  head: string[];
  children: ReactNode;
}) {
  return (
    <div className="scroll-x">
      <table className="w-full min-w-max text-left text-sm">
        <thead>
          <tr style={{ color: "var(--text-faint)" }}>
            {head.map((h) => (
              <th
                key={h}
                className="whitespace-nowrap border-b px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-wider"
                style={{ borderColor: "var(--border)" }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return (
    <tr className="border-b last:border-0" style={{ borderColor: "var(--border)" }}>
      {children}
    </tr>
  );
}

export function Cell({
  children,
  mono,
  dim,
  right,
}: {
  children: ReactNode;
  mono?: boolean;
  dim?: boolean;
  right?: boolean;
}) {
  return (
    <td
      className={[
        "whitespace-nowrap px-4 py-2.5 align-middle",
        mono ? "font-mono text-xs" : "",
        right ? "text-right tabular-nums" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={dim ? { color: "var(--text-dim)" } : undefined}
    >
      {children}
    </td>
  );
}

export function Code({ children }: { children: string }) {
  return (
    <pre
      className="scroll-x rounded-md border p-3 font-mono text-xs leading-relaxed"
      style={{
        borderColor: "var(--border)",
        background: "var(--surface-2)",
        color: "var(--text-dim)",
      }}
    >
      <code>{children}</code>
    </pre>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="px-4 py-8 text-center text-sm" style={{ color: "var(--text-faint)" }}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  lede,
  api,
}: {
  title: string;
  lede: string;
  /** The 1Claw endpoints this page exercises — the point of the whole repo. */
  api: string[];
}) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 max-w-3xl text-sm" style={{ color: "var(--text-dim)" }}>
        {lede}
      </p>
      {api.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {api.map((a) => (
            <span
              key={a}
              className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
              style={{ borderColor: "var(--border)", color: "var(--text-faint)" }}
            >
              {a}
            </span>
          ))}
        </div>
      ) : null}
    </header>
  );
}
