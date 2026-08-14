import Link from "next/link";

import { LoginForm } from "@/components/login-form";
import { hasOAuth, isDemoMode } from "@/lib/env";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <Link href="/" className="flex items-center gap-2">
        <span
          className="grid h-6 w-6 place-items-center rounded font-mono text-xs font-bold"
          style={{ background: "var(--accent)", color: "var(--bg)" }}
        >
          1C
        </span>
        <span className="text-sm font-semibold tracking-tight">Treasury Desk</span>
      </Link>

      <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-sm" style={{ color: "var(--text-dim)" }}>
        An email address is enough. Verifying the code provisions wallets on
        Ethereum, Base, and Solana — no extension, no seed phrase, no password.
      </p>

      <div className="mt-8">
        <LoginForm oauthEnabled={hasOAuth()} demo={isDemoMode()} />
      </div>

      <p className="mt-8 text-xs" style={{ color: "var(--text-faint)" }}>
        Or skip it —{" "}
        <Link href="/dashboard" style={{ color: "var(--accent)" }}>
          browse the desk without signing in
        </Link>
        . Every screen falls back to fixtures.
      </p>
    </div>
  );
}
