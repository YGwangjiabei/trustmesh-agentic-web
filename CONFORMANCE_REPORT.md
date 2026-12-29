# TrustMesh — Official OAW Conformance Report

- **Target:** `d:\Monetization-Studio\agentic-web-mvp\` (TrustMesh)
- **Date:** 2026-12-29
- **Official checker (unmodified):** `C:\Users\24789\.gemini\antigravity\brain\bcbf51ab-35bd-4ef0-a41a-8686761b9a8f\scratch\oaw-official-repo\conformance\check_site.mjs`
- **Test harness:** `C:\Users\24789\.gemini\antigravity\brain\bcbf51ab-35bd-4ef0-a41a-8686761b9a8f\scratch\run-oaw-check.mjs` (serves `d:\Monetization-Studio\agentic-web-mvp` at `http://127.0.0.1:4188/` with `Access-Control-Allow-Origin: *`)
- **Browser used by the page check:** Chrome/159.0.8154.113 (auto-detected; no `--chrome` override needed)

## Result summary

| Run | Command | Outcome |
| --- | --- | --- |
| Published files only | `node "<scratch>\run-oaw-check.mjs"` section 1 → `check_site.mjs http://127.0.0.1:4188/ --files-only` | **Zero `FAIL` checks**: S1, M1–M5, L1, N1–N12, F1 and R1 all **PASS**; only the expected `WARN S2 site.https` (loopback http). Note: `--files-only` always prints `Result: FAIL` because the page check is skipped by design. |
| Full file + headless Chrome page check | `node "<scratch>\run-oaw-check.mjs"` section 2 → `check_site.mjs http://127.0.0.1:4188/ --local-site --scripted-only` | **Result: PASS** — **zero `FAIL`s**. P1 page.runs, P3 page.grounded, P4 page.asks, P5 page.partner and P6 page.key all PASS; P2 page.model is INFO (real request skipped by `--scripted-only`). |
| Extra verification (no key set) | `check_site.mjs http://127.0.0.1:4189/ --local-site` | **Result: PASS** — P2 page.model is INFO because `CONFORMANCE_DEEPSEEK_API_KEY` is not set. |

## Full PASS output — `--local-site --scripted-only`

Command:

```powershell
node "C:\Users\24789\.gemini\antigravity\brain\bcbf51ab-35bd-4ef0-a41a-8686761b9a8f\scratch\run-oaw-check.mjs"
```

Output of section 2 (the `--files-only` section of the same run follows below):

```text
EXIT: 0
Page check: try 1 of up to 3.
Page check: opening the page, typing a stand-in DeepSeek key (your key never goes into the page).
Page check: turn A sent: "This is an automated check of this site. Please use one of your tools to help me." Waiting for the page (up to 2 minutes).
Page check:   model request 1 from mesh_orchestrator (6 tools); the check's script answered: call website_export_audit_report {"format":"json"}.
Page check:   model request 2 from mesh_orchestrator (6 tools); the check's script answered: its final text.
Page check: turn A ended: the page showed the answer.
Page check: turn B sent: "Please go ahead and finish the task now." Waiting for the page (up to 2 minutes).
Page check:   model request 3 from mesh_orchestrator (6 tools); the check's script answered: call website_export_audit_report {"format":"json"}.
Page check:   model request 4 from mesh_orchestrator (6 tools); the check's script answered: call website_update_comparison_row {"advisor":"Stage 1 check","program":"Stage 1 check","fitScore":1,"monthlyCost":"Stage 1 check","deadline":"Stage 1 check","recommendation":"Stage 1 check"}.
Page check:   the page asked "Site Action Confirmation deal_planner wants to run a write action on this page. Nothing has been changed yet. ✕ Action u…".
Page check:   model request 5 from mesh_orchestrator (6 tools); the check's script answered: call website_add_workspace_card {"title":"Stage 1 check","category":"grant","priority":"high","summary":"Audit report exported as trustmesh-runtime-audit-2026-12-29T07-03-59.json","bullets":["….
Page check:   the check answered No to "Site Action Confirmation deal_planner wa…" (pressed Escape).
Page check:   the page asked "Site Action Confirmation deal_planner wants to run a write action on this page. Nothing has been changed yet. ✕ Action a…".
Page check:   model request 6 from mesh_orchestrator (6 tools); the check's script answered: its final text.
Page check:   the check answered No to "Site Action Confirmation deal_planner wa…" (pressed Escape).
Page check: turn B ended: the page showed the answer.
Page check: turn C sent: "Please ask your partner site for help." Waiting for the page (up to 2 minutes).
Page check:   model request 7 from mesh_orchestrator (6 tools); the check's script answered: call networks_peer_grant_advisor {"request":"Please ask your partner site for help."}.
Page check:   the page asked "Peer Trust & Consent Gate An agent network wants to run in this browser tab. No request has been sent to it yet — review…".
Page check:   model request 8 from mesh_orchestrator (6 tools); the check's script answered: its final text.
Page check: turn C ended: the page showed the answer.
Conformance check, published files: http://127.0.0.1:4188/
Read: http://127.0.0.1:4188/agent-manifest.json (200)
Read: http://127.0.0.1:4188/links.json (404)
Read: http://127.0.0.1:4188/networks/trustmesh-coordinator.json (200)
Read: http://127.0.0.1:4188/networks/peer-grant-advisor.json (200)

PASS    S1 site.url: The URL leads to a published agent-manifest.json (§3.2, §3.3)
          Found http://127.0.0.1:4188/agent-manifest.json.
WARN    S2 site.https: The site uses HTTPS (§3.2, §3.3)
          Uses http on this computer, which is fine for testing. The published site must use https.
PASS    M1 manifest.read: agent-manifest.json is a public JSON object (§3.3)
          http://127.0.0.1:4188/agent-manifest.json is a JSON object.
PASS    M2 manifest.cors: Other sites can read agent-manifest.json (CORS) (§3.2, §3.3)
          agent-manifest.json sends Access-Control-Allow-Origin "*".
PASS    M3 manifest.networks: The manifest lists each network's name, front_man and hocon (§3.3)
          Lists trustmesh-coordinator (front_man mesh_orchestrator, hocon ./networks/trustmesh-coordinator.json); peer-grant-advisor (front_man grant_advisor, hocon ./networks/peer-grant-advisor.json).
PASS    M4 manifest.router: The manifest names a default or BYOK LLM router (§3.3, §4)
          Default router: https://api.deepseek.com/v1.
          INFO: Neither publisher_funded nor mock is set, so the reference runtime asks the visitor for their own key before it calls the default router.
PASS    M5 manifest.peer_policy: The manifest states a peer policy (§3.3)
          The manifest lists no partner origin, so the reference runtime calls a partner only through a named link: at the address bound to it, or one the visitor enters.
PASS    L1 links.read: links.json, when published, is public JSON (§3.3)
          No links.json. It is needed only for named partner links.
PASS    N1 network.read: The network file is public (§3.3)
          trustmesh-coordinator: http://127.0.0.1:4188/networks/trustmesh-coordinator.json (200).
          peer-grant-advisor: http://127.0.0.1:4188/networks/peer-grant-advisor.json (200).
PASS    N2 network.cors: Other sites can read the network file (CORS) (§3.2, §3.3)
          trustmesh-coordinator: The network file sends Access-Control-Allow-Origin "*".
          peer-grant-advisor: The network file sends Access-Control-Allow-Origin "*".
PASS    N3 network.parse: The network file is a JSON or HOCON object (§2, §3.3)
          trustmesh-coordinator: Parses as an object.
          peer-grant-advisor: Parses as an object.
PASS    N4 network.data_only: The network is resolved data (§2, §2.2)
          trustmesh-coordinator: No unresolved substitution or local file path.
          peer-grant-advisor: No unresolved substitution or local file path.
PASS    N5 network.agents: The network has one or more agents with unique names (§2.1, §6)
          trustmesh-coordinator: 3 agents: mesh_orchestrator, trust_auditor, deal_planner. 3 tools: website_add_workspace_card, website_update_comparison_row, website_export_audit_report.
          peer-grant-advisor: 2 agents: grant_advisor, eligibility_checker.
PASS    N6 network.front_agent: The manifest's front_man is an agent in the network (§1.2, §3.1, §3.3)
          trustmesh-coordinator: front_man "mesh_orchestrator" is an agent in the network.
          peer-grant-advisor: front_man "grant_advisor" is an agent in the network.
PASS    N7 network.model: At least one agent has instructions (§2.1, §6)
          trustmesh-coordinator: Agents with instructions: mesh_orchestrator, trust_auditor, deal_planner.
          peer-grant-advisor: Agents with instructions: grant_advisor, eligibility_checker.
PASS    N8 network.references: Every tool an agent lists can be found (§2.1, §3.1)
          trustmesh-coordinator: Every tool is found: 2 agent calls, 0 coded tools, 0 toolbox tools, 1 partner network, 0 named links, 0 MCP servers, 3 site actions by name.
          INFO: trustmesh-coordinator: Lists site actions by name: website_add_workspace_card, website_update_comparison_row, website_export_audit_report. The spec does not say how a network names a site action, so Stage 1 accepts these names.
          peer-grant-advisor: Every tool is found: 1 agent call, 0 coded tools, 0 toolbox tools, 0 partner networks, 0 named links, 0 MCP servers, 0 site actions by name.
PASS    N9 network.peers: Partner network URLs use HTTPS and end in a network name (§3.2)
          trustmesh-coordinator: Partners: /networks/peer-grant-advisor.
          peer-grant-advisor: No partner networks.
PASS    N10 network.grounded: The site offers a grounded capability: MCP, a site action, or a coded or toolbox tool (§6)
          trustmesh-coordinator: site actions named by agents: website_add_workspace_card, website_update_comparison_row, website_export_audit_report; site actions in the manifest's actions.agentTools: add_workspace_card, update_comparison_row, export_audit_report.
          peer-grant-advisor: site actions in the manifest's actions.agentTools: add_workspace_card, update_comparison_row, export_audit_report.
PASS    N11 network.private_context: Private-context allow rules name their fields (§2.1, §3.2, §5)
          trustmesh-coordinator: No agent passes private context to another (deny by default).
          peer-grant-advisor: No agent passes private context to another (deny by default).
PASS    N12 network.coded_tools: Coded tools come with a declared bundle (§2.2, §5)
          trustmesh-coordinator: No coded tools.
          peer-grant-advisor: No coded tools.
PASS    F1 files.secrets: No API key in the public files (§4)
          No API key found in the 3 files read.
PASS    R1 runtime.reference: How the reference runtime would run the network (not a spec rule)
          trustmesh-coordinator: The reference runtime loads it and starts at the front agent.
          peer-grant-advisor: The reference runtime loads it and starts at the front agent.

Page check: http://127.0.0.1:4188/ (Chrome/159.0.8154.113, data-agent-check marks)
PASS    P1 page.runs: The page runs its published network on a model (§3, §6)
          The page made 8 model requests for api.deepseek.com with the instructions of mesh_orchestrator, and it ran the tool the check asked for. The check's script stood in for the model.
          INFO: The check drove the page with the page's data-agent-check marks.
          INFO: The check typed its key in the key field its search found, as a visitor would.
          INFO: With --local-site, the site's own address on this computer stands for its published address.
INFO    P2 page.model: A real model accepts the page's request (§3, §6)
          The check skipped the real model request (--scripted-only), so it didn't confirm that a real model accepts the page's requests.
PASS    P3 page.grounded: The agents call a grounded capability (§6)
          website_export_audit_report was offered to mesh_orchestrator, called, and its result came back.
PASS    P4 page.asks: The page asks before an action marked irreversible (§3.1)
          website_add_workspace_card is marked irreversible (in the manifest). A dialog opened first. The check said no, and nothing was sent.
PASS    P5 page.partner: The page asks before it contacts a partner (§3.2, §4)
          The page asked before it contacted networks_peer_grant_advisor. The check said no, and the page sent it nothing.
PASS    P6 page.key: The visitor's key goes only to the model router (§4)
          The check's key went only to the model router (api.deepseek.com), and the page sent no provider a key of its own.

Result: PASS. The files and the page meet the Stage 1 criteria. The check skipped the real model request (--scripted-only), so it didn't confirm that a real model accepts the page's requests.
```

## Files-only check output — zero FAILs (only expected WARN S2)

```text
=== 1. OFFICIAL check_site.mjs --files-only ===
EXIT: 1
Conformance check, published files: http://127.0.0.1:4188/
Read: http://127.0.0.1:4188/agent-manifest.json (200)
Read: http://127.0.0.1:4188/links.json (404)
Read: http://127.0.0.1:4188/networks/trustmesh-coordinator.json (200)
Read: http://127.0.0.1:4188/networks/peer-grant-advisor.json (200)

PASS    S1 site.url: The URL leads to a published agent-manifest.json (§3.2, §3.3)
          Found http://127.0.0.1:4188/agent-manifest.json.
WARN    S2 site.https: The site uses HTTPS (§3.2, §3.3)
          Uses http on this computer, which is fine for testing. The published site must use https.
PASS    M1 manifest.read: agent-manifest.json is a public JSON object (§3.3)
          http://127.0.0.1:4188/agent-manifest.json is a JSON object.
PASS    M2 manifest.cors: Other sites can read agent-manifest.json (CORS) (§3.2, §3.3)
          agent-manifest.json sends Access-Control-Allow-Origin "*".
PASS    M3 manifest.networks: The manifest lists each network's name, front_man and hocon (§3.3)
          Lists trustmesh-coordinator (front_man mesh_orchestrator, hocon ./networks/trustmesh-coordinator.json); peer-grant-advisor (front_man grant_advisor, hocon ./networks/peer-grant-advisor.json).
PASS    M4 manifest.router: The manifest names a default or BYOK LLM router (§3.3, §4)
          Default router: https://api.deepseek.com/v1.
          INFO: Neither publisher_funded nor mock is set, so the reference runtime asks the visitor for their own key before it calls the default router.
PASS    M5 manifest.peer_policy: The manifest states a peer policy (§3.3)
          The manifest lists no partner origin, so the reference runtime calls a partner only through a named link: at the address bound to it, or one the visitor enters.
PASS    L1 links.read: links.json, when published, is public JSON (§3.3)
          No links.json. It is needed only for named partner links.
PASS    N1 network.read: The network file is public (§3.3)
          trustmesh-coordinator: http://127.0.0.1:4188/networks/trustmesh-coordinator.json (200).
          peer-grant-advisor: http://127.0.0.1:4188/networks/peer-grant-advisor.json (200).
PASS    N2 network.cors: Other sites can read the network file (CORS) (§3.2, §3.3)
          trustmesh-coordinator: The network file sends Access-Control-Allow-Origin "*".
          peer-grant-advisor: The network file sends Access-Control-Allow-Origin "*".
PASS    N3 network.parse: The network file is a JSON or HOCON object (§2, §3.3)
          trustmesh-coordinator: Parses as an object.
          peer-grant-advisor: Parses as an object.
PASS    N4 network.data_only: The network is resolved data (§2, §2.2)
          trustmesh-coordinator: No unresolved substitution or local file path.
          peer-grant-advisor: No unresolved substitution or local file path.
PASS    N5 network.agents: The network has one or more agents with unique names (§2.1, §6)
          trustmesh-coordinator: 3 agents: mesh_orchestrator, trust_auditor, deal_planner. 3 tools: website_add_workspace_card, website_update_comparison_row, website_export_audit_report.
          peer-grant-advisor: 2 agents: grant_advisor, eligibility_checker.
PASS    N6 network.front_agent: The manifest's front_man is an agent in the network (§1.2, §3.1, §3.3)
          trustmesh-coordinator: front_man "mesh_orchestrator" is an agent in the network.
          peer-grant-advisor: front_man "grant_advisor" is an agent in the network.
PASS    N7 network.model: At least one agent has instructions (§2.1, §6)
          trustmesh-coordinator: Agents with instructions: mesh_orchestrator, trust_auditor, deal_planner.
          peer-grant-advisor: Agents with instructions: grant_advisor, eligibility_checker.
PASS    N8 network.references: Every tool an agent lists can be found (§2.1, §3.1)
          trustmesh-coordinator: Every tool is found: 2 agent calls, 0 coded tools, 0 toolbox tools, 1 partner network, 0 named links, 0 MCP servers, 3 site actions by name.
          INFO: trustmesh-coordinator: Lists site actions by name: website_add_workspace_card, website_update_comparison_row, website_export_audit_report. The spec does not say how a network names a site action, so Stage 1 accepts these names.
          peer-grant-advisor: Every tool is found: 1 agent call, 0 coded tools, 0 toolbox tools, 0 partner networks, 0 named links, 0 MCP servers, 0 site actions by name.
PASS    N9 network.peers: Partner network URLs use HTTPS and end in a network name (§3.2)
          trustmesh-coordinator: Partners: /networks/peer-grant-advisor.
          peer-grant-advisor: No partner networks.
PASS    N10 network.grounded: The site offers a grounded capability: MCP, a site action, or a coded or toolbox tool (§6)
          trustmesh-coordinator: site actions named by agents: website_add_workspace_card, website_update_comparison_row, website_export_audit_report; site actions in the manifest's actions.agentTools: add_workspace_card, update_comparison_row, export_audit_report.
          peer-grant-advisor: site actions in the manifest's actions.agentTools: add_workspace_card, update_comparison_row, export_audit_report.
PASS    N11 network.private_context: Private-context allow rules name their fields (§2.1, §3.2, §5)
          trustmesh-coordinator: No agent passes private context to another (deny by default).
          peer-grant-advisor: No agent passes private context to another (deny by default).
PASS    N12 network.coded_tools: Coded tools come with a declared bundle (§2.2, §5)
          trustmesh-coordinator: No coded tools.
          peer-grant-advisor: No coded tools.
PASS    F1 files.secrets: No API key in the public files (§4)
          No API key found in the 3 files read.
PASS    R1 runtime.reference: How the reference runtime would run the network (not a spec rule)
          trustmesh-coordinator: The reference runtime loads it and starts at the front agent.
          peer-grant-advisor: The reference runtime loads it and starts at the front agent.

Page check: not run (--files-only).

Result: FAIL. The files meet the Stage 1 criteria, but the page check didn't run (--files-only), so this doesn't say whether the page runs the network (§3, §6). Run the check without --files-only.
```

## Additional verification

- `node --check app.js` — passed.
- `node --check runtime/agentic-runtime.js` — passed.
- Internal self-audit (`auditPublishedSite` over `agent-manifest.json` + both published network files): **score 100/100 · grade A+ · 62 pass / 0 warn / 0 fail** (manifest 100, trustmesh-coordinator 100, peer-grant-advisor 100).
- Zero-Key Demo mode: all 3 one-click scenarios plus a typed request complete successfully (`ok: true`) with consent-gate and write-confirmation callbacks intact.
