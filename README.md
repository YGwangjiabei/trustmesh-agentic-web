# TrustMesh — Open Agentic Web Studio & Peer Trust Runtime

> Publish portable multi-agent networks, audit **Worldwide Agentic Web MVP Profile 0.3** conformance, and compose peer agent sites behind an explicit consent gate and a default-deny `sly_data` firewall — all inside a normal browser tab.

**Zero build step · zero npm dependencies · pure ES Modules + HTML5 + CSS3 · MIT License**

`TrustMesh` is two things in one static bundle:

1. **An opinionated studio** (Live Agentic Studio, Spec Conformance Validator, Network & Manifest Inspector) that demonstrates every interoperability requirement of the Worldwide Agentic Web MVP Profile 0.3.
2. **A reusable browser SDK** (`runtime/agentic-runtime.js`) that any website can import to validate, run, consent-gate, filter and audit portable agent networks.

---

## Table of contents

- [Highlights](#highlights)
- [Quick start](#quick-start)
- [What is inside](#what-is-inside)
- [The three live scenarios](#the-three-live-scenarios)
- [Architecture](#architecture)
- [Worldwide Agentic Web MVP Profile 0.3 compliance](#worldwide-agentic-web-mvp-profile-03-compliance)
- [Inference: Zero-Key Demo and BYOK](#inference-zero-key-demo-and-byok)
- [Security and privacy model](#security-and-privacy-model)
- [Reuse the runtime on any website (5-line embed)](#reuse-the-runtime-on-any-website-5-line-embed)
- [Runtime SDK reference](#runtime-sdk-reference)
- [Peer federation protocol](#peer-federation-protocol)
- [Conformance validator and scoring](#conformance-validator-and-scoring)
- [Deploy to GitHub Pages, Vercel or Cloudflare Pages](#deploy-to-github-pages-vercel-or-cloudflare-pages)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Highlights

- **Portable, data-only networks.** `trustmesh-coordinator` (caller site) and `peer-grant-advisor` (peer site) follow the Neuro SAN agent-network data model, published as fully resolved JSON with no includes, environment substitutions or executable code.
- **Real peer federation.** After an explicit **Peer Trust & Consent Gate** the runtime fetches the peer manifest (exact-name lookup), validates the resolved network, filters private context and runs the peer's agents locally in the caller's browser on the caller's router.
- **Red-shield `sly_data` firewall.** Private context is deny-by-default. Only `session_locale` and `budget_tier` may cross a peer boundary; fields such as `api_key`, `user_email` and `payment_token` are blocked even if allowlisted, never included in the peer payload, and masked in logs.
- **Runtime-owned Site Actions.** `add_workspace_card` and `update_comparison_row` are `write` actions that show the exact destination and arguments in a **Site Action Confirmation** modal before execution; `export_audit_report` is a `read` action that runs directly. Handlers receive the reviewed payload unchanged.
- **Zero-Key Demo Engine.** A deterministic, multi-step orchestration engine with realistic async pacing that exercises the *real* consent gate, *real* peer fetch, *real* validation, *real* firewall filtering and *real* Site Action pipeline — no API key required. It emits a complete trace: `mesh_orchestrator → trust_auditor → [Peer Consent Modal] → peer fetch → validation → sly_data firewall → grant_advisor → eligibility_checker → deal_planner → [Site Action Confirmations] → live workspace board`.
- **BYOK LLM mode.** Switch to any OpenAI-compatible `/chat/completions` router (presets for **DeepSeek**, **Mozilla Otari**, **OpenAI**, **OpenRouter**, plus a custom endpoint). Errors and non-JSON replies are handled explicitly; failures stop the run (fail-closed) instead of fabricating results.
- **Community validator.** Check this site's manifest and networks, paste any manifest or network JSON, or audit any public agentic site URL. Get a 0–100 score gauge, a per-check Pass / Warn / Fail report, and a one-click Markdown report export.
- **Inspector.** Raw published JSON with syntax highlighting, a delegation/capability matrix, Site Action effect table and `sly_data` boundary table.

---

## Quick start

No install, no build. Serve the folder with any static file server:

```bash
cd agentic-web-mvp
python -m http.server 8080
```

Then open **<http://localhost:8080/>**.

> **Why not double-click `index.html`?** Browsers block `fetch()` for `file://` URLs, so `agent-manifest.json` and the network definitions cannot be loaded. Any HTTP server works (`python -m http.server`, `npx serve`, `php -S localhost:8080`, VS Code Live Server, or a deployed static host).

Optional: expose CORS headers on public agent artifacts when other sites load TrustMesh as a peer. GitHub Pages sends `Access-Control-Allow-Origin: *` on static files by default. For Vercel / Cloudflare Pages see [Deploy](#deploy-to-github-pages-vercel-or-cloudflare-pages).

---

## What is inside

```text
agentic-web-mvp/
├── index.html                     # Studio shell, inline SVG topology, drawer, modal roots
├── styles.css                     # Dark glassmorphism design system (responsive, reduced-motion aware)
├── app.js                         # Studio application (ES Module)
├── agent-manifest.json            # Public site manifest (spec_version 0.3, 2 networks, peer_policy, inference)
├── networks/
│   ├── trustmesh-coordinator.json # Caller network: mesh_orchestrator, trust_auditor, deal_planner + 3 Site Actions
│   └── peer-grant-advisor.json    # Peer network: grant_advisor, eligibility_checker (illustrative demo catalog)
├── runtime/
│   └── agentic-runtime.js         # Reusable, dependency-free browser runtime SDK
├── README.md
└── LICENSE                        # MIT
```

### Studio workspaces

| Tab | What it does |
| --- | --- |
| **01 · Live Agentic Studio** | Three-column workspace: Agent Session chat with one-click scenarios → Multi-Agent Topology graph + Live Execution Trace → Live Interactive Workspace Board (cards + comparison rows, JSON export, audit export, clear). |
| **02 · Spec Conformance Validator** | Validates this site's published bundle, pasted manifest/network JSON, or any remote site / network URL. Score gauge, verdict, per-check diagnostics, Markdown export. |
| **03 · Network & Manifest Inspector** | Raw JSON of `agent-manifest.json` and both network definitions, plus delegation, Site Action and `sly_data` permission matrices. |

### Modals and controls

- **Peer Trust & Consent Gate** — destination origin, network URL, compliance score (same-origin peers are validated before the dialog; external peers are validated after approval to honor consent-before-contact), allowlisted vs. blocked `sly_data` fields (masked), delegated request preview, *Allow Once* / *Deny*, optional *Remember for this session*.
- **Site Action Confirmation** — action name, effect, destination origin, request ID, exact JSON arguments, *Reject* / *Approve & Execute*. Escape and backdrop click reject.
- **Configure LLM Router drawer** — provider presets, base URL, model, API key (show/hide), temperature, *Test connection*, *Save & Activate BYOK*, *Switch to Zero-Key Demo*, *Delete saved settings*.
- **Header** — brand, live `MVP Profile 0.3 Compliant` badge (with the real audit score), Zero-Key Demo / BYOK LLM toggle, router drawer, inspector shortcut.

---

## The three live scenarios

All three work immediately in **Zero-Key Demo** mode. In **BYOK LLM** mode the same runtime pipeline runs with real model calls (the LLM decides whether to use the peer and what to propose).

| # | Scenario | Runtime path | What to watch |
| --- | --- | --- | --- |
| 01 | **Peer Federation + Grant Match** | `mesh_orchestrator` → `trust_auditor` → **Consent Gate** → peer fetch → validation → **sly_data firewall** → `grant_advisor` → `eligibility_checker` → `deal_planner` → **Site Action confirmations** (`add_workspace_card`, 2 × `update_comparison_row`) | Topology nodes pulse and edges flow; trace shows the consent decision, validation score, red-shield filter and receipts; the workspace board fills only after you approve each write. |
| 02 | **sly_data Privacy Firewall Test** | Same peer flow with a deliberately sensitive session bundle (`session_locale`, `budget_tier`, `user_email`, `api_key`, `payment_token`) | Only two fields cross the boundary. The blocked list shows masked values and reasons. A privacy audit card + comparison row are proposed (2 confirmations). |
| 03 | **Agentic DOM Site Action** | `mesh_orchestrator` → `trust_auditor` (checks the Site Action catalog) → `deal_planner` → 2 cards + 1 comparison row, each confirmed | No peer contact; the Agents write structured cards and a row into the live DOM board only after each confirmation. Reject a write to see accurate reporting (`rejected by you`). |

Free-form chat works too: in Demo mode the engine infers the closest scenario from your text (mentions of privacy/keys/email → firewall test; workspace/card/plan/sprint → Site Actions; otherwise federation). Emails, `sk-…` keys, `tok_…` tokens and `locale=xx-XX` hints you type are picked up into the demo `sly_data` bundle — and still blocked by the firewall.

> **Demo data notice:** the grant catalog (Agentic Commons Micro-Grant, Open Web Launch Accelerator, Trust & Privacy Engineering Award) is **illustrative demo data**, not real programs or offers.

---

## Architecture

```text
┌──────────────────────────────────────────────────────────────────────────────────────┐
│  Browser tab (static hosting, HTTPS in production)                                    │
│                                                                                       │
│  ┌──────────────────────────── Caller origin ─────────────────────────────────────┐   │
│  │  index.html + app.js + styles.css                                              │   │
│  │  ┌─────────────────────────────────────────────────────────────────────────┐   │   │
│  │  │ AgenticRuntime (runtime/agentic-runtime.js)                             │   │   │
│  │  │  • validateManifest / validateNetwork / auditPublishedSite              │   │   │
│  │  │  • run(networkName)  ──  bounded orchestration loop                     │   │   │
│  │  │  • registerSiteAction + executeSiteAction (schema + confirmation)       │   │   │
│  │  │  • loadPeerNetwork: policy → consent → fetch → validate → sly_data       │   │   │
│  │  │    firewall → peer agents run locally                                   │   │   │
│  │  │  • inference adapters: Zero-Key Demo Engine │ BYOK /chat/completions    │   │   │
│  │  └───────────┬──────────────────────┬──────────────────────┬──────────────┘   │   │
│  │              │                      │                      │                  │   │
│  │   mesh_orchestrator        trust_auditor / deal_planner    Site Actions        │   │
│  │   (front agent)            (internal specialists)          add_workspace_card  │   │
│  │                                                            update_comparison_row│  │
│  │                                                            export_audit_report  │  │
│  │              │                      ▲                      │                  │   │
│  │              ▼                      │                      ▼                  │   │
│  │      ┌───────────────┐              │             Live Interactive           │   │
│  │      │ Consent Gate  │              │             Workspace Board (DOM)      │   │
│  │      │ (per contact) │              │                                        │   │
│  │      └───────┬───────┘              │                                        │   │
│  │              ▼                      │                                        │   │
│  │      ┌───────────────┐              │                                        │   │
│  │      │ sly_data      │  allowlist: session_locale, budget_tier               │   │
│  │      │ Firewall      │  blocked:   api_key, user_email, payment_token, …     │   │
│  │      └───────┬───────┘              │                                        │   │
│  └──────────────┼──────────────────────┼────────────────────────────────────────┘   │
│                 │  sanitized context only (fetch: credentials omitted, CORS)        │
│                 ▼                      │                                             │
│  ┌──────────────────────── Peer site (validated, runs in caller tab) ─────────────┐   │
│  │  agent-manifest.json ──exact name──▶ peer-grant-advisor network definition    │   │
│  │  grant_advisor (front) ──▶ eligibility_checker (specialist) ──▶ tool result   │   │
│  └───────────────────────────────────────────────────────────────────────────────┘   │
│                                                                                       │
│  LLM router (only when BYOK is active):  browser ──HTTPS + visitor key──▶ /chat/completions
│  Peer sites never receive the visitor's key; the peer inherits the caller's router.   │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

Key files:

- `agent-manifest.json` — `spec_version: "0.3"`, site metadata, default inference, `peer_policy`, and two `networks[]` entries (`name`, `front_agent`, `network_url`, `hocon`, `description`, `capabilities`, `peer_policy`, `links`, `sly_data`, `inference`).
- `networks/trustmesh-coordinator.json` — `metadata`, `links`, `sly_data` (`allow_cross_peer`, `blocked_sensitive_fields`, red-shield settings), `llm_config`, `site_actions[]` with JSON Schemas and `effect`, and `tools[]` (`mesh_orchestrator`, `trust_auditor`, `deal_planner`).
- `networks/peer-grant-advisor.json` — `metadata`, `links`, `sly_data` (`accepted_fields`, `never_accept`), `site_actions: []`, `tools[]` (`grant_advisor`, `eligibility_checker`).
- `runtime/agentic-runtime.js` — SDK (validators, loader, runtime class, demo engine, BYOK adapter).
- `app.js` — studio UI, DOM event handling, modal flows, validator UI, inspector, exports.

---

## Worldwide Agentic Web MVP Profile 0.3 compliance

### Tenet and capability mapping

| Profile requirement | How TrustMesh implements it | Where |
| --- | --- | --- |
| **Common multi-agent representation** (Neuro SAN data model, resolved data-only artifact) | Two networks publish `metadata` + `tools[]` with unique names, `function.description`, `function.parameters` JSON Schema, `instructions`, and `tools` reference lists. No includes, substitutions, environment variables or executable fields. | `networks/*.json`, `validateNetwork()` |
| **Invocation schemas** | Every agent exposes `function.parameters` (`type: "object"`); every Site Action declares a full input schema validated at runtime. | networks, `validateAgainstSchema()` |
| **Private-context rules** | Explicit `sly_data` policy with `default_policy: "deny"`, an allowlist, and a sensitive denylist. Peers declare `accepted_fields` and `never_accept`. Missing or permissive policies fail validation. | networks, `validateNetwork()`, `filterSlyDataForPeer()` |
| **Browser execution** | Entire agent loop, validation, tool dispatch, DOM updates and peer loading run in the browser as ES modules. No server runtime. | `runtime/agentic-runtime.js`, `app.js` |
| **Parse and validate before any model call** | Manifests and networks are validated on load, again before every peer agent runs, and on every run start. Malformed graphs, unresolved references, cycles, invalid front agents and unsafe `sly_data` policies are rejected. | `validateManifest()`, `validateNetwork()`, `loadPeerNetwork()` |
| **Run the agent loop, bounded** | Finite limits: 16 agent steps, 2 peer hops, 14 inferences, 120 s run time, 20 s fetch timeout, 35 s model request timeout. Budget overruns throw `BUDGET_EXCEEDED`. | `DEFAULT_LIMITS`, `_assertBudget()` |
| **Local site actions** | `registerSiteAction({ name, description, schema, effect, handler })`. `write` / `irreversible` actions require `onConfirmSiteAction`, showing destination + exact arguments. Without a confirmation handler, writes are refused (fail-closed). | `registerSiteAction()`, `executeSiteAction()` |
| **Report outcomes accurately** | Receipts carry request ID, origin, duration and result. A write handler that throws after starting is reported as `unknown`, never retried, and surfaced in the final message. Rejected writes are counted and reported. | `executeSiteAction()`, `_executeRun()` |
| **Peer reference and resolution** | Final path component = network name → peer's `agent-manifest.json` → exact `name` match → `hocon` / `network_url` resolved against the manifest URL. A `.json` URL is treated as a directly published resolved definition (co-bundled peer). No fuzzy matching. | `_resolvePeerRef()`, `_fetchPeerDefinition()` |
| **Consent before contact** | Interactive consent gate identifies the destination origin, purpose, requested vs. blocked fields, delegated request and compliance status. Consent is required per contact by default; optional session memory is an explicit checkbox choice. Redirects to a different origin trigger a fresh policy check and consent. | `_requestPeerConsent()`, `loadPeerNetwork()` |
| **Peer runs locally on caller router** | The peer network is instantiated in the caller runtime; BYOK calls use the caller's active router. Peer manifest `inference` is informational only. No visitor key is ever sent to the peer site. | `_runPeerStep()`, `_llmPeerAdvisor()` |
| **Private context at the peer** | The peer receives only the intersection of caller allowlist, peer accepted fields and non-sensitive names. Blocked fields stay in the caller tab and are masked in logs. Peer results never echo private context. | `filterSlyDataForPeer()` |
| **Pluggable inference / BYOK** | Zero-Key Demo Engine and BYOK OpenAI-compatible `/chat/completions` with DeepSeek, Mozilla Otari, OpenAI, OpenRouter and custom presets. Missing key/BYOK config stops calls with a clear error. Profiles are kept in `sessionStorage` and can be deleted. | `configureRouter()`, `_requestChat()`, drawer UI |
| **Credential handling** | The key lives only in memory + `sessionStorage`. It is attached only to the selected router's request. It is never placed in URLs, manifests, prompts, traces, action arguments or peer requests, and never included in `routerSummary()`. | `app.js`, `runtime` |
| **Fail closed** | Invalid manifest/network, denied consent, blocked origin, HTTP/CORS failure, timeout, non-JSON model output, budget overrun and missing confirmations all stop the affected step; failures are traced and reported, never shown as success. | throughout |
| **Observable execution** | Live trace with elapsed offsets, durations, agent/network labels, expandable JSON. Topology node/edge states. Trace omits keys and masks blocked values. | `_trace()`, trace panel |
| **Public files and CORS** | `agent-manifest.json` and `networks/*.json` are static, public, and referenced with relative URLs. Peer fetches use `credentials: "omit"` and rely on standard browser CORS. | repo root |
| **Optional coded-tool bundles / MCP** | Not used by the bundled networks. Networks with executable fields are rejected as non-portable. MCP descriptor objects (`{ url, tools }`) are recognized by the validator and counted with a note that visitor approval is required; MCP transport is not implemented. | `validateNetwork()` |

### MVP interoperability checks (spec §6)

| Check | Status in TrustMesh |
| --- | --- |
| Publish a manifest + multi-agent network from ordinary static hosting | ✅ `agent-manifest.json`, two networks, any static host |
| Load and run in a browser with the published default inference path | ✅ Zero-Key Demo Engine, no key or network needed |
| Demonstrate user-selected BYOK path | ✅ Router drawer → real `/chat/completions` calls |
| Call an internal agent and a grounded local site action | ✅ `trust_auditor` / `deal_planner` + three registered Site Actions |
| After approval, load an exact named network from a second origin and run it locally | ✅ External CORS peer URLs are supported (policy check + consent + validation + local execution). The bundled peer runs the same path same-origin. |
| Show that a second site never receives the user key and cannot change the router | ✅ Peer fetches omit credentials; peer inference metadata is informational; key is only attached to router requests |
| Show private context is absent at the peer unless explicitly allowed | ✅ Consent gate + firewall trace + masked blocked list + peer confirmation |
| Stop an invalid network, cycle, over-budget request, denied origin with visible errors | ✅ Validator + runtime fail-closed errors, trace, and chat/system notices |

### Interoperability with other agent sites

**TrustMesh as a peer (consumed by other sites):** publish `agent-manifest.json`, `networks/trustmesh-coordinator.json` and `networks/peer-grant-advisor.json` with CORS enabled. A caller resolves `https://your-host/` as a site base, requests a network by name (for example `…/peer-grant-advisor`), finds the exact manifest entry, fetches `network_url` / `hocon`, validates it, and runs it.

**TrustMesh calling an external peer:** external peers must serve CORS headers on their manifest and network artifacts. The coordinator manifest sets `allow_external_peer_with_consent: true`, so any HTTPS origin (or `http://localhost`) can be delegated to with a per-contact consent gate. Try it from the browser console:

```js
const rt = window.trustmeshRuntime;
const caller = rt.networks.get('trustmesh-coordinator').network;
const peer = await rt.loadPeerNetwork('https://peer.example/agents/transit', {
  callerNetwork: caller,
  callerNetworkName: 'trustmesh-coordinator',
  request: 'What transit options run after 22:00?',
  slyData: {
    session_locale: 'en-US',
    budget_tier: 'seed-stage',
    api_key: 'sk-demo-should-be-blocked',
    user_email: 'founder@trustmesh.demo',
  },
});
console.log(peer.name, peer.report.score, peer.slyPayload.passed, peer.slyPayload.blocked);
```

To make an external peer part of a normal run, add its URL to the calling agent's `tools` (for example `"https://peer.example/agents/transit"`), optionally list it under `peer_policy.allowed_peer_urls`, and point the orchestrator plan at it.

---

## Inference: Zero-Key Demo and BYOK

| Mode | What happens | Requirements |
| --- | --- | --- |
| **Zero-Key Demo** (default) | Deterministic in-browser orchestration with realistic step timing. Exercises consent, fetch, validation, firewall, Site Action confirmations and trace. No model requests. | None |
| **BYOK LLM** | Each agent step calls `POST {baseUrl}/chat/completions` with a strict JSON contract, guarded by `max_tokens`, a 35 s timeout, one automatic JSON-repair retry, and a fail-closed error path. | A key (except custom localhost routers), a CORS-enabled OpenAI-compatible router. |

| Preset | Base URL | Default model | Notes |
| --- | --- | --- | --- |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` | OpenAI-compatible chat completions. |
| Mozilla Otari | `https://api.otari.ai/api/v1` | `alibaba/qwen3.8-flash` | Hosted Otari; EU accounts can use `https://eu.api.otari.ai/api/v1`. |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` | Use a project key with a low spending limit. |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` | Pick any tool-capable chat model on your account. |
| Custom | `http://localhost:11434/v1` | `llama3.1` | Any OpenAI-compatible endpoint that allows browser CORS from this origin. API key optional. |

**Key handling**

- Saved in `sessionStorage` under `trustmesh.router.v1` for this tab only; cleared by **Delete saved settings** or closing the tab.
- Sent only in the `Authorization` header of requests to the router base URL you choose.
- Never placed in URLs, manifests, prompts, traces, Site Action arguments, exports or peer-site requests.
- The runtime emits only a key-free `routerSummary()` (`mode`, provider, model, base URL).
- The same-origin scripts on the page can read `sessionStorage`; deploy a restrictive CSP and minimize third-party scripts if you handle sensitive keys (as with any BYOK web app).

**Failure behaviour examples**

- `401` / `403` → `ROUTER_HTTP_401` “The API key was rejected — update it in Configure LLM Router.”
- Browser CORS / network error → `ROUTER_UNREACHABLE` with a CORS explanation.
- Non-JSON model reply → one repair request, then `MODEL_JSON_INVALID` and a fail-closed run.
- Peer model failure → the peer step is reported as failed; `deal_planner` does not fabricate matches or write rows.

---

## Security and privacy model

- **Published definitions are public by design.** Instructions, schemas and policies are readable like page source. Secrets belong behind Site Actions, authenticated MCP or a server.
- **Untrusted peer instructions.** Peer definitions and peer output are treated as untrusted data in LLM prompts (runtime guardrails are appended to every system prompt). Peer agents run with the shortest possible context: the sanitized fields only.
- **Deny-by-default `sly_data`.** Unknown fields are never forwarded. Field names matching sensitive patterns (`api_key`, `secret`, `token`, `password`, `email`, `credential`, `authorization`, `card`, `ssn`, …) are blocked even if allowlisted, and a network that allowlists them fails validation.
- **Masked logs.** Blocked values appear only as `•••••••• (N chars, masked)`. Trace JSON never contains blocked values. The demo bundle uses fake values.
- **Schema-validated, confirmed writes.** Arguments are validated against the action's JSON Schema before the modal and before execution. The handler receives the reviewed snapshot unchanged. Site Actions execute on the caller's origin only. Server-side authorization is still required for real side effects — browser confirmation complements, and never replaces, server checks.
- **No automatic retry of unknown writes.** A write handler that throws after starting is reported as `unknown` and never retried by the runtime.
- **Per-run trace, bounded memory.** The trace keeps at most 400 in-memory events in the runtime and 320 DOM rows; everything is tab-scoped and disappears on reload.
- **Consent memory is opt-in.** “Remember for this browser session” is unchecked by default. When checked, the decision is scoped to that peer URL for the current page session only.
- **Explicit destinations.** The consent card shows the origin and full URLs; a redirect to a different origin is re-evaluated as a new destination with its own policy check and consent card.

---

## Reuse the runtime on any website (5-line embed)

Copy `runtime/agentic-runtime.js` next to your page and add this module script:

```html
<script type="module">
  import { AgenticRuntime } from './runtime/agentic-runtime.js';
  const runtime = new AgenticRuntime({ onConfirmSiteAction: async (p) => confirm(`Run ${p.action.name} on ${p.origin}?\n${JSON.stringify(p.args)}`), onPeerConsent: async (req) => confirm(`Contact ${req.peer.origin}?`) });
  runtime.registerSiteAction({ name: 'add_to_cart', description: 'Adds a SKU to the cart', effect: 'write', schema: { type: 'object', properties: { sku: { type: 'string' }, qty: { type: 'integer', minimum: 1 } }, required: ['sku'], additionalProperties: false }, handler: ({ sku, qty = 1 }) => window.App.cart.add(sku, qty) });
  const site = await fetch('./agent-manifest.json').then((r) => r.json()); runtime.configureSite({ manifest: site, manifestUrl: new URL('./agent-manifest.json', location.href).href });
  runtime.on('trace', (e) => console.log(e.kind, e.title)); runtime.registerSiteAction({ name: 'get_restaurant_state', description: 'Reads menu and cart', effect: 'read', schema: { type: 'object', properties: {} }, handler: () => window.App.page.state() }); runtime.configureRouter({ mode: 'demo' });
</script>
```

The important five lines are: **import → create runtime with confirmation handlers → register your Site Actions → configure the published manifest → subscribe to trace events.** `validateManifest`, `validateNetwork`, `auditPublishedSite` and `loadPublishedSite` can be used entirely on their own (for example in a conformance checker or CI script).

---

## Runtime SDK reference

```js
import {
  AgenticRuntime, validateManifest, validateNetwork, auditPublishedSite, auditFromReport,
  loadPublishedSite, fetchJsonArtifact, validateAgainstSchema, filterSlyDataForPeer,
  getNetworkSlyAllowList, getNetworkSlyBlockList, isSensitiveFieldName, maskSensitiveValue,
  ROUTER_PRESETS, DEMO_SCENARIOS, PROFILE_VERSION, RUNTIME_NAME, RUNTIME_VERSION,
} from './runtime/agentic-runtime.js';
```

### Pure functions

| Function | Returns | Purpose |
| --- | --- | --- |
| `validateManifest(manifest)` | `{ target:'manifest', name, ok, score, grade, summary:{pass,warn,fail}, checks[] }` | Validates `spec_version`, site identity, default inference, each network entry (`name`, `front_agent`, `network_url`/`hocon`, description, capabilities, `peer_policy` incl. no relaxed consent and HTTPS), and scans for embedded credentials. |
| `validateNetwork(network, options?)` | `{ target:'network', name, ok, score, grade, summary, checks[] }` | Validates metadata, unique agents, front agent (incl. manifest consistency), function descriptions, JSON Schema parameters, instructions, unsupported executable fields, tool reference integrity (local / action / peer / MCP), static delegation cycles, reachability, `sly_data` default-deny/allowlist/denylist, Site Action `effect` and schemas. Options: `frontAgent`, `knownPeers`, `peerLinks`, `actionCatalog`, `name`, `sourceUrl`. |
| `auditPublishedSite({ manifest, manifestUrl, networks })` | `{ ok, score, grade, summary, checks[], sections[] }` | Runs the manifest and every network validator and aggregates them for the validator UI / reports. |
| `auditFromReport(report, { title, url })` | aggregated audit shape | Wraps a single report so the same UI/export path can render it. |
| `loadPublishedSite(manifestUrl, options?)` | `{ manifestUrl, requestedUrl, manifest, networks[] }` | Fetches the manifest and every declared network with `credentials: 'omit'` and a timeout. Per-network load errors are captured in `networks[].error`. |
| `fetchJsonArtifact(url, options?)` | `{ data, url, status, durationMs, bytes }` | Timeout-guarded GET + JSON parse with clear CORS/HTTP/parse error codes. |
| `validateAgainstSchema(schema, value)` | `{ valid, errors[] }` | JSON Schema subset: `type`, `properties`, `required`, `additionalProperties`, `enum`, `minLength`, `maxLength`, `minItems`, `maxItems`, `items`, `minimum`, `maximum`. |
| `filterSlyDataForPeer({ slyData, callerAllowList, callerDenyList, peerNetwork })` | `{ passed, blocked[], allowed[], allowList, callerDenyList, peerAcceptedFields, peerDeclared }` | Deny-by-default filtering. Block reasons: `sensitive_denylist`, `not_in_caller_allowlist`, `caller_denylist`, `peer_did_not_accept`. |
| `isSensitiveFieldName(field)`, `maskSensitiveValue(field, value)` | boolean / masked string | Shared red-shield helpers. |

### `new AgenticRuntime(options)`

| Option | Description |
| --- | --- |
| `siteBaseUrl` | Caller site base URL (manifest directory). Defaults to the current document. |
| `fetchImpl` | Optional fetch implementation (called with `globalThis` as `this`). |
| `onPeerConsent(request)` | **Required for peer contacts.** Return `true`, `{ approved, remember }` or `{ approved: false }`. Without it, peer loading fails closed with `PEER_CONSENT_REQUIRED`. |
| `onConfirmSiteAction(proposal)` | **Required for write / irreversible actions.** Return `true` or `{ approved }`. Without it, writes fail closed with `SITE_ACTION_CONFIRM_REQUIRED`. |
| `onEvent(type, detail)` | Optional wildcard listener (same as `runtime.on('*', fn)`). |
| `limits` | Overrides for `maxAgentInvocations` (16), `maxPeerHops` (2), `maxInferences` (14), `maxRunMs` (120000), `fetchTimeoutMs` (20000), `requestTimeoutMs` (35000). |

### Methods

| Method | Description |
| --- | --- |
| `configureSite({ manifest, manifestUrl })` | Attach the caller manifest; sets `siteBaseUrl` to the manifest directory. |
| `installNetwork(name, network, { url, frontAgent })` | Install a resolved network definition for `run()`. |
| `configureRouter({ mode: 'demo' \| 'byok', providerId, baseUrl, model, apiKey, temperature })` | Set the inference path. Throws `ROUTER_CONFIG_INVALID` for invalid config. |
| `routerSummary()` | Key-free `{ mode, providerId, providerName, model, baseUrl, temperature, label }`. |
| `testRouterConnection(config)` | Sends a tiny completion; returns `{ ok, reply, model, latencyMs }` or `{ ok:false, error, code }`. Does not change the active router. |
| `registerSiteAction({ name, description, schema, effect, handler })` | Registers a same-origin action. `effect` ∈ `read` \| `write` \| `irreversible`. Returns an unregister function. |
| `executeSiteAction(name, args, { run?, sourceAgent? })` | Validates args, confirms writes, runs the handler. Returns a receipt `{ ok, status: 'executed' \| 'rejected' \| 'failed' \| 'unknown', requestId, origin, … }`. Missing actions and invalid args throw. |
| `loadPeerNetwork(ref, { baseUrl, callerNetwork, callerNetworkName, callerAgent, request, slyData, purpose, run })` | Full peer pipeline. Resolves and returns `{ name, frontAgent, network, networkUrl, manifestUrl, entry, origin, report, slyPayload, consent }`. |
| `run(networkName, { request, slyData, scenario })` | Runs the network end-to-end. Resolves with `{ runId, ok, failed, mode, scenario, answer, plan, audit, peer, peerError, cards, rows, writes, steps, hops, durationMs }`. |
| `on(type, handler)` | Subscribe to `trace`, `message`, `typing`, `node`, `stats`, `run:start`, `run:end`, `router`, `site-action:registered` or `*`. Returns an unsubscribe function. |

### Events

| Event | Payload |
| --- | --- |
| `trace` | `{ seq, runId, ts, elapsedMs, hop, kind, level, agent, network, title, detail, data?, durationMs? }` — kinds: `run-start`, `run-end`, `agent-start`, `agent-end`, `delegation`, `policy`, `consent-request`, `consent-result`, `peer-fetch`, `peer-validate`, `sly-data-filter`, `peer-result`, `peer-cache`, `peer-redirect`, `inference`, `site-action-propose`, `site-action-confirm`, `site-action-result`, `error`. |
| `message` | `{ id, runId, at, role: 'agent' \| 'system', agent, network, content, bullets?, meta?, final? }` |
| `typing` | `{ agent, network, active, label }` |
| `node` | `{ runId, id, state: 'active' \| 'done' \| 'alert' \| 'denied', agent?, blocked?, allowed? }` — ids: `orchestrator`, `trust_auditor`, `consentGate`, `firewall`, `grant_advisor`, `eligibility_checker`, `deal_planner`, `workspace`. |
| `stats` | `{ runId, steps, hops }` |
| `run:start` / `run:end` | `{ runId, mode, scenario }` / `{ runId, failed, durationMs }` |
| `router` | `{ router: routerSummary() }` |

### Error codes

`RuntimeError.code` / `InferenceError.code` values include: `RUN_IN_PROGRESS`, `NETWORK_NOT_LOADED`, `BUDGET_EXCEEDED`, `PEER_REF_INVALID`, `PEER_POLICY_DENIED`, `PEER_CONSENT_REQUIRED`, `PEER_CONSENT_DENIED`, `PEER_FETCH_FAILED`, `PEER_FETCH_TIMEOUT`, `PEER_PARSE_FAILED`, `PEER_MANIFEST_INVALID`, `PEER_NETWORK_NOT_FOUND`, `PEER_VALIDATION_FAILED`, `SITE_ACTION_NOT_FOUND`, `SITE_ACTION_INVALID_ARGS`, `SITE_ACTION_CONFIRM_REQUIRED`, `ROUTER_CONFIG_INVALID`, `ROUTER_NOT_CONFIGURED`, `ROUTER_TIMEOUT`, `ROUTER_UNREACHABLE`, `ROUTER_HTTP_<status>`, `ROUTER_BAD_RESPONSE`, `ROUTER_EMPTY_RESPONSE`, `MODEL_JSON_INVALID`, `PEER_EMPTY_RESULT`, `ARTIFACT_HTTP_ERROR`, `ARTIFACT_INVALID_JSON`, `ARTIFACT_TIMEOUT`, `ARTIFACT_UNREACHABLE`.

---

## Peer federation protocol

1. **Reference** — the orchestrator names a peer ref from the network's `tools` (a URL, a relative `.json` definition, or a symbolic link mapped in `links`).
2. **Policy** — `_checkPeerPolicy` allows same-origin peers; rejects non-HTTPS remote peers (`PEER_POLICY_DENIED`); allows origins listed in `peer_policy.allowed_origins`, URLs in `allowed_peer_urls`, or any external peer when `allow_external_peer_with_consent` is `true` (with consent).
3. **Pre-consent validation for same-origin artifacts** — co-bundled definitions are not a third-party contact, so they are fetched and validated first to show a real compliance score in the consent gate.
4. **Consent** — the runtime calls `onPeerConsent(request)` with destination, purpose, requested fields, blocked fields (masked), request text, router label and compliance. Denial throws `PEER_CONSENT_DENIED` and **nothing is sent**. For external peers the consent card shows “pending validation” because no third-party request is made before approval.
5. **Fetch** — `agent-manifest.json` from the peer site base, exact-name network lookup (`PEER_NETWORK_NOT_FOUND` otherwise), then the resolved `hocon` / `network_url` definition. All requests use `credentials: 'omit'` and `Accept: application/json`.
6. **Redirects** — if the final URL has a different origin than the one consented to, policy is re-checked and a new consent card is presented for the new destination.
7. **Validation** — `validateNetwork` runs before execution; failures throw `PEER_VALIDATION_FAILED` and the reason is traced.
8. **sly_data firewall** — allowlisted caller fields ∩ peer-accepted fields ∩ non-sensitive names. Everything else is blocked and masked; the trace records allowed/blocked fields without values.
9. **Local execution** — the peer front agent and its internal specialist run in the caller runtime under the caller's router and budgets.
10. **Return** — structured output returns through the normal tool-result path; private context is not echoed back.

Session consent reuse only happens when the visitor explicitly checked **Remember for this browser session**; the validated definition is then reused from memory for that peer URL.

---

## Conformance validator and scoring

- **Score:** starts at 100; each failed check costs **14**, each warning costs **4**; clamped to 0–100.
- **Grades:** A+ ≥ 95, A ≥ 88, B ≥ 78, C ≥ 65, D ≥ 50, otherwise F.
- **Verdict:** any failure → **Non-compliant**; warnings only → **Compliant with warnings**; otherwise **Fully compliant**.
- **Overall site audit score:** rounded average of the manifest score and every declared network score. A network that fails to load contributes a single failing check and score 0.

The TrustMesh bundle scores **100 / 100 (A+)** — 24 manifest checks, 20 coordinator checks and 18 peer-network checks, 62 in total, 0 warnings, 0 failures.

Example checks: `spec_version`, `site.name`, `inference`, `networks[i].peer_policy` (rejects relaxed consent), `networks[i].peer_policy.https`, `secrets`, `front_agent`, `front_agent.match`, `agents.unique`, `agents.function`, `agents.parameters`, `agents.instructions`, `site_actions`, `references`, `peer.https`, `peer.links`, `agents.reachable`, `agents.cycles`, `sly_data.default`, `sly_data.allowlist`, `sly_data.denylist`.

---

## Deploy to GitHub Pages, Vercel or Cloudflare Pages

Everything is static. No environment variables, build command or server runtime.

### GitHub Pages

1. Push this folder to a repository (for example `main` branch, root or `/docs`).
2. **Settings → Pages → Build and deployment → Deploy from a branch** → select the branch and folder.
3. Open `https://<user>.github.io/<repo>/`. GitHub Pages serves static JSON with permissive CORS, so other agent sites can load your manifest and networks.

### Vercel

```bash
npm i -g vercel   # optional
vercel            # from this folder; Framework Preset: Other, no build command, output directory "."
```

Add a `vercel.json` so public artifacts are readable cross-origin:

```json
{
  "headers": [
    {
      "source": "/(agent-manifest.json|networks/(.*).json)",
      "headers": [{ "key": "Access-Control-Allow-Origin", "value": "*" }]
    }
  ]
}
```

### Cloudflare Pages

Connect the repository (framework preset: **None**, build command: empty, output directory: `/`). To add CORS headers, create a `_headers` file in the project root:

```text
/agent-manifest.json
  Access-Control-Allow-Origin: *
/networks/*.json
  Access-Control-Allow-Origin: *
```

### Local CORS testing

`python -m http.server` sends no CORS header. Same-origin runs (the studio itself, and URL audits of the same origin) work fine. To test as a cross-origin caller, use any static server that adds `Access-Control-Allow-Origin: *` to `.json` files (for example a small reverse proxy, `npx serve --cors`, or the production hosts above).

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| Header says “Conformance unavailable” and validator shows `Network or CORS error` | You opened `index.html` via `file://` or the JSON files are missing. Serve the folder over HTTP: `python -m http.server 8080` → `http://localhost:8080/`. |
| Remote URL audit fails with a CORS/network error | The remote site does not send `Access-Control-Allow-Origin` on `agent-manifest.json` or its network JSON, is offline, or blocks the request. The validator never bypasses browser CORS. |
| Peer audit returns “No exact network match” | The URL's final path component must exactly equal a `networks[].name` in the peer manifest (for example `…/agents/transit` → `"name": "transit"`). |
| BYOK run stops with `ROUTER_HTTP_401` | Wrong/expired key or wrong provider preset. Update the key in **Configure LLM Router**. |
| BYOK run stops with `ROUTER_UNREACHABLE` | The router rejected the browser request (CORS) or the base URL is wrong. Hosted Otari allows browser CORS; for other routers enable CORS for this origin or use a compatible router. |
| BYOK run stops with `MODEL_JSON_INVALID` | The model ignored the JSON-only contract even after one repair retry. Use a stronger instruction-following model or lower the temperature. |
| “Write blocked … confirmation handler attached” | You are embedding the runtime without `onConfirmSiteAction`. Writes fail closed until you provide a confirmation UI. |
| Model output mentions “undefined” in a custom network | Check that your network instructions tell the model to use only the declared JSON shape; the runtime sanitizes unknown fields and falls back safely. |

---

## License

MIT — see [LICENSE](./LICENSE). The grant catalog and organization names in the demo peer network are illustrative demo data. The runtime implements the Worldwide Agentic Web MVP Profile 0.3 draft specification; it is an independent open-source implementation and not an official Cognizant AI Lab distribution.
