import Link from "next/link";

import { Nav } from "@/components/nav";
import { isDemoMode } from "@/lib/env";
import { getSession } from "@/lib/session";

export default async function DeskLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  const demo = isDemoMode();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside
        className="shrink-0 border-b lg:h-screen lg:w-56 lg:overflow-y-auto lg:border-b-0 lg:border-r"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <div
          className="flex items-center gap-2 border-b px-4 py-3.5"
          style={{ borderColor: "var(--border)" }}
        >
          <Link href="/" className="flex items-center gap-2">
            <span
              className="grid h-6 w-6 place-items-center rounded font-mono text-xs font-bold"
              style={{ background: "var(--accent)", color: "var(--bg)" }}
            >
              1C
            </span>
            <span className="text-sm font-semibold tracking-tight">
              Treasury Desk
            </span>
          </Link>
        </div>
        <Nav />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="flex flex-wrap items-center gap-3 border-b px-6 py-3"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          <div className="min-w-0 flex-1">
            <span className="text-sm" style={{ color: "var(--text-dim)" }}>
              Meridian Labs
            </span>
          </div>

          {demo ? (
            <span
              className="rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider"
              style={{
                color: "var(--violet)",
                borderColor: "var(--violet)",
                background: "color-mix(in srgb, var(--violet) 12%, transparent)",
              }}
            >
              demo mode · no credentials configured
            </span>
          ) : null}

          {session ? (
            <span className="font-mono text-xs" style={{ color: "var(--text-dim)" }}>
              {session.email ?? session.userId} · {session.method}
            </span>
          ) : (
            <Link
              href="/login"
              className="rounded border px-2.5 py-1 text-xs"
              style={{ borderColor: "var(--border-bright)", color: "var(--text-dim)" }}
            >
              Sign in
            </Link>
          )}
        </header>

        <main className="min-w-0 flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
