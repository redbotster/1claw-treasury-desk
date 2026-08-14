/**
 * View models.
 *
 * The pages render these rather than raw SDK response types. Fetchers map the
 * API into them, which keeps the UI stable when a response shape gains fields
 * and lets fixtures and live data share exactly one type.
 */

export type Chain =
  | "ethereum"
  | "base"
  | "bitcoin"
  | "solana"
  | "xrp"
  | "cardano"
  | "tron";

export interface WalletView {
  chain: Chain;
  address: string;
  balance: string;
  symbol: string;
  usd: number;
  active: boolean;
}

export interface TokenBalanceView {
  symbol: string;
  amount: string;
  usd: number;
  chain: Chain;
}

export interface PortfolioView {
  wallets: WalletView[];
  tokens: TokenBalanceView[];
  totalUsd: number;
}

export interface SecretView {
  key: string;
  version: number;
  updatedAt: string;
  rotatesInDays: number | null;
  /** Which agents hold a grant on this path. */
  readableBy: string[];
  description: string;
}

export interface VaultView {
  id: string;
  name: string;
  description: string;
  secretCount: number;
  cmek: boolean;
  mpc: boolean;
}

export interface GuardrailView {
  maxValue: string;
  dailyLimit: string;
  allowlist: string[];
  allowedChains: Chain[];
  knownTokensOnly: boolean;
  tokenAllowlist: string[];
}

export interface AgentView {
  id: string;
  name: string;
  role: string;
  description: string;
  active: boolean;
  intentsEnabled: boolean;
  shroudEnabled: boolean;
  tokenTtlSeconds: number;
  scopes: string[];
  guardrails: GuardrailView;
  evmAddress: string;
  signingKeyChains: Chain[];
  lastSeen: string;
  spentTodayUsd: number;
}

export interface TransactionView {
  id: string;
  agentId: string;
  agentName: string;
  chain: Chain;
  to: string;
  value: string;
  symbol: string;
  usd: number;
  status: "confirmed" | "pending" | "simulated" | "blocked" | "awaiting_approval";
  hash?: string;
  memo: string;
  createdAt: string;
  /** Set when a guardrail or policy stopped the transaction. */
  blockedReason?: string;
}

export interface ApprovalView {
  id: string;
  summary: string;
  agentName: string;
  chain: Chain;
  to: string;
  usd: number;
  requiredSignatures: number;
  collectedSignatures: number;
  status: "pending" | "approved" | "executed" | "cancelled";
  triggeredBy: string;
  createdAt: string;
  expiresAt: string;
}

export interface AutomationView {
  id: string;
  name: string;
  agentName: string;
  trigger: "cron" | "webhook" | "event" | "manual";
  schedule: string;
  lastRun: string;
  lastStatus: "success" | "failed" | "running" | "never";
  runsToday: number;
  enabled: boolean;
  description: string;
}

export interface RuntimeView {
  id: string;
  name: string;
  agentName: string;
  slug: string;
  status: "running" | "stopped" | "starting" | "crashed";
  image: string;
  exposeHttp: boolean;
  idleTimeoutSecs: number;
  uptime: string;
  lastDeploy: string;
}

export interface CardView {
  id: string;
  kind: "prepaid" | "gift_card";
  last4: string;
  brand: string;
  balanceUsd: number;
  loadedUsd: number;
  status: "active" | "voided" | "pending";
  agentName: string;
  createdAt: string;
}

export interface RiskEventView {
  id: string;
  severity: "critical" | "high" | "medium" | "low";
  kind: string;
  principal: string;
  principalType: "agent" | "user" | "platform";
  detail: string;
  at: string;
  action: "blocked" | "flagged" | "allowed";
}

export interface AuditEventView {
  id: string;
  at: string;
  actor: string;
  actorType: "agent" | "user" | "platform" | "system";
  action: string;
  resource: string;
  outcome: "success" | "denied" | "error";
  ip: string;
}

export interface MemoryEntryView {
  namespace: string;
  key: string;
  preview: string;
  ttlSeconds: number | null;
  updatedAt: string;
}

export interface ChannelView {
  id: string;
  name: string;
  kind: string;
  members: string[];
  lastMessage: string;
  lastMessageAt: string;
  messageCount: number;
}

export interface ConnectionView {
  id: string;
  email: string;
  displayName: string;
  externalId: string;
  status: "bootstrapped" | "pending_claim" | "disconnected";
  vaultId: string;
  agentIds: string[];
  chains: Chain[];
  spendCapUsd: number;
  connectedAt: string;
}

export interface PolicyView {
  id: string;
  name: string;
  engine: "cedar" | "opa";
  effect: "permit" | "forbid";
  source: string;
  attachedTo: string[];
  enabled: boolean;
}

export interface X402CallView {
  id: string;
  resource: string;
  priceUsd: number;
  agentName: string;
  status: "paid" | "failed" | "cached";
  at: string;
  network: string;
}

export interface DiscoveryAgentView {
  id: string;
  name: string;
  org: string;
  description: string;
  tags: string[];
  skills: string[];
  reachable: boolean;
}
