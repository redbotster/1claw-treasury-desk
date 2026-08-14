"use client";

import { useActionState, useState } from "react";

import {
  passwordLogin,
  sendOtp,
  startOAuth,
  verifyOtp,
  type LoginState,
} from "@/app/login/actions";

type Mode = "otp" | "password";

export function LoginForm({
  oauthEnabled,
  demo,
}: {
  oauthEnabled: boolean;
  demo: boolean;
}) {
  const [mode, setMode] = useState<Mode>("otp");

  const [otpState, sendAction, sendPending] = useActionState<LoginState, FormData>(
    sendOtp,
    {},
  );
  const [verifyState, verifyAction, verifyPending] = useActionState<
    LoginState,
    FormData
  >(verifyOtp, {});
  const [pwState, pwAction, pwPending] = useActionState<LoginState, FormData>(
    passwordLogin,
    {},
  );

  const sent = otpState.sent || verifyState.sent;
  const email = verifyState.email ?? otpState.email ?? "";
  const error = otpState.error ?? verifyState.error ?? pwState.error;

  return (
    <div className="grid gap-4">
      <div className="flex gap-1">
        {(["otp", "password"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className="rounded px-2.5 py-1 text-xs"
            style={{
              color: mode === m ? "var(--text)" : "var(--text-faint)",
              background: mode === m ? "var(--surface-2)" : "transparent",
            }}
          >
            {m === "otp" ? "Email code" : "Password"}
          </button>
        ))}
      </div>

      {mode === "otp" ? (
        sent ? (
          <form action={verifyAction} className="grid gap-3">
            <input type="hidden" name="email" value={email} />
            <p className="text-sm" style={{ color: "var(--text-dim)" }}>
              {demo
                ? "Demo mode — any six digits will do."
                : `Code sent to ${email}. It expires in five minutes.`}
            </p>
            <Field
              name="code"
              label="Six-digit code"
              placeholder="000000"
              inputMode="numeric"
              autoFocus
            />
            <Submit pending={verifyPending}>Verify and create wallet</Submit>
          </form>
        ) : (
          <form action={sendAction} className="grid gap-3">
            <Field
              name="email"
              label="Email"
              type="email"
              placeholder="you@company.com"
              autoFocus
            />
            <Submit pending={sendPending}>Send code</Submit>
          </form>
        )
      ) : (
        <form action={pwAction} className="grid gap-3">
          <Field name="email" label="Email" type="email" placeholder="you@company.com" />
          <Field name="password" label="Password" type="password" />
          <Submit pending={pwPending}>Sign in</Submit>
        </form>
      )}

      {error ? (
        <p className="font-mono text-xs" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}

      {oauthEnabled ? (
        <>
          <div className="flex items-center gap-2">
            <span className="h-px flex-1" style={{ background: "var(--border)" }} />
            <span className="text-xs" style={{ color: "var(--text-faint)" }}>
              or
            </span>
            <span className="h-px flex-1" style={{ background: "var(--border)" }} />
          </div>
          <form action={startOAuth}>
            <button
              type="submit"
              className="w-full rounded border px-3 py-2 text-sm font-medium"
              style={{ borderColor: "var(--border-bright)", color: "var(--text)" }}
            >
              Continue with 1Claw
            </button>
          </form>
        </>
      ) : null}
    </div>
  );
}

function Field({
  name,
  label,
  ...rest
}: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1">
      <span
        className="font-mono text-[10px] uppercase tracking-wider"
        style={{ color: "var(--text-faint)" }}
      >
        {label}
      </span>
      <input
        name={name}
        className="w-full rounded border px-3 py-2 text-sm"
        style={{
          borderColor: "var(--border-bright)",
          background: "var(--surface-2)",
          color: "var(--text)",
        }}
        {...rest}
      />
    </label>
  );
}

function Submit({
  pending,
  children,
}: {
  pending: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded px-3 py-2 text-sm font-medium disabled:opacity-50"
      style={{ background: "var(--accent)", color: "var(--bg)" }}
    >
      {pending ? "working…" : children}
    </button>
  );
}
