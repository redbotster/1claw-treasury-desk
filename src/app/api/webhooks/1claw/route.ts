import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";

/**
 * Inbound webhook receiver.
 *
 * Two things matter here and both are easy to get wrong:
 *
 *  1. The signature is verified against the *raw* body. Parsing to JSON and
 *     re-serialising changes the bytes and breaks the HMAC.
 *  2. The comparison is constant-time. A `===` on a signature leaks its
 *     contents through timing, one byte at a time.
 */
export async function POST(request: NextRequest) {
  const raw = await request.text();

  const signature =
    request.headers.get("x-1claw-signature") ??
    request.headers.get("x-webhook-signature") ??
    "";

  if (!env.webhookSecret) {
    // Refuse rather than accept unverified deliveries. An unauthenticated
    // endpoint that mutates state is worse than a broken one.
    return NextResponse.json(
      { error: "ONECLAW_WEBHOOK_SECRET is not configured" },
      { status: 503 },
    );
  }

  if (!verify(raw, signature, env.webhookSecret)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let event: { type?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "malformed JSON" }, { status: 400 });
  }

  switch (event.type) {
    case "connection.bootstrapped":
      // A customer finished claiming. Their agents are live from here.
      break;
    case "approval.requested":
      // Post to the ops channel — an approval nobody sees is an outage.
      break;
    case "risk.event.high":
      // Escalate. This is the signal that matters most.
      break;
    case "transaction.confirmed":
      // Reconcile against the invoice that triggered it.
      break;
    default:
      break;
  }

  // Acknowledge fast. Anything slow belongs on a queue, not in this handler —
  // a timeout here turns into a redelivery and a double-processed event.
  return NextResponse.json({ received: true });
}

function verify(body: string, signature: string, secret: string): boolean {
  if (!signature) return false;

  // Accept both a bare hex digest and a "sha256=…" prefixed form.
  const provided = signature.startsWith("sha256=") ? signature.slice(7) : signature;
  const expected = createHmac("sha256", secret).update(body).digest("hex");

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}
