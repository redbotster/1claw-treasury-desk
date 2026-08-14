import "server-only";

import { env } from "./env";
import * as fx from "./fixtures";
import { load, loadPlatform, unwrap, type Loaded } from "./oneclaw";
import type {
  AgentView,
  ApprovalView,
  AuditEventView,
  AutomationView,
  CardView,
  ChannelView,
  Chain,
  ConnectionView,
  MemoryEntryView,
  PolicyView,
  PortfolioView,
  RiskEventView,
  RuntimeView,
  SecretView,
  TransactionView,
  VaultView,
} from "./types";

/**
 * Fetchers.
 *
 * Each one names its fixture and describes how to build the same view model
 * from the live API. `load` picks between them and reports which it used, so a
 * page never has to care whether it is running against a real org.
 */

const asChain = (value: string): Chain => value.toLowerCase() as Chain;

// ---------------------------------------------------------------------------
// Treasury
// ---------------------------------------------------------------------------

export function getPortfolio(): Promise<Loaded<PortfolioView>> {
  return load(fx.portfolio, async (client) => {
    const res = unwrap(await client.portfolio.get());
    const wallets = res.wallets ?? [];

    return {
      totalUsd: Number(res.total_usd_estimate ?? 0),
      wallets: wallets.map((w) => ({
        chain: asChain(w.chain),
        address: w.address,
        balance: w.native_balance,
        symbol: w.chain.toUpperCase().slice(0, 4),
        usd: Number(w.native_balance_usd ?? 0),
        active: true,
      })),
      tokens: wallets.flatMap((w) =>
        (w.tokens ?? []).map((t) => ({
          symbol: t.symbol,
          amount: t.balance,
          usd: Number(t.balance_usd ?? 0),
          chain: asChain(w.chain),
        })),
      ),
    };
  });
}

export function getWallets(): Promise<Loaded<PortfolioView["wallets"]>> {
  return load(fx.portfolio.wallets, async (client) => {
    const res = unwrap(await client.treasuryWallets.listWallets());
    return res.wallets.map((w) => ({
      chain: asChain(w.chain),
      address: w.address,
      balance: "—",
      symbol: w.chain.toUpperCase().slice(0, 4),
      usd: 0,
      active: w.is_active,
    }));
  });
}

// ---------------------------------------------------------------------------
// Vault
// ---------------------------------------------------------------------------

export function getVault(): Promise<Loaded<VaultView>> {
  return load(fx.vault, async (client) => {
    const { vaults } = unwrap(await client.vault.list());
    const v = vaults[0];
    if (!v) throw new Error("no vaults in this org");

    const { secrets } = unwrap(await client.secrets.list(v.id));
    return {
      id: v.id,
      name: v.name,
      description: v.description,
      secretCount: secrets.length,
      cmek: Boolean(v.cmek_enabled),
      mpc: Boolean(v.mpc_custody && v.mpc_custody !== "none"),
    };
  });
}

export function getSecrets(): Promise<Loaded<SecretView[]>> {
  return load(fx.secrets, async (client) => {
    const { vaults } = unwrap(await client.vault.list());
    const v = vaults[0];
    if (!v) throw new Error("no vaults in this org");

    const { secrets } = unwrap(await client.secrets.list(v.id));
    const { policies } = unwrap(await client.access.listGrants(v.id));
    const { agents } = unwrap(await client.agents.list());
    const nameOf = new Map(agents.map((a) => [a.id, a.name]));

    return secrets.map((s) => {
      // A grant covers this secret when its path pattern matches. Patterns are
      // shell-style (`stripe/*`), so translate to a regex once per grant.
      const readableBy = policies
        .filter((p) => {
          const pattern = p.secret_path_pattern ?? "*";
          const re = new RegExp(
            `^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`,
          );
          return re.test(s.path);
        })
        .filter((p) => p.principal_type === "agent")
        .map((p) => nameOf.get(p.principal_id) ?? p.principal_id)
        .filter((n): n is string => Boolean(n));

      const expires = s.expires_at ? Date.parse(s.expires_at) : null;
      return {
        key: s.path,
        version: s.version,
        updatedAt: s.created_at,
        rotatesInDays: expires
          ? Math.max(0, Math.round((expires - Date.now()) / 86_400_000))
          : null,
        readableBy,
        description: String(s.metadata?.description ?? ""),
      };
    });
  });
}

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export function getAgents(): Promise<Loaded<AgentView[]>> {
  return load(fx.agents, async (client) => {
    const { agents } = unwrap(await client.agents.list());

    return agents.map((a) => ({
      id: a.id,
      name: a.name,
      role: String(a.scopes?.[0] ?? "agent"),
      description: a.description,
      active: a.is_active,
      intentsEnabled: a.intents_api_enabled,
      shroudEnabled: a.shroud_enabled,
      tokenTtlSeconds: a.token_ttl_seconds ?? 0,
      scopes: a.scopes ?? [],
      guardrails: {
        maxValue: a.tx_max_value ?? "0",
        dailyLimit: a.tx_daily_limit ?? "0",
        allowlist: a.tx_to_allowlist ?? [],
        allowedChains: (a.tx_allowed_chains ?? []).map(asChain),
        knownTokensOnly: Boolean(a.tx_known_tokens_only),
        tokenAllowlist: a.tx_token_allowlist ?? [],
      },
      evmAddress: a.evm_address ?? "—",
      signingKeyChains: (a.signing_chains ?? []).map(asChain),
      lastSeen: a.last_active_at ?? a.created_at,
      spentTodayUsd: Number(a.tx_spent_today ?? 0),
    }));
  });
}

export function getTransactions(): Promise<Loaded<TransactionView[]>> {
  return load(fx.transactions, async (client) => {
    const { agents } = unwrap(await client.agents.list());
    const signers = agents.filter((a) => a.intents_api_enabled);

    const perAgent = await Promise.all(
      signers.map(async (a) => {
        const { transactions } = unwrap(await client.agents.listTransactions(a.id));
        return transactions.map((t): TransactionView => {
          const status: TransactionView["status"] =
            t.status === "broadcast"
              ? "confirmed"
              : t.status === "failed" || t.status === "simulation_failed"
                ? "blocked"
                : t.status === "sign_only"
                  ? "simulated"
                  : "pending";

          return {
            id: t.id,
            agentId: a.id,
            agentName: a.name,
            chain: asChain(t.chain),
            to: t.to,
            value: t.value_wei,
            symbol: "native",
            usd: 0,
            status,
            hash: t.tx_hash,
            memo: "",
            createdAt: t.created_at,
            blockedReason: t.error_message,
          };
        });
      }),
    );

    return perAgent
      .flat()
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  });
}

// ---------------------------------------------------------------------------
// Approvals & policies
// ---------------------------------------------------------------------------

export function getApprovals(): Promise<Loaded<ApprovalView[]>> {
  return load(fx.approvals, async (client) => {
    const { pending_approvals } = unwrap(await client.pendingApprovals.list());

    return pending_approvals.map((p) => {
      const payload = p.action_payload ?? {};
      return {
        id: p.id,
        summary: `${p.action} — ${String(payload.to ?? "")}`,
        agentName: p.submitted_by,
        chain: asChain(String(payload.chain ?? "base")),
        to: String(payload.to ?? "—"),
        usd: Number(payload.usd_value ?? 0),
        requiredSignatures: p.required_approvals,
        collectedSignatures: p.current_approvals,
        status:
          p.status === "executed"
            ? "executed"
            : p.status === "approved"
              ? "approved"
              : p.status === "cancelled" || p.status === "rejected"
                ? "cancelled"
                : "pending",
        triggeredBy: p.policy_id,
        createdAt: p.created_at,
        expiresAt: p.expires_at ?? p.created_at,
      };
    });
  });
}

export function getPolicies(): Promise<Loaded<PolicyView[]>> {
  return load(fx.policies, async (client) => {
    const [cedar, opa] = await Promise.all([
      client.cedarPolicies.list(),
      client.opaPolicies.list(),
    ]);

    const cedarPolicies = (unwrap(cedar).policies ?? []).map(
      (p): PolicyView => ({
        id: p.id,
        name: p.description || p.id,
        engine: "cedar",
        effect: p.policy_text.trimStart().startsWith("forbid") ? "forbid" : "permit",
        source: p.policy_text,
        attachedTo: [],
        enabled: true,
      }),
    );

    const opaPolicies = (unwrap(opa).policies ?? []).map(
      (p): PolicyView => ({
        id: p.id,
        name: p.description || p.id,
        engine: "opa",
        effect: "forbid",
        source: p.rego_module,
        attachedTo: [],
        enabled: true,
      }),
    );

    return [...cedarPolicies, ...opaPolicies];
  });
}

// ---------------------------------------------------------------------------
// Automations, runtimes, cards
// ---------------------------------------------------------------------------

export function getAutomations(): Promise<Loaded<AutomationView[]>> {
  return load(fx.automations, async (client) => {
    const { automations } = unwrap(await client.automations.list());

    return automations.map((a) => ({
      id: a.id,
      name: a.name,
      agentName: a.agent_name ?? a.agent_id,
      trigger: (a.trigger_type as AutomationView["trigger"]) ?? "manual",
      schedule:
        a.trigger_type === "cron"
          ? `${a.cron_expr ?? "—"}  (${a.timezone})`
          : (a.webhook_url ?? a.trigger_type),
      lastRun: a.last_run_at ?? "",
      lastStatus:
        (a.last_run_status as AutomationView["lastStatus"]) ??
        (a.last_run_at ? "success" : "never"),
      runsToday: a.total_runs ?? 0,
      enabled: a.is_active,
      description: String(
        (a.workflow_spec as { description?: unknown })?.description ?? "",
      ),
    }));
  });
}

export function getRuntimes(): Promise<Loaded<RuntimeView[]>> {
  return load(fx.runtimes, async (client) => {
    const [{ runtimes }, { agents }] = await Promise.all([
      client.runtimes.list().then(unwrap),
      client.agents.list().then(unwrap),
    ]);
    const nameOf = new Map(agents.map((a) => [a.id, a.name]));

    return runtimes.map((r) => ({
      id: r.id,
      name: r.name,
      agentName: nameOf.get(r.agent_id) ?? r.agent_id,
      slug: r.slug ?? "—",
      status: (r.status as RuntimeView["status"]) ?? "stopped",
      image: r.image ?? r.preset,
      exposeHttp: r.expose_http,
      idleTimeoutSecs: r.idle_timeout_secs,
      uptime: r.last_activity_at ? `${r.monthly_hours_used ?? 0}h this month` : "—",
      lastDeploy: r.updated_at,
    }));
  });
}

export function getCards(): Promise<Loaded<CardView[]>> {
  return load(fx.cards, async (client) => {
    const [{ cards }, { agents }] = await Promise.all([
      client.cards.list().then(unwrap),
      client.agents.list().then(unwrap),
    ]);
    const nameOf = new Map(agents.map((a) => [a.id, a.name]));

    return cards.map((c) => ({
      id: c.id,
      kind: c.kind,
      last4: c.last4 ?? "····",
      brand: c.brand ?? "—",
      balanceUsd: Number(c.balance ?? 0),
      loadedUsd: Number(c.order_amount_usd ?? 0),
      status:
        c.status === "ready" || c.status === "pending"
          ? c.status === "ready"
            ? "active"
            : "pending"
          : c.status === "voided"
            ? "voided"
            : "pending",
      agentName: nameOf.get(c.agent_id ?? "") ?? "—",
      createdAt: c.created_at,
    }));
  });
}

// ---------------------------------------------------------------------------
// Risk & audit
// ---------------------------------------------------------------------------

export function getRiskEvents(): Promise<Loaded<RiskEventView[]>> {
  return load(fx.riskEvents, async (client) => {
    // Events carry no severity of their own — that lives on the rolling
    // verdict the risk engine keeps per principal. Join the two so a single
    // noisy agent colours all of its events.
    const [{ events }, { verdicts }] = await Promise.all([
      client.risk.listEvents({ limit: 50 }),
      client.risk.listVerdicts(),
    ]);

    const severityOf = new Map(
      verdicts.map((v) => [`${v.principal_type}:${v.principal_id}`, v.severity]),
    );
    const { agents } = unwrap(await client.agents.list());
    const nameOf = new Map(agents.map((a) => [a.id, a.name]));

    return events.map((e) => ({
      id: e.id,
      severity: severityOf.get(`${e.principal_type}:${e.principal_id}`) ?? "low",
      kind: e.event_type,
      principal: nameOf.get(e.principal_id) ?? e.principal_id,
      principalType: e.principal_type,
      detail: String(e.payload?.detail ?? e.payload?.description ?? e.event_type),
      at: e.occurred_at,
      action: e.event_type.includes("block")
        ? "blocked"
        : e.event_type.includes("denied")
          ? "blocked"
          : "flagged",
    }));
  });
}

export function getAuditEvents(): Promise<Loaded<AuditEventView[]>> {
  return load(fx.auditEvents, async (client) => {
    const { events } = unwrap(await client.audit.query({ limit: 50 }));

    return events.map((e) => ({
      id: e.id,
      at: e.created_at,
      actor: e.actor_id,
      actorType: (e.actor_type as AuditEventView["actorType"]) ?? "system",
      action: e.action,
      resource: `${e.resource_type}/${e.resource_id}`,
      outcome:
        (String(e.details?.outcome ?? "success") as AuditEventView["outcome"]) ??
        "success",
      ip: e.ip_address ?? "—",
    }));
  });
}

// ---------------------------------------------------------------------------
// Memory & channels
// ---------------------------------------------------------------------------

export function getMemory(): Promise<Loaded<MemoryEntryView[]>> {
  return load(fx.memoryEntries, async (client) => {
    const { agents } = unwrap(await client.agents.list());
    const agent = agents[0];
    if (!agent) throw new Error("no agents in this org");

    const { namespaces } = unwrap(await client.memory.listNamespaces(agent.id));
    const perNamespace = await Promise.all(
      namespaces.map(async (ns) => {
        const name = typeof ns === "string" ? ns : String(ns);
        const { entries } = unwrap(await client.memory.list(agent.id, name));
        return entries.map(
          (e): MemoryEntryView => ({
            namespace: e.namespace,
            key: e.key,
            preview: JSON.stringify(e.value).slice(0, 120),
            ttlSeconds: e.ttl_expires_at
              ? Math.max(
                  0,
                  Math.round((Date.parse(e.ttl_expires_at) - Date.now()) / 1000),
                )
              : null,
            updatedAt: e.updated_at,
          }),
        );
      }),
    );

    return perNamespace.flat();
  });
}

export function getChannels(): Promise<Loaded<ChannelView[]>> {
  return load(fx.channels, async (client) => {
    const { agents } = unwrap(await client.agents.list());

    const perAgent = await Promise.all(
      agents.map(async (a) => {
        const { channels } = unwrap(await client.channels.list(a.id));
        return channels.map(
          (c): ChannelView => ({
            id: c.id,
            name: c.channel_name ?? c.channel_type,
            kind: c.channel_type,
            members: [a.name],
            lastMessage: "—",
            lastMessageAt: c.updated_at,
            messageCount: 0,
          }),
        );
      }),
    );

    return perAgent.flat();
  });
}

// ---------------------------------------------------------------------------
// Platform
// ---------------------------------------------------------------------------

export function getConnections(): Promise<Loaded<ConnectionView[]>> {
  return loadPlatform(fx.connections, async (client) => {
    const { users } = unwrap(await client.platform.listUsers(env.platformAppId));

    return users.map((u) => ({
      id: u.connection_id,
      email: u.external_subject,
      displayName: u.external_subject,
      externalId: u.external_subject,
      status:
        u.status === "bootstrapped"
          ? "bootstrapped"
          : u.status === "disconnected"
            ? "disconnected"
            : "pending_claim",
      vaultId: u.vault_ids[0] ?? "—",
      agentIds: u.agent_ids,
      chains: [],
      spendCapUsd: 0,
      connectedAt: u.created_at,
    }));
  });
}
