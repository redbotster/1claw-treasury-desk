import "server-only";

/**
 * The bootstrap template.
 *
 * This is the heart of the Platform API integration: one declarative spec that
 * says what every new customer of the desk gets. `POST /v1/platform/apps/{id}/
 * templates` stores it; `POST /v1/platform/connections/{id}/bootstrap` applies
 * it and hands back a claim URL.
 *
 * Note what the agents do *not* get. `payer` has no exchange keys and a $2,500
 * ceiling. `researcher` has no signing keys at all — it cannot move money even
 * if it is fully compromised. That asymmetry is the point: the blast radius of
 * a prompt injection is bounded by the template, not by the agent's good
 * behaviour at runtime.
 */
export const TREASURY_DESK_TEMPLATE = {
  name: "treasury-desk-v1",
  description:
    "Vault, three scoped agents, multi-chain signing keys, guardrails, and the nightly rebalance automation.",
  spec: {
    vault: {
      name: "treasury-ops",
      description: "Operating credentials for the autonomous treasury desk",
    },

    agents: [
      {
        name: "payer",
        description: "Settles vendor invoices in USDC.",
        auth_method: "api_key",
        scopes: ["secrets:read", "intents:submit", "memory:write"],
        intents_api_enabled: true,
        shroud_enabled: true,
        // Three seconds. Long enough to sign one transaction, far too short to
        // be useful to anything that exfiltrates the token.
        token_ttl_seconds: 3,
        tx_max_value: "2500",
        tx_daily_limit: "10000",
        tx_allowed_chains: ["ethereum", "base"],
        tx_known_tokens_only: true,
        tx_token_allowlist: ["USDC", "USDT"],
      },
      {
        name: "rebalancer",
        description: "Maintains target portfolio weights across chains.",
        auth_method: "api_key",
        scopes: ["secrets:read", "intents:submit", "intents:simulate"],
        intents_api_enabled: true,
        shroud_enabled: true,
        token_ttl_seconds: 30,
        tx_max_value: "10000",
        tx_daily_limit: "50000",
        tx_allowed_chains: ["ethereum", "base", "solana"],
        tx_known_tokens_only: true,
        tx_token_allowlist: ["USDC", "WETH", "cbBTC", "SOL"],
      },
      {
        name: "researcher",
        description: "Reads market data, writes findings. No signing keys.",
        auth_method: "api_key",
        scopes: ["secrets:read", "memory:read", "memory:write"],
        intents_api_enabled: false,
        shroud_enabled: true,
        token_ttl_seconds: 300,
      },
    ],

    // Path-scoped grants. `payer` can read the Stripe key but not the exchange
    // credentials; `researcher` can read neither.
    policies: [
      {
        agent: "payer",
        permissions: ["read"],
        secret_path_pattern: "stripe/*",
      },
      {
        agent: "payer",
        permissions: ["read"],
        secret_path_pattern: "slack/*",
      },
      {
        agent: "rebalancer",
        permissions: ["read"],
        secret_path_pattern: "kraken/*",
      },
      {
        agent: "rebalancer",
        permissions: ["read"],
        secret_path_pattern: "tenderly/*",
      },
      {
        agent: "researcher",
        permissions: ["read"],
        secret_path_pattern: "coingecko/*",
      },
      {
        agent: "researcher",
        permissions: ["read"],
        secret_path_pattern: "postgres/*",
      },
    ],

    signing_keys: [
      { agent: "payer", chains: ["ethereum", "base"] },
      { agent: "rebalancer", chains: ["ethereum", "base", "solana"] },
    ],

    automations: [
      {
        name: "nightly-rebalance",
        agent: "rebalancer",
        trigger_type: "cron",
        cron_expr: "0 2 * * *",
        timezone: "America/New_York",
        workflow_spec: {
          steps: [
            { action: "memory.get", namespace: "targets", key: "portfolio_weights" },
            { action: "portfolio.read" },
            { action: "intents.simulate", on_failure: "abort" },
            { action: "intents.submit", require_approval_over_usd: 10000 },
            { action: "memory.put", namespace: "runs", key: "{{run_id}}" },
          ],
        },
      },
      {
        name: "invoice-received",
        agent: "payer",
        trigger_type: "webhook",
        workflow_spec: {
          steps: [
            { action: "shroud.inspect", input: "{{payload.memo}}", on_threat: "abort" },
            { action: "secrets.get", key: "stripe/live_secret_key" },
            { action: "intents.submit", require_approval_over_usd: 2500 },
          ],
        },
      },
    ],

    runtimes: [
      {
        name: "rebalancer-worker",
        agent: "rebalancer",
        preset: "node22",
        idle_timeout_secs: 900,
        expose_http: false,
      },
    ],
  },
} as const;
