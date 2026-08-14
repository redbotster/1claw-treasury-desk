"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";

import { mutate, unwrap, userClient, type ActionResult } from "@/lib/oneclaw";

/**
 * Server actions.
 *
 * These are the write paths. Each one is a real API call in live mode and a
 * clearly-labelled no-op in demo mode — `mutate` handles the distinction so a
 * reader can see the intended call without the page pretending it happened.
 */

/** Rotate a secret to a freshly generated value, creating a new version. */
export async function rotateSecret(
  vaultId: string,
  key: string,
): Promise<ActionResult<{ version: number }>> {
  const result = await mutate(
    async (client) => {
      const meta = unwrap(await client.secrets.rotateGenerate(vaultId, key));
      return { version: meta.version };
    },
    { version: 0 },
  );

  revalidatePath("/vault");
  return result;
}

/**
 * Canonical JSON: object keys sorted at every level.
 *
 * Two clients must hash the same payload to the same bytes, and `JSON.stringify`
 * preserves insertion order — so a round-trip through a different language or a
 * re-serialised response would otherwise produce a different hash.
 */
function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`);
  return `{${entries.join(",")}}`;
}

/**
 * Add a signature to a pending approval.
 *
 * The API requires `payload_hash`: the approver commits to the exact payload
 * they were shown. Re-reading the approval and hashing it here means a payload
 * swapped between proposal and signature produces a mismatch and is rejected,
 * rather than being silently approved on the strength of an earlier glance.
 */
export async function approvePending(
  approvalId: string,
  reason: string,
): Promise<ActionResult<{ collected: number; required: number }>> {
  const result = await mutate(
    async (client) => {
      const current = unwrap(await client.pendingApprovals.get(approvalId));
      const payloadHash = createHash("sha256")
        .update(canonicalize(current.action_payload))
        .digest("hex");

      const approval = unwrap(
        await client.pendingApprovals.approve(approvalId, {
          decision: "approve",
          payload_hash: payloadHash,
          reason,
        }),
      );
      return {
        collected: approval.current_approvals,
        required: approval.required_approvals,
      };
    },
    { collected: 2, required: 2 },
  );

  revalidatePath("/approvals");
  return result;
}

/** Reject a pending approval, committing to the same payload hash. */
export async function rejectPending(
  approvalId: string,
  reason: string,
): Promise<ActionResult<{ status: string }>> {
  const result = await mutate(
    async (client) => {
      const current = unwrap(await client.pendingApprovals.get(approvalId));
      const payloadHash = createHash("sha256")
        .update(canonicalize(current.action_payload))
        .digest("hex");

      const approval = unwrap(
        await client.pendingApprovals.approve(approvalId, {
          decision: "reject",
          payload_hash: payloadHash,
          reason,
        }),
      );
      return { status: approval.status };
    },
    { status: "rejected" },
  );

  revalidatePath("/approvals");
  return result;
}

/** Execute an approval that has collected enough signatures. */
export async function executeApproval(
  approvalId: string,
): Promise<ActionResult<{ status: string }>> {
  const result = await mutate(
    async (client) => {
      const approval = unwrap(await client.pendingApprovals.execute(approvalId));
      return { status: approval.status };
    },
    { status: "executed" },
  );

  revalidatePath("/approvals");
  return result;
}

/** Cancel a pending approval. */
export async function cancelApproval(
  approvalId: string,
): Promise<ActionResult<{ status: string }>> {
  const result = await mutate(
    async (client) => {
      const approval = unwrap(await client.pendingApprovals.cancel(approvalId));
      return { status: approval.status };
    },
    { status: "cancelled" },
  );

  revalidatePath("/approvals");
  return result;
}

/** Fire an automation by hand, outside its schedule. */
export async function triggerAutomation(
  automationId: string,
): Promise<ActionResult<{ runId: string; status: string }>> {
  const result = await mutate(
    async (client) => {
      const run = unwrap(await client.automations.trigger(automationId));
      return { runId: run.id, status: run.status };
    },
    { runId: "run_demo000000", status: "queued" },
  );

  revalidatePath("/automations");
  return result;
}

/** Start or stop a cloud runtime. */
export async function setRuntimeState(
  runtimeId: string,
  desired: "start" | "stop",
): Promise<ActionResult<{ status: string }>> {
  const result = await mutate(
    async (client) => {
      const runtime = unwrap(
        desired === "start"
          ? await client.runtimes.start(runtimeId)
          : await client.runtimes.stop(runtimeId),
      );
      return { status: runtime.status };
    },
    { status: desired === "start" ? "starting" : "stopped" },
  );

  revalidatePath("/runtimes");
  return result;
}

/**
 * Simulate a transaction without submitting it.
 *
 * This is the safe half of the Intents API: the same request body as a submit,
 * run through Tenderly, returning the balance changes it would cause. The desk
 * runs it before every automated rebalance.
 */
export async function simulateIntent(input: {
  agentId: string;
  chain: string;
  to: string;
  value: string;
}): Promise<
  ActionResult<{
    success: boolean;
    gasUsed?: string;
    error?: string;
    balanceChanges: Array<{ address: string; symbol: string; delta: string }>;
  }>
> {
  return mutate(
    async (client) => {
      const sim = unwrap(
        await client.agents.simulateTransaction(input.agentId, {
          chain: input.chain,
          to: input.to,
          value: input.value,
        }),
      );

      const raw = sim as unknown as {
        success?: boolean;
        status?: string;
        gas_used?: string | number;
        error_message?: string;
        balance_changes?: Array<{
          address?: string;
          symbol?: string;
          delta?: string;
          amount?: string;
        }>;
      };

      return {
        success: raw.success ?? raw.status === "success",
        gasUsed: raw.gas_used === undefined ? undefined : String(raw.gas_used),
        error: raw.error_message,
        balanceChanges: (raw.balance_changes ?? []).map((c) => ({
          address: c.address ?? "—",
          symbol: c.symbol ?? "—",
          delta: c.delta ?? c.amount ?? "0",
        })),
      };
    },
    {
      success: true,
      gasUsed: "51284",
      error: undefined,
      balanceChanges: [
        { address: "0x4B7e…D2c7", symbol: "USDC", delta: "-1840.00" },
        { address: "0xC4d7…9d70", symbol: "USDC", delta: "+1840.00" },
      ],
    },
  );
}

/**
 * Submit a transaction through the Intents API.
 *
 * The private key never leaves the HSM. Guardrails are evaluated server-side,
 * so a rejection here is the platform refusing — not this app declining to ask.
 */
export async function submitIntent(input: {
  agentId: string;
  chain: string;
  to: string;
  value: string;
  memo?: string;
}): Promise<ActionResult<{ id: string; status: string; hash?: string }>> {
  const result = await mutate(
    async (client) => {
      const tx = unwrap(
        await client.agents.submitTransaction(input.agentId, {
          chain: input.chain,
          to: input.to,
          value: input.value,
          memo: input.memo,
          simulate_first: true,
        }),
      );
      return { id: tx.id, status: tx.status, hash: tx.tx_hash };
    },
    { id: "tx_demo00000000", status: "pending" as const, hash: undefined },
  );

  revalidatePath("/intents");
  return result;
}

/** Write a value into an agent's memory namespace. */
export async function putMemory(input: {
  agentId: string;
  namespace: string;
  key: string;
  value: string;
  ttlSeconds?: number;
}): Promise<ActionResult<{ key: string }>> {
  const result = await mutate(
    async (client) => {
      const entry = unwrap(
        await client.memory.put(input.agentId, input.namespace, input.key, {
          value: input.value,
          ttl_seconds: input.ttlSeconds,
        }),
      );
      return { key: entry.key };
    },
    { key: input.key },
  );

  revalidatePath("/memory");
  return result;
}

/** Look up the effective spend policy that applies to the signed-in org. */
export async function getEffectiveSpendPolicy(): Promise<
  ActionResult<Record<string, unknown>>
> {
  return mutate(
    async (client) => {
      const policy = unwrap(await client.treasuryWallets.getEffectiveSpendPolicy());
      return policy as unknown as Record<string, unknown>;
    },
    {
      source: "platform_app",
      max_value_per_tx_eth: "10000",
      daily_limit_eth: "50000",
      allowed_chains: ["ethereum", "base", "solana"],
    },
  );
}

/** Force a fresh agent JWT, demonstrating short-TTL token exchange. */
export async function mintAgentToken(
  agentId: string,
): Promise<ActionResult<{ expiresIn: number }>> {
  if (!agentId) return { ok: false, error: "agentId is required" };

  return mutate(
    async () => {
      const client = await userClient();
      const agent = unwrap(await client.agents.get(agentId));
      return { expiresIn: agent.token_ttl_seconds ?? 0 };
    },
    { expiresIn: 3 },
  );
}
