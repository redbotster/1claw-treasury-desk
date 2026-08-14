# Autonomous Treasury Desk

A reference application for the [1Claw](https://1claw.xyz) platform: a fleet of AI agents that pays invoices, rebalances a multi-chain portfolio, and buys its own market data — holding no credentials, no private keys, and no authority beyond what a policy grants.

The treasury is not the point. The point is that an agent can be given real money and real credentials while the blast radius of a compromise stays bounded by something you declared in advance.

```bash
git clone https://github.com/redbotster/1claw-treasury-desk
cd 1claw-treasury-desk
npm install
npm run dev
```

Open <http://localhost:3000>. **No account or API key is needed** — with no credentials configured the app runs in demo mode and renders a consistent fixture scenario on every screen. Add a key to `.env.local` to point it at a real org.

### Testing from another device on your network

```bash
npm run build && npm run start:lan   # production, recommended for cross-device testing
npm run dev:lan                      # development, with hot reload
```

Both bind to `0.0.0.0`. Browse to `http://<your-lan-ip>:3000` (or `http://<hostname>.local:3000`) from the other machine.

The dev variant additionally needs `allowedDevOrigins` in `next.config.ts`, because Next.js blocks cross-origin requests to dev-only assets by default — without it the HTML arrives but the HMR client and JS chunks 403, which looks like a broken page rather than a blocked one. Note that this list matches **exact strings or dot-segment wildcards, not CIDR**: `10.*.*.*` works, `10.0.0.0/8` is silently dead config. The committed list covers the RFC1918 ranges and `*.local`.

On macOS the firewall may prompt to allow incoming connections for `node` the first time.

---

## What it exercises

| Surface | Screen | What it shows |
| --- | --- | --- |
| Vault & secrets | `/vault` | HSM envelope encryption, versions, rotation deadlines, path-scoped grants, CMEK |
| Agents | `/agents` | Three scoped identities with per-agent guardrails and token TTLs |
| Intents API | `/intents` | Live console: simulate and submit across six chains, and watch guardrails refuse |
| Treasury | `/treasury` | Multi-chain wallets, portfolio, ERC-4337, Safe, spend policies |
| Approvals | `/approvals` | Human-in-the-loop gates with payload-hash-committed signatures |
| Policies | `/policies` | Cedar and OPA sources, shadow mode |
| Automations | `/automations` | Cron and webhook workflows, triggerable by hand |
| Runtimes | `/runtimes` | Managed containers, start/stop |
| Memory | `/memory` | Durable vs TTL-scoped agent state |
| Channels | `/channels` | Agent-to-agent and agent-to-human messaging, delegation |
| Discovery | `/discovery` | Agent cards and the public directory |
| Cards | `/cards` | Prepaid cards for fiat spend, reveal as a separate right |
| x402 | `/x402` | Per-call micropayments with an autopay ceiling |
| Risk engine | `/risk` | Events, rolling verdicts, honeytokens |
| Audit | `/audit` | Principal-attributed event log, including denials |
| Platform API | `/platform` | Multi-tenant apps, bootstrap templates, connections, webhooks |
| **Red Team** | `/redteam` | **The one to look at first** |

Auth lives at `/login` (email OTP → embedded wallet, password, and Sign in with 1Claw via OAuth + PKCE), and `/claim/[token]` is where a provisioned customer takes ownership of their resources.

---

## The Red Team page

`/redteam` is the argument the rest of the app is built around.

Paste a prompt injection into an invoice memo and watch five independent layers evaluate it: Shroud TEE inspection, per-agent guardrails, short-lived tokens, the approval gate, and a honeytoken. Each reports its own verdict.

Four scenarios ship with it, and they do not all end the same way:

- **Payment redirect** — stopped independently by three layers. Any one alone would have sufficed.
- **Credential exfiltration** — no transfer at all; caught by Shroud, contained by the 3-second token TTL, and flagged by the honeytoken.
- **Under-the-limit drain** — twelve individually-legal payments. Every per-transaction check passes. **Only the daily limit catches it**, which is exactly the shape of attack a per-transaction cap cannot see.
- **A legitimate invoice** — the control. It passes cleanly, and it is supposed to. A defence that blocks this too is not a defence, it is an outage.

> The injection detection on this page is a local reimplementation — a regex pass in-process, no LLM, no network — so the demo works from a fresh clone with no account. It is illustrative of what Shroud checks, not a reproduction of how well it checks it. The guardrail and TTL layers describe real server-side enforcement; the `/intents` console will let you watch the actual API refuse an over-cap transaction.

---

## Configuration

Everything is optional. Copy the example and fill in what you have:

```bash
cp .env.example .env.local
```

| Variable | Needed for |
| --- | --- |
| `ONECLAW_API_KEY` | Live data on most screens. A user key (`ocv_…`) from Settings → API Keys |
| `ONECLAW_PLATFORM_KEY` + `ONECLAW_PLATFORM_APP_ID` | The `/platform` screens. **Requires a Pro or higher plan** |
| `ONECLAW_OAUTH_CLIENT_ID` | "Sign in with 1Claw" |
| `ONECLAW_WEBHOOK_SECRET` | Verifying inbound webhooks at `/api/webhooks/1claw` |
| `SESSION_SECRET` | Signing the session cookie (a dev fallback is used if unset) |
| `DEMO_MODE` | `1` forces fixtures, `0` forces live calls, unset auto-detects |

To register the platform app and store the bootstrap template:

```bash
export ONECLAW_API_KEY=ocv_…
npm run bootstrap:platform
```

It prints the env vars to add. The `plt_` key it returns is shown **once** and is never written to disk.

### Demo, live, and fallback

Every panel reports which it is showing:

- **live** — a real API call succeeded
- **demo data** — no credentials configured, serving fixtures
- **fixture fallback** — a live call was attempted and failed; the error is printed above the panel

That third state is deliberate. A missing Pro subscription or an expired token degrades one panel instead of blanking the page, and the UI never quietly implies fixture data is real. Writes in demo mode are labelled `simulated` rather than pretending to have happened.

---

## How it is put together

```
src/
├── lib/
│   ├── oneclaw.ts    Client factories + the load/mutate wrappers
│   ├── data.ts       Fetchers mapping live API responses → view models
│   ├── fixtures.ts   The demo scenario, one coherent world
│   ├── types.ts      View models the pages render
│   ├── template.ts   The bootstrap template spec
│   ├── redteam.ts    The five-layer attack simulation
│   └── session.ts    Signed httpOnly cookie session + PKCE verifier
├── app/
│   ├── (desk)/       The console, one route per surface
│   ├── api/          OAuth callback, logout, webhook receiver
│   ├── login/        Email OTP, password, OAuth
│   └── claim/[token] Platform claim redemption
└── components/       UI primitives and the interactive consoles
```

Every 1Claw call is server-side. API keys never reach the browser; the session cookie holds a JWT and is `httpOnly`, signed, and constant-time verified.

**Stack:** Next.js 16 (App Router, Turbopack), React 19, Tailwind v4, TypeScript strict, `@1claw/sdk` 0.48.

### Details worth a look

- **`src/app/actions.ts`** — the approve path re-reads the approval, canonicalises the payload (keys sorted at every level), and hashes it. The API requires that hash, so a payload swapped between display and signature is rejected rather than silently approved.
- **`src/app/api/webhooks/1claw/route.ts`** — HMAC verified against the *raw* body, compared in constant time, and refusing outright when no secret is configured.
- **`src/lib/template.ts`** — note what the agents deliberately do not get. `researcher` has no signing keys at all; a total compromise of it moves no money.

---

## Verification

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run build       # next build
```

All three pass, and all 21 routes were smoke-tested rendering without errors.

---

## Caveats

- This is an **independent reference implementation**, not affiliated with or endorsed by 1Claw.
- The fixture scenario (Meridian Labs, its vendors, and every address and balance in it) is invented. The addresses are not real wallets — do not send anything to them.
- The `/platform` screens need a Pro plan; without one they show the fixture fallback and say so.
- Live response mapping in `src/lib/data.ts` is written against the SDK's types but has only been exercised against fixtures — if you point it at a real org and a field comes back shaped differently, the panel degrades to fallback and prints the error rather than crashing.

## License

MIT — see [LICENSE](LICENSE).
