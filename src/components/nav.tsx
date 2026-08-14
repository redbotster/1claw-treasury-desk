"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Sidebar navigation.
 *
 * Grouped by the part of 1Claw each screen exercises rather than by user task —
 * the point of this app is to be read as a map of the platform.
 */
const GROUPS: Array<{ label: string; items: Array<[string, string]> }> = [
  {
    label: "Desk",
    items: [
      ["/dashboard", "Overview"],
      ["/treasury", "Treasury"],
      ["/intents", "Intents"],
      ["/approvals", "Approvals"],
    ],
  },
  {
    label: "Credentials",
    items: [
      ["/vault", "Vault"],
      ["/agents", "Agents"],
      ["/policies", "Policies"],
    ],
  },
  {
    label: "Automation",
    items: [
      ["/automations", "Automations"],
      ["/runtimes", "Runtimes"],
      ["/memory", "Memory"],
      ["/channels", "Channels"],
      ["/discovery", "Discovery"],
    ],
  },
  {
    label: "Money out",
    items: [
      ["/cards", "Cards"],
      ["/x402", "x402"],
    ],
  },
  {
    label: "Assurance",
    items: [
      ["/redteam", "Red Team"],
      ["/risk", "Risk engine"],
      ["/audit", "Audit log"],
    ],
  },
  {
    label: "Platform",
    items: [["/platform", "Connections"]],
  },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-5 p-3">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <div
            className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-wider"
            style={{ color: "var(--text-faint)" }}
          >
            {group.label}
          </div>
          <ul className="flex flex-col gap-0.5">
            {group.items.map(([href, label]) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className="block rounded px-2 py-1.5 text-sm transition-colors"
                    style={{
                      color: active ? "var(--text)" : "var(--text-dim)",
                      background: active ? "var(--surface-2)" : "transparent",
                      boxShadow: active
                        ? "inset 2px 0 0 0 var(--accent)"
                        : undefined,
                    }}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
