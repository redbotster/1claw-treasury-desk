/**
 * Formatting helpers.
 *
 * Everything here is deterministic and locale-independent — these values render
 * on the server and hydrate on the client, so `toLocaleString()` with an
 * implicit locale would produce mismatches.
 */

export function usd(value: number): string {
  const abs = Math.abs(value);
  const fixed =
    abs >= 1000 ? value.toFixed(2) : abs >= 1 ? value.toFixed(2) : value.toFixed(4);
  const [whole, frac] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `$${grouped}.${frac}`;
}

export function compactUsd(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(1)}k`;
  return `$${value.toFixed(2)}`;
}

export function truncate(value: string, head = 6, tail = 4): string {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

/** "3m ago" / "6d ago", computed against a caller-supplied clock. */
export function since(iso: string, now: string): string {
  const delta = Date.parse(now) - Date.parse(iso);
  if (Number.isNaN(delta)) return "—";

  const minutes = Math.round(delta / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.round(days / 30)}mo ago`;
}

/** "in 46m" / "in 3d" — for expiry countdowns. */
export function until(iso: string, now: string): string {
  const delta = Date.parse(iso) - Date.parse(now);
  if (Number.isNaN(delta)) return "—";
  if (delta <= 0) return "expired";

  const minutes = Math.round(delta / 60_000);
  if (minutes < 60) return `in ${minutes}m`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours}h`;
  return `in ${Math.round(hours / 24)}d`;
}

/** Fixed UTC rendering: "2026-08-14 17:40 UTC". */
export function stamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ` +
    `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`
  );
}

export const CHAIN_LABELS: Record<string, string> = {
  ethereum: "Ethereum",
  base: "Base",
  bitcoin: "Bitcoin",
  solana: "Solana",
  xrp: "XRP Ledger",
  cardano: "Cardano",
  tron: "Tron",
};

export function chainLabel(chain: string): string {
  return CHAIN_LABELS[chain] ?? chain;
}
