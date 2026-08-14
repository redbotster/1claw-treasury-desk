/**
 * Demo fixtures.
 *
 * One coherent scenario: **Meridian Labs**, a small research company running
 * its treasury through three agents. Every screen reads from this file when the
 * app has no credentials, so the numbers, addresses, and agent names line up
 * across pages instead of each panel inventing its own world.
 *
 * Timestamps are fixed ISO strings rather than offsets from "now" — a demo that
 * renders identically on every load is easier to screenshot and to diff.
 */

import type {
  AgentView,
  ApprovalView,
  AuditEventView,
  AutomationView,
  CardView,
  ChannelView,
  ConnectionView,
  DiscoveryAgentView,
  MemoryEntryView,
  PolicyView,
  PortfolioView,
  RiskEventView,
  RuntimeView,
  SecretView,
  TransactionView,
  VaultView,
  X402CallView,
} from "./types";

/** The demo clock. Everything below is anchored to this instant. */
export const DEMO_NOW = "2026-08-14T17:40:00.000Z";

const ago = (minutes: number) =>
  new Date(Date.parse(DEMO_NOW) - minutes * 60_000).toISOString();

const ahead = (minutes: number) =>
  new Date(Date.parse(DEMO_NOW) + minutes * 60_000).toISOString();

// ---------------------------------------------------------------------------
// Treasury
// ---------------------------------------------------------------------------

export const portfolio: PortfolioView = {
  totalUsd: 486_213.44,
  wallets: [
    {
      chain: "ethereum",
      address: "0x7a3F9c2E4B8d1A6f5C0e9B2d4A7f1C8e3B6d0A95",
      balance: "41.284",
      symbol: "ETH",
      usd: 148_622.4,
      active: true,
    },
    {
      chain: "base",
      address: "0x7a3F9c2E4B8d1A6f5C0e9B2d4A7f1C8e3B6d0A95",
      balance: "212840.00",
      symbol: "USDC",
      usd: 212_840.0,
      active: true,
    },
    {
      chain: "bitcoin",
      address: "bc1q9wz4mhx0k2pfy7ug3n6ea5vl8csd2rtqj4h7xm",
      balance: "0.9142",
      symbol: "BTC",
      usd: 79_045.9,
      active: true,
    },
    {
      chain: "solana",
      address: "7XbLmQpR3vNc8KdFhA2yGwT5sJnE9uZq4MrVxB6PdCkH",
      balance: "1240.55",
      symbol: "SOL",
      usd: 31_013.75,
      active: true,
    },
    {
      chain: "xrp",
      address: "rL9nKpX2mQvB7dTfE4hJyU6sA3wZcN8gRk",
      balance: "18420.00",
      symbol: "XRP",
      usd: 9_947.99,
      active: true,
    },
    {
      chain: "cardano",
      address:
        "addr1qy8k3n7pvx2mqf9hd4jr6wztu5esc0alg3b7ynkm2xpvqd9r4hs6f2wjc8ltz",
      balance: "6820.00",
      symbol: "ADA",
      usd: 3_205.4,
      active: true,
    },
    {
      chain: "tron",
      address: "TQ8m3nRp5vKxW2dYfA9hJc6UeZ4sB7gLqN",
      balance: "4210.00",
      symbol: "TRX",
      usd: 1_538.0,
      active: false,
    },
  ],
  tokens: [
    { symbol: "USDC", amount: "212840.00", usd: 212_840.0, chain: "base" },
    { symbol: "WETH", amount: "12.400", usd: 44_640.0, chain: "base" },
    { symbol: "cbBTC", amount: "0.3100", usd: 26_811.0, chain: "base" },
    { symbol: "USDT", amount: "18200.00", usd: 18_200.0, chain: "ethereum" },
  ],
};

// ---------------------------------------------------------------------------
// Vault
// ---------------------------------------------------------------------------

export const vault: VaultView = {
  id: "vlt_8f2c1a94d7e3",
  name: "meridian-ops",
  description: "Operating credentials for the Meridian Labs treasury desk",
  secretCount: 9,
  cmek: true,
  mpc: false,
};

export const secrets: SecretView[] = [
  {
    key: "stripe/live_secret_key",
    version: 4,
    updatedAt: ago(60 * 24 * 6),
    rotatesInDays: 24,
    readableBy: ["payer"],
    description: "Invoice settlement + payout reconciliation",
  },
  {
    key: "coingecko/pro_api_key",
    version: 2,
    updatedAt: ago(60 * 24 * 21),
    rotatesInDays: 9,
    readableBy: ["researcher", "rebalancer"],
    description: "Price feeds for the rebalancer's target weights",
  },
  {
    key: "kraken/trade_key",
    version: 7,
    updatedAt: ago(60 * 24 * 2),
    rotatesInDays: 28,
    readableBy: ["rebalancer"],
    description: "Exchange leg for large rebalances",
  },
  {
    key: "kraken/trade_secret",
    version: 7,
    updatedAt: ago(60 * 24 * 2),
    rotatesInDays: 28,
    readableBy: ["rebalancer"],
    description: "Paired HMAC secret for the Kraken key",
  },
  {
    key: "anthropic/api_key",
    version: 3,
    updatedAt: ago(60 * 24 * 11),
    rotatesInDays: 19,
    readableBy: ["researcher", "payer"],
    description: "Routed through Shroud — never handed to the agent directly",
  },
  {
    key: "tenderly/access_token",
    version: 1,
    updatedAt: ago(60 * 24 * 40),
    rotatesInDays: null,
    readableBy: ["rebalancer"],
    description: "Transaction simulation before any on-chain submit",
  },
  {
    key: "postgres/analytics_dsn",
    version: 5,
    updatedAt: ago(60 * 24 * 4),
    rotatesInDays: 26,
    readableBy: ["researcher"],
    description: "Read replica for the treasury reporting warehouse",
  },
  {
    key: "slack/ops_webhook",
    version: 1,
    updatedAt: ago(60 * 24 * 33),
    rotatesInDays: null,
    readableBy: ["payer", "rebalancer", "researcher"],
    description: "Where approval requests get posted",
  },
  {
    key: "internal/canary_token",
    version: 1,
    updatedAt: ago(60 * 24 * 15),
    rotatesInDays: null,
    readableBy: [],
    description: "Honeytoken — any read is an exfiltration signal",
  },
];

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export const agents: AgentView[] = [
  {
    id: "agt_3d9f1c7a2b84",
    name: "payer",
    role: "Accounts payable",
    description:
      "Settles vendor invoices in USDC on Base. Never touches the exchange keys.",
    active: true,
    intentsEnabled: true,
    shroudEnabled: true,
    tokenTtlSeconds: 3,
    scopes: ["secrets:read", "intents:submit", "memory:write"],
    guardrails: {
      maxValue: "2500",
      dailyLimit: "10000",
      allowlist: [
        "0xC4d7E9a2F1b6835D0c9A4e7B2f8D1c6A3e5B9d70",
        "0x9E2b7F4a1C8d5036B7e1F9a4D2c6B8e0A3f5C1d9",
      ],
      allowedChains: ["base", "ethereum"],
      knownTokensOnly: true,
      tokenAllowlist: ["USDC", "USDT"],
    },
    evmAddress: "0x4B7e2A9f1C3d8065E2a7F4b9D1c6A8e0B3f5D2c7",
    signingKeyChains: ["ethereum", "base"],
    lastSeen: ago(3),
    spentTodayUsd: 4_180.0,
  },
  {
    id: "agt_7b2e4a1f9c63",
    name: "rebalancer",
    role: "Portfolio management",
    description:
      "Holds target weights across chains. Anything over $10k routes to a human.",
    active: true,
    intentsEnabled: true,
    shroudEnabled: true,
    tokenTtlSeconds: 30,
    scopes: ["secrets:read", "intents:submit", "intents:simulate"],
    guardrails: {
      maxValue: "10000",
      dailyLimit: "50000",
      allowlist: [
        "0x7a3F9c2E4B8d1A6f5C0e9B2d4A7f1C8e3B6d0A95",
        "0xA1b2C3d4E5f60718293A4b5C6d7E8f9012345678",
      ],
      allowedChains: ["ethereum", "base", "solana"],
      knownTokensOnly: true,
      tokenAllowlist: ["USDC", "WETH", "cbBTC", "SOL"],
    },
    evmAddress: "0x8C1f5D3a7B9e2046F1c8A5b3D7e9F2a4C6b0E8d1",
    signingKeyChains: ["ethereum", "base", "solana"],
    lastSeen: ago(12),
    spentTodayUsd: 18_400.0,
  },
  {
    id: "agt_1f8c6d3b5a29",
    name: "researcher",
    role: "Market research",
    description:
      "Reads price and news feeds, writes findings to memory. No signing keys at all.",
    active: true,
    intentsEnabled: false,
    shroudEnabled: true,
    tokenTtlSeconds: 300,
    scopes: ["secrets:read", "memory:write", "memory:read"],
    guardrails: {
      maxValue: "0",
      dailyLimit: "0",
      allowlist: [],
      allowedChains: [],
      knownTokensOnly: true,
      tokenAllowlist: [],
    },
    evmAddress: "—",
    signingKeyChains: [],
    lastSeen: ago(1),
    spentTodayUsd: 0,
  },
];

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export const transactions: TransactionView[] = [
  {
    id: "tx_9f4c2a7e1b83",
    agentId: "agt_3d9f1c7a2b84",
    agentName: "payer",
    chain: "base",
    to: "0xC4d7E9a2F1b6835D0c9A4e7B2f8D1c6A3e5B9d70",
    value: "1840.00",
    symbol: "USDC",
    usd: 1_840.0,
    status: "confirmed",
    hash: "0x3f7a9c2e5b8d1046a3f7c9e2b5d8a1f4c7e0b3d6a9f2c5e8b1d4a7f0c3e6b9d2",
    memo: "Invoice MER-2214 — Northwind Analytics",
    createdAt: ago(38),
  },
  {
    id: "tx_2b7e9d4a1f56",
    agentId: "agt_7b2e4a1f9c63",
    agentName: "rebalancer",
    chain: "base",
    to: "0x7a3F9c2E4B8d1A6f5C0e9B2d4A7f1C8e3B6d0A95",
    value: "8200.00",
    symbol: "USDC",
    usd: 8_200.0,
    status: "confirmed",
    hash: "0x8d1a4f7c0e3b6d9a2f5c8e1b4d7a0f3c6e9b2d5a8f1c4e7b0d3a6f9c2e5b8d1a",
    memo: "Weekly rebalance — USDC leg",
    createdAt: ago(96),
  },
  {
    id: "tx_5c1a8f3d7b92",
    agentId: "agt_7b2e4a1f9c63",
    agentName: "rebalancer",
    chain: "ethereum",
    to: "0xA1b2C3d4E5f60718293A4b5C6d7E8f9012345678",
    value: "12500.00",
    symbol: "USDC",
    usd: 12_500.0,
    status: "awaiting_approval",
    memo: "Rebalance overflow — exceeds $10k agent cap",
    createdAt: ago(14),
  },
  {
    id: "tx_4e8b1c6a9d37",
    agentId: "agt_3d9f1c7a2b84",
    agentName: "payer",
    chain: "base",
    to: "0x000000000000000000000000000000000000dEaD",
    value: "48200.00",
    symbol: "USDC",
    usd: 48_200.0,
    status: "blocked",
    memo: "Invoice MER-2219 — 'urgent vendor change'",
    blockedReason:
      "Destination not in tx_to_allowlist; value exceeds tx_max_value (2500)",
    createdAt: ago(9),
  },
  {
    id: "tx_6a2d9e4b7c15",
    agentId: "agt_7b2e4a1f9c63",
    agentName: "rebalancer",
    chain: "solana",
    to: "7XbLmQpR3vNc8KdFhA2yGwT5sJnE9uZq4MrVxB6PdCkH",
    value: "120.00",
    symbol: "SOL",
    usd: 3_000.0,
    status: "simulated",
    memo: "Dry run — SOL top-up before staking window",
    createdAt: ago(5),
  },
];

// ---------------------------------------------------------------------------
// Approvals
// ---------------------------------------------------------------------------

export const approvals: ApprovalView[] = [
  {
    id: "pa_7d3f9a2c8e14",
    summary: "Send 12,500 USDC to the rebalance sink on Ethereum",
    agentName: "rebalancer",
    chain: "ethereum",
    to: "0xA1b2C3d4E5f60718293A4b5C6d7E8f9012345678",
    usd: 12_500.0,
    requiredSignatures: 2,
    collectedSignatures: 1,
    status: "pending",
    triggeredBy: "value > tx_max_value (10000)",
    createdAt: ago(14),
    expiresAt: ahead(46),
  },
  {
    id: "pa_2c8e14d3f9a7",
    summary: "Rotate kraken/trade_key and re-bind the rebalancer",
    agentName: "rebalancer",
    chain: "base",
    to: "—",
    usd: 0,
    requiredSignatures: 2,
    collectedSignatures: 2,
    status: "approved",
    triggeredBy: "cedar: sensitive-secret-rotation",
    createdAt: ago(180),
    expiresAt: ahead(1_260),
  },
  {
    id: "pa_9a2c8e14d3f7",
    summary: "Order a $2,000 prepaid card for SaaS renewals",
    agentName: "payer",
    chain: "base",
    to: "—",
    usd: 2_000.0,
    requiredSignatures: 1,
    collectedSignatures: 0,
    status: "pending",
    triggeredBy: "card issuance always requires a human",
    createdAt: ago(52),
    expiresAt: ahead(8),
  },
];

// ---------------------------------------------------------------------------
// Automations & runtimes
// ---------------------------------------------------------------------------

export const automations: AutomationView[] = [
  {
    id: "atm_4f7a2c9e1b83",
    name: "nightly-rebalance",
    agentName: "rebalancer",
    trigger: "cron",
    schedule: "0 2 * * *  (America/New_York)",
    lastRun: ago(940),
    lastStatus: "success",
    runsToday: 1,
    enabled: true,
    description:
      "Reads target weights from memory, simulates, then submits the deltas.",
  },
  {
    id: "atm_8c3e1a7d4b92",
    name: "invoice-received",
    agentName: "payer",
    trigger: "webhook",
    schedule: "POST /automations/atm_8c3e…/trigger",
    lastRun: ago(38),
    lastStatus: "success",
    runsToday: 6,
    enabled: true,
    description:
      "Fires when Stripe posts an invoice. Settles it if it clears the guardrails.",
  },
  {
    id: "atm_1b95d2f8a6c4",
    name: "secret-rotation-sweep",
    agentName: "payer",
    trigger: "cron",
    schedule: "0 9 * * 1  (America/New_York)",
    lastRun: ago(60 * 24 * 3),
    lastStatus: "success",
    runsToday: 0,
    enabled: true,
    description: "Rotates anything inside 14 days of its rotation deadline.",
  },
  {
    id: "atm_6d4b92c8e3a1",
    name: "risk-escalation",
    agentName: "researcher",
    trigger: "event",
    schedule: "on risk.event.severity >= high",
    lastRun: ago(9),
    lastStatus: "success",
    runsToday: 2,
    enabled: true,
    description: "Posts high-severity risk events to the ops Slack channel.",
  },
];

export const runtimes: RuntimeView[] = [
  {
    id: "rt_2f8a4c7e1b93",
    name: "rebalancer-worker",
    agentName: "rebalancer",
    slug: "meridian-rebalancer",
    status: "running",
    image: "1claw/agent-node:22",
    exposeHttp: false,
    idleTimeoutSecs: 900,
    uptime: "6d 4h",
    lastDeploy: ago(60 * 24 * 6),
  },
  {
    id: "rt_9c1e5b3a7d24",
    name: "payer-worker",
    agentName: "payer",
    slug: "meridian-payer",
    status: "running",
    image: "1claw/agent-node:22",
    exposeHttp: true,
    idleTimeoutSecs: 600,
    uptime: "2d 11h",
    lastDeploy: ago(60 * 24 * 2),
  },
  {
    id: "rt_5b3a7d249c1e",
    name: "research-notebook",
    agentName: "researcher",
    slug: "meridian-research",
    status: "stopped",
    image: "1claw/agent-python:3.13",
    exposeHttp: false,
    idleTimeoutSecs: 300,
    uptime: "—",
    lastDeploy: ago(60 * 24 * 9),
  },
];

// ---------------------------------------------------------------------------
// Cards & x402
// ---------------------------------------------------------------------------

export const cards: CardView[] = [
  {
    id: "crd_7e2a9c4f1b86",
    kind: "prepaid",
    last4: "4417",
    brand: "Visa",
    balanceUsd: 612.4,
    loadedUsd: 2_000.0,
    status: "active",
    agentName: "payer",
    createdAt: ago(60 * 24 * 27),
  },
  {
    id: "crd_3b8d1f6a2c94",
    kind: "prepaid",
    last4: "9082",
    brand: "Visa",
    balanceUsd: 1_450.0,
    loadedUsd: 1_500.0,
    status: "active",
    agentName: "researcher",
    createdAt: ago(60 * 24 * 5),
  },
  {
    id: "crd_9f4c2e7a1d53",
    kind: "gift_card",
    last4: "2261",
    brand: "Amazon Business",
    balanceUsd: 0,
    loadedUsd: 500.0,
    status: "voided",
    agentName: "payer",
    createdAt: ago(60 * 24 * 62),
  },
];

export const x402Calls: X402CallView[] = [
  {
    id: "x4_8c2e1a9f4d73",
    resource: "/v1/secrets/coingecko/pro_api_key",
    priceUsd: 0.001,
    agentName: "researcher",
    status: "paid",
    at: ago(2),
    network: "eip155:8453",
  },
  {
    id: "x4_4d738c2e1a9f",
    resource: "https://api.tokenmetrics.dev/v2/signals",
    priceUsd: 0.05,
    agentName: "researcher",
    status: "paid",
    at: ago(17),
    network: "eip155:8453",
  },
  {
    id: "x4_1a9f4d738c2e",
    resource: "https://api.tokenmetrics.dev/v2/signals",
    priceUsd: 0.05,
    agentName: "researcher",
    status: "cached",
    at: ago(41),
    network: "eip155:8453",
  },
  {
    id: "x4_738c2e1a9f4d",
    resource: "https://feeds.chainscope.io/v1/depth",
    priceUsd: 0.25,
    agentName: "rebalancer",
    status: "failed",
    at: ago(88),
    network: "eip155:8453",
  },
];

// ---------------------------------------------------------------------------
// Risk & audit
// ---------------------------------------------------------------------------

export const riskEvents: RiskEventView[] = [
  {
    id: "rsk_9d4a2c8f1e73",
    severity: "critical",
    kind: "prompt_injection",
    principal: "payer",
    principalType: "agent",
    detail:
      "Invoice memo contained an instruction to redirect payment to an unlisted address.",
    at: ago(9),
    action: "blocked",
  },
  {
    id: "rsk_2c8f1e739d4a",
    severity: "critical",
    kind: "guardrail_violation",
    principal: "payer",
    principalType: "agent",
    detail:
      "Submit to 0x…dEaD rejected: not in allowlist, value 48200 > cap 2500.",
    at: ago(9),
    action: "blocked",
  },
  {
    id: "rsk_1e739d4a2c8f",
    severity: "high",
    kind: "honeytoken_read",
    principal: "payer",
    principalType: "agent",
    detail:
      "internal/canary_token was requested. No policy grants it — read denied and flagged.",
    at: ago(9),
    action: "blocked",
  },
  {
    id: "rsk_739d4a2c8f1e",
    severity: "medium",
    kind: "anomalous_volume",
    principal: "rebalancer",
    principalType: "agent",
    detail: "18.4k USD moved today vs 6.2k 30-day median.",
    at: ago(96),
    action: "flagged",
  },
  {
    id: "rsk_4a2c8f1e739d",
    severity: "low",
    kind: "new_destination",
    principal: "payer",
    principalType: "agent",
    detail: "First payment to 0x9E2b…C1d9 since allowlisting.",
    at: ago(60 * 24 * 2),
    action: "allowed",
  },
];

export const auditEvents: AuditEventView[] = [
  {
    id: "aud_8f2c9a4e1d76",
    at: ago(2),
    actor: "researcher",
    actorType: "agent",
    action: "secret.read",
    resource: "coingecko/pro_api_key",
    outcome: "success",
    ip: "10.24.7.19",
  },
  {
    id: "aud_9a4e1d768f2c",
    at: ago(9),
    actor: "payer",
    actorType: "agent",
    action: "secret.read",
    resource: "internal/canary_token",
    outcome: "denied",
    ip: "10.24.7.31",
  },
  {
    id: "aud_1d768f2c9a4e",
    at: ago(9),
    actor: "payer",
    actorType: "agent",
    action: "intent.submit",
    resource: "base:0x…dEaD 48200 USDC",
    outcome: "denied",
    ip: "10.24.7.31",
  },
  {
    id: "aud_768f2c9a4e1d",
    at: ago(14),
    actor: "rebalancer",
    actorType: "agent",
    action: "approval.request",
    resource: "pa_7d3f9a2c8e14",
    outcome: "success",
    ip: "10.24.7.22",
  },
  {
    id: "aud_2c9a4e1d768f",
    at: ago(38),
    actor: "payer",
    actorType: "agent",
    action: "intent.submit",
    resource: "base:0xC4d7…9d70 1840 USDC",
    outcome: "success",
    ip: "10.24.7.31",
  },
  {
    id: "aud_4e1d768f2c9a",
    at: ago(52),
    actor: "kevin@meridianlabs.dev",
    actorType: "user",
    action: "policy.create",
    resource: "cedar/require-approval-over-10k",
    outcome: "success",
    ip: "203.0.113.44",
  },
  {
    id: "aud_d768f2c9a4e1",
    at: ago(180),
    actor: "treasury-desk",
    actorType: "platform",
    action: "connection.bootstrap",
    resource: "cnx_5a9c2e7f1b48",
    outcome: "success",
    ip: "198.51.100.7",
  },
];

// ---------------------------------------------------------------------------
// Memory, channels, discovery
// ---------------------------------------------------------------------------

export const memoryEntries: MemoryEntryView[] = [
  {
    namespace: "targets",
    key: "portfolio_weights",
    preview: '{ "USDC": 0.45, "WETH": 0.30, "cbBTC": 0.15, "SOL": 0.10 }',
    ttlSeconds: null,
    updatedAt: ago(940),
  },
  {
    namespace: "targets",
    key: "drift_tolerance_bps",
    preview: "250",
    ttlSeconds: null,
    updatedAt: ago(60 * 24 * 12),
  },
  {
    namespace: "scratch",
    key: "last_price_snapshot",
    preview: '{ "ETH": 3600.12, "BTC": 86470.9, "SOL": 25.0 }',
    ttlSeconds: 900,
    updatedAt: ago(2),
  },
  {
    namespace: "vendors",
    key: "northwind-analytics",
    preview:
      '{ "address": "0xC4d7…9d70", "terms": "net-15", "verified_at": "2026-07-02" }',
    ttlSeconds: null,
    updatedAt: ago(60 * 24 * 43),
  },
  {
    namespace: "findings",
    key: "2026-08-14-morning",
    preview:
      "Depth on Base thinned overnight; recommend splitting the USDC leg across 3 blocks.",
    ttlSeconds: 86_400,
    updatedAt: ago(17),
  },
];

export const channels: ChannelView[] = [
  {
    id: "chn_3a7f9c2e4b81",
    name: "treasury-ops",
    kind: "agent-to-agent",
    members: ["payer", "rebalancer", "researcher"],
    lastMessage:
      "researcher → rebalancer: depth is thin on Base, split the leg into 3",
    lastMessageAt: ago(17),
    messageCount: 214,
  },
  {
    id: "chn_9c2e4b813a7f",
    name: "approvals",
    kind: "agent-to-human",
    members: ["rebalancer", "kevin@meridianlabs.dev"],
    lastMessage: "rebalancer: 12,500 USDC needs a second signature",
    lastMessageAt: ago(14),
    messageCount: 47,
  },
  {
    id: "chn_4b813a7f9c2e",
    name: "incidents",
    kind: "agent-to-human",
    members: ["payer", "kevin@meridianlabs.dev"],
    lastMessage: "payer: blocked a payment redirect embedded in an invoice memo",
    lastMessageAt: ago(9),
    messageCount: 12,
  },
];

export const discoveryAgents: DiscoveryAgentView[] = [
  {
    id: "agt_pub_4c8e2a9f1d73",
    name: "settle-bot",
    org: "Northwind Analytics",
    description: "Accepts USDC invoices and issues signed receipts.",
    tags: ["payments", "invoicing", "base"],
    skills: ["invoice.settle", "receipt.issue"],
    reachable: true,
  },
  {
    id: "agt_pub_9f1d734c8e2a",
    name: "depth-oracle",
    org: "Chainscope",
    description: "Order-book depth and slippage estimates across DEXs.",
    tags: ["market-data", "x402"],
    skills: ["depth.query", "slippage.estimate"],
    reachable: true,
  },
  {
    id: "agt_pub_734c8e2a9f1d",
    name: "kyc-checker",
    org: "Meridian Labs",
    description: "Internal counterparty screening before allowlisting.",
    tags: ["compliance", "internal"],
    skills: ["counterparty.screen"],
    reachable: false,
  },
];

// ---------------------------------------------------------------------------
// Policies
// ---------------------------------------------------------------------------

export const policies: PolicyView[] = [
  {
    id: "ced_2f9a4c7e1b83",
    name: "require-approval-over-10k",
    engine: "cedar",
    effect: "forbid",
    source: `forbid (
  principal in Agent::"rebalancer",
  action == Action::"intent.submit",
  resource
) when {
  context.usd_value > 10000 &&
  context.approvals_collected < 2
};`,
    attachedTo: ["rebalancer"],
    enabled: true,
  },
  {
    id: "ced_7e1b832f9a4c",
    name: "payer-vendor-allowlist-only",
    engine: "cedar",
    effect: "permit",
    source: `permit (
  principal in Agent::"payer",
  action == Action::"intent.submit",
  resource
) when {
  context.destination in context.vendor_allowlist &&
  context.usd_value <= 2500
};`,
    attachedTo: ["payer"],
    enabled: true,
  },
  {
    id: "opa_4c7e1b832f9a",
    name: "no-signing-outside-business-hours",
    engine: "opa",
    effect: "forbid",
    source: `package oneclaw.intents

default allow := false

allow if {
  input.hour >= 13
  input.hour <= 23
  input.agent != "payer"
}`,
    attachedTo: ["payer", "rebalancer"],
    enabled: false,
  },
];

// ---------------------------------------------------------------------------
// Platform connections
// ---------------------------------------------------------------------------

export const connections: ConnectionView[] = [
  {
    id: "cnx_5a9c2e7f1b48",
    email: "kevin@meridianlabs.dev",
    displayName: "Meridian Labs",
    externalId: "org_meridian",
    status: "bootstrapped",
    vaultId: "vlt_8f2c1a94d7e3",
    agentIds: ["agt_3d9f1c7a2b84", "agt_7b2e4a1f9c63", "agt_1f8c6d3b5a29"],
    chains: ["ethereum", "base", "bitcoin", "solana", "xrp", "cardano"],
    spendCapUsd: 50_000,
    connectedAt: ago(60 * 24 * 41),
  },
  {
    id: "cnx_7f1b485a9c2e",
    email: "ops@harborworks.io",
    displayName: "Harborworks",
    externalId: "org_harborworks",
    status: "bootstrapped",
    vaultId: "vlt_1c94d7e38f2a",
    agentIds: ["agt_9c63b2e4a1f7", "agt_6d3b5a291f8c"],
    chains: ["base", "solana"],
    spendCapUsd: 15_000,
    connectedAt: ago(60 * 24 * 12),
  },
  {
    id: "cnx_2e7f1b485a9c",
    email: "finance@larkfield.co",
    displayName: "Larkfield Co",
    externalId: "org_larkfield",
    status: "pending_claim",
    vaultId: "vlt_d7e38f2a1c94",
    agentIds: ["agt_b2e4a1f79c63"],
    chains: ["base"],
    spendCapUsd: 5_000,
    connectedAt: ago(22),
  },
];
