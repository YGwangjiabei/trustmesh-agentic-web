/**
 * TrustMesh Studio — browser application for the TrustMesh Agentic Runtime.
 * Zero build step: plain ES modules served as static files.
 */

import {
  AgenticRuntime,
  ROUTER_PRESETS,
  PROFILE_VERSION,
  RUNTIME_NAME,
  RUNTIME_VERSION,
  DEMO_SCENARIOS,
  loadPublishedSite,
  validateManifest,
  validateNetwork,
  auditPublishedSite,
  auditFromReport,
  fetchJsonArtifact,
} from './runtime/agentic-runtime.js';

/* ────────────────────────────── constants ────────────────────────────── */

const STORAGE_KEY = 'trustmesh.router.v1';
const CIRCLED = 2 * Math.PI * 56;

const DEFAULT_SLY_DATA = Object.freeze({
  session_locale: 'en-US',
  budget_tier: 'seed-stage',
  user_email: 'founder@trustmesh.demo',
  api_key: 'sk-demo-9f3c2a7e5b1d4c8f',
  payment_token: 'tok_demo_51a9c3e7f2',
});

const ADD_CARD_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 140 },
    category: { type: 'string', enum: ['grant', 'privacy', 'plan', 'risk', 'insight'] },
    priority: { type: 'string', enum: ['high', 'medium', 'low'] },
    summary: { type: 'string', minLength: 1, maxLength: 600 },
    bullets: { type: 'array', items: { type: 'string', minLength: 1, maxLength: 240 }, minItems: 1, maxItems: 6 },
    tags: { type: 'array', items: { type: 'string', minLength: 1, maxLength: 32 }, maxItems: 5 },
    source: { type: 'string', maxLength: 160 },
  },
  required: ['title', 'category', 'priority', 'summary', 'bullets'],
});

const UPDATE_ROW_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    advisor: { type: 'string', minLength: 1, maxLength: 80 },
    program: { type: 'string', minLength: 1, maxLength: 140 },
    fitScore: { type: 'integer', minimum: 0, maximum: 100 },
    monthlyCost: { type: 'string', minLength: 1, maxLength: 120 },
    deadline: { type: 'string', minLength: 1, maxLength: 120 },
    recommendation: { type: 'string', minLength: 1, maxLength: 400 },
    locale: { type: 'string', maxLength: 40 },
    budgetTier: { type: 'string', maxLength: 40 },
  },
  required: ['advisor', 'program', 'fitScore', 'monthlyCost', 'deadline', 'recommendation'],
});

const EXPORT_AUDIT_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    format: { type: 'string', enum: ['json', 'markdown'] },
    include_trace: { type: 'boolean' },
  },
  required: ['format'],
});

const AGENT_META = Object.freeze({
  mesh_orchestrator: { name: 'mesh_orchestrator', role: 'Front agent', tone: 'cyan', initial: 'M' },
  trust_auditor: { name: 'trust_auditor', role: 'Internal specialist', tone: 'violet', initial: 'T' },
  deal_planner: { name: 'deal_planner', role: 'Internal specialist', tone: 'indigo', initial: 'D' },
  grant_advisor: { name: 'grant_advisor', role: 'Peer front agent', tone: 'amber', initial: 'G' },
  eligibility_checker: { name: 'eligibility_checker', role: 'Peer specialist', tone: 'emerald', initial: 'E' },
  system: { name: 'TrustMesh Runtime', role: 'Runtime notice', tone: 'cyan', initial: '!' },
});

const CATEGORY_LABEL = Object.freeze({ grant: 'Grant', privacy: 'Privacy', plan: 'Plan', risk: 'Risk', insight: 'Insight' });

const TRACE_KIND_LABELS = Object.freeze({
  'run-start': 'RUN',
  'run-end': 'END',
  'agent-start': 'AGENT',
  'agent-end': 'AGENT',
  delegation: 'DELEGATE',
  policy: 'POLICY',
  'consent-request': 'CONSENT',
  'consent-result': 'CONSENT',
  'peer-fetch': 'FETCH',
  'peer-validate': 'VALIDATE',
  'sly-data-filter': 'RED-SHIELD',
  'peer-result': 'PEER',
  inference: 'LLM',
  'site-action-propose': 'WRITE?',
  'site-action-confirm': 'APPROVE',
  'site-action-result': 'RECEIPT',
  'tool-result': 'TOOL',
  error: 'ERROR',
  'peer-cache': 'CACHE',
  'peer-redirect': 'REDIRECT',
});

const REASON_LABELS = Object.freeze({
  not_in_caller_allowlist: 'not on allowlist',
  sensitive_denylist: 'sensitive denylist',
  caller_denylist: 'caller denylist',
  peer_did_not_accept: 'peer did not accept',
  declared_sensitive_denylist: 'declared sensitive · never forwarded',
});

const EDGE_MAP = Object.freeze({
  orchestrator: [],
  trust_auditor: ['e1'],
  consentGate: ['e2'],
  firewall: ['e3'],
  grant_advisor: ['e4', 'e5'],
  eligibility_checker: ['e6'],
  deal_planner: ['e7', 'e8'],
  workspace: ['e9'],
});

/* ────────────────────────────── state ────────────────────────────── */

let runtime = null;

const state = {
  activeTab: 'studio',
  activeScenario: null,
  running: false,
  drawing: false,
  bundle: null,
  bundleError: null,
  inspectorFiles: [],
  inspectorKey: 'manifest',
  modal: null,
  drawerOpen: false,
  drawerPreset: 'deepseek',
  typing: null,
  stats: { runs: 0, steps: 0, hops: 0 },
  messages: [],
  cards: [],
  rows: [],
  trace: [],
  siteAudit: null,
  validator: { busy: false, result: null },
};

/* ────────────────────────────── DOM + format helpers ────────────────────────────── */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let idCounter = 0;
function uid(prefix = 'id') {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function truncateText(text, max = 120) {
  const s = String(text ?? '');
  return s.length <= max ? s : `${s.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

function fmtTime(ts) {
  try {
    return new Date(ts || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function fmtMs(ms) {
  const n = Number(ms) || 0;
  return n >= 1000 ? `${(n / 1000).toFixed(2)} s` : `${Math.round(n)} ms`;
}

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

function originHost(origin) {
  try {
    return new URL(origin).host;
  } catch {
    return String(origin || 'unknown origin');
  }
}

function chromeIcon(name) {
  if (name === 'shield') {
    return '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v5.5c0 4.4 3 8.1 7.5 9.5 4.5-1.4 7.5-5.1 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.2 10"/></svg>';
  }
  if (name === 'pen') {
    return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>';
}

/* ────────────────────────────── toast + files + clipboard ────────────────────────────── */

function toast(message, kind = 'info', duration = 3600) {
  const stack = $('#toasts');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  stack.appendChild(el);
  while (stack.children.length > 4) stack.removeChild(stack.firstElementChild);
  window.setTimeout(() => {
    el.classList.add('is-leaving');
    window.setTimeout(() => el.remove(), 260);
  }, duration);
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1600);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to execCommand */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/* ────────────────────────────── runtime wiring ────────────────────────────── */

function buildRuntime() {
  runtime = new AgenticRuntime({
    siteBaseUrl: new URL('./', window.location.href).href,
    onPeerConsent: (request) => askPeerConsent(request),
    onConfirmSiteAction: (proposal) => askSiteActionConfirm(proposal),
  });
  runtime.on('trace', handleTrace);
  runtime.on('message', handleMessage);
  runtime.on('typing', handleTyping);
  runtime.on('node', handleNode);
  runtime.on('stats', handleStats);
  runtime.on('run:start', handleRunStart);
  runtime.on('run:end', handleRunEnd);
  runtime.on('router', () => applyRouterToUI());
  registerSiteActions();
}

function registerSiteActions() {
  runtime.registerSiteAction({
    name: 'add_workspace_card',
    description: 'Adds a structured recommendation, privacy, plan, risk or insight card to the Live Interactive Workspace Board. Irreversible: requires explicit visitor confirmation before it runs.',
    schema: ADD_CARD_SCHEMA,
    effect: 'irreversible',
    handler: async (args, meta) => {
      const card = {
        id: uid('card'),
        title: args.title,
        category: args.category,
        priority: args.priority,
        summary: args.summary,
        bullets: Array.isArray(args.bullets) ? [...args.bullets] : [],
        tags: Array.isArray(args.tags) ? [...args.tags] : [],
        source: args.source || 'TrustMesh agent',
        createdAt: new Date().toISOString(),
        requestId: meta.requestId,
      };
      state.cards.unshift(card);
      renderWorkspace();
      return { ok: true, cardId: card.id, summary: `Card added (${state.cards.length} on board)` };
    },
  });

  runtime.registerSiteAction({
    name: 'update_comparison_row',
    description: 'Upserts one row in the workspace Grant Match Comparison, keyed by advisor and program.',
    schema: UPDATE_ROW_SCHEMA,
    effect: 'write',
    handler: async (args, meta) => {
      const key = `${args.advisor}::${args.program}`;
      const existingIndex = state.rows.findIndex((r) => r.key === key);
      const row = {
        key,
        advisor: args.advisor,
        program: args.program,
        fitScore: args.fitScore,
        monthlyCost: args.monthlyCost,
        deadline: args.deadline,
        recommendation: args.recommendation,
        locale: args.locale ?? null,
        budgetTier: args.budgetTier ?? null,
        updatedAt: new Date().toISOString(),
        requestId: meta.requestId,
      };
      if (existingIndex >= 0) state.rows[existingIndex] = row;
      else state.rows.push(row);
      state.rows.sort((a, b) => b.fitScore - a.fitScore);
      renderWorkspace();
      return { ok: true, rowKey: key, updated: existingIndex >= 0, summary: `${existingIndex >= 0 ? 'Row updated' : 'Row added'} (${state.rows.length} row${state.rows.length === 1 ? '' : 's'})` };
    },
  });

  runtime.registerSiteAction({
    name: 'export_audit_report',
    description: 'Read-only: builds a JSON or Markdown audit report of the current workspace, execution trace and peer trust decisions.',
    schema: EXPORT_AUDIT_SCHEMA,
    effect: 'read',
    handler: async (args) => {
      const report = buildRuntimeAuditReport(args);
      const filename = `trustmesh-runtime-audit-${stamp()}.${args.format === 'json' ? 'json' : 'md'}`;
      const content = args.format === 'json' ? JSON.stringify(report, null, 2) : runtimeAuditToMarkdown(report);
      downloadFile(filename, content, args.format === 'json' ? 'application/json' : 'text/markdown');
      return { ok: true, filename, format: args.format, summary: `Audit report exported as ${filename}` };
    },
  });
}

function mdCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function buildRuntimeAuditReport(args = {}) {
  const audit = state.siteAudit;
  const report = {
    report: 'TrustMesh runtime audit',
    generatedAt: new Date().toISOString(),
    profile: `Worldwide Agentic Web MVP Profile ${PROFILE_VERSION}`,
    runtime: { name: RUNTIME_NAME, version: RUNTIME_VERSION },
    router: runtime.routerSummary(),
    site: state.bundle?.manifest?.site || null,
    conformance: audit ? { ok: audit.ok, score: audit.score, grade: audit.grade, summary: audit.summary } : null,
    workspace: {
      cards: state.cards.map(({ id, ...rest }) => rest),
      comparisonRows: state.rows.map(({ key, ...rest }) => rest),
    },
    execution: {
      runsThisSession: state.stats.runs,
      traceEventsInLastRun: state.trace.length,
      shieldedEvents: state.trace.filter((e) => e.level === 'shield').length,
    },
    trustEvents: state.trace
      .filter((e) => ['consent-request', 'consent-result', 'sly-data-filter', 'peer-validate', 'peer-fetch', 'peer-result', 'policy', 'site-action-confirm'].includes(e.kind))
      .map((e) => ({ elapsedMs: e.elapsedMs, kind: e.kind, level: e.level, title: e.title, detail: e.detail, data: e.data })),
  };
  if (args.include_trace) {
    report.trace = state.trace.map((e) => ({ seq: e.seq, elapsedMs: e.elapsedMs, kind: e.kind, level: e.level, agent: e.agent || null, network: e.network || null, title: e.title, detail: e.detail, durationMs: e.durationMs ?? null, data: e.data }));
  }
  return report;
}

function runtimeAuditToMarkdown(report) {
  const lines = [];
  lines.push('# TrustMesh Runtime Audit Report', '');
  lines.push(`- **Generated:** ${report.generatedAt}`);
  lines.push(`- **Profile:** ${report.profile}`);
  lines.push(`- **Runtime:** ${report.runtime.name} v${report.runtime.version}`);
  lines.push(`- **Active router:** ${report.router.label}`);
  if (report.conformance) lines.push(`- **Site conformance:** ${report.conformance.score}/100 (${report.conformance.grade}) · ${report.conformance.summary.pass} passed · ${report.conformance.summary.warn} warnings · ${report.conformance.summary.fail} failed`);
  lines.push(`- **Shielded trace events (last run):** ${report.execution.shieldedEvents}`, '');
  lines.push('## Workspace cards', '');
  if (report.workspace.cards.length === 0) lines.push('_No cards on the board._', '');
  report.workspace.cards.forEach((card, i) => {
    lines.push(`### ${i + 1}. ${card.title}`, '');
    lines.push(`- Category: ${card.category} · Priority: ${card.priority} · Source: ${card.source || 'n/a'}`, '');
    lines.push(card.summary, '');
    (card.bullets || []).forEach((b) => lines.push(`- ${b}`));
    lines.push('');
  });
  lines.push('## Grant match comparison', '');
  lines.push('| Advisor | Program | Fit | Cost / terms | Deadline | Locale | Budget tier |', '| --- | --- | --- | --- | --- | --- | --- |');
  if (report.workspace.comparisonRows.length === 0) lines.push('| _none_ | — | — | — | — | — | — |');
  report.workspace.comparisonRows.forEach((r) => lines.push(`| ${mdCell(r.advisor)} | ${mdCell(r.program)} | ${r.fitScore}/100 | ${mdCell(r.monthlyCost)} | ${mdCell(r.deadline)} | ${mdCell(r.locale || '—')} | ${mdCell(r.budgetTier || '—')} |`));
  lines.push('', '## Trust events (consent, firewall, validation, confirmed writes)', '');
  if (report.trustEvents.length === 0) lines.push('_No trust events recorded in the last run._');
  report.trustEvents.forEach((e) => lines.push(`- [+${(e.elapsedMs / 1000).toFixed(2)}s] **${e.kind}** (${e.level}) — ${e.title}: ${e.detail}`));
  if (Array.isArray(report.trace)) {
    lines.push('', '## Execution trace', '');
    report.trace.forEach((e) => lines.push(`- [+${(e.elapsedMs / 1000).toFixed(2)}s] \`${e.kind}\` (${e.level}) — ${e.title}${e.durationMs != null ? ` · ${e.durationMs} ms` : ''}`));
  }
  lines.push('', '---', '', 'Sensitive field values are never written to traces or reports; blocked fields appear masked only.', '');
  return lines.join('\n');
}

/* ────────────────────────────── event handlers: trace / messages / topology ────────────────────────────── */

function handleRunStart(evt) {
  state.trace = [];
  state.typing = null;
  state.stats.runs += 1;
  state.stats.steps = 0;
  state.stats.hops = 0;
  if (state.activeTab === 'studio' || !state.activeTab) {
    renderTraceEmpty();
    updateTraceCounters();
    resetTopologyUI();
    renderStats();
  }
  if (evt && evt.scenario) state.activeScenario = evt.scenario;
}

function handleRunEnd() {
  renderStats();
}

function handleTrace(entry) {
  state.trace.push(entry);
  if (state.trace.length > 400) state.trace.splice(0, state.trace.length - 400);
  appendTraceItem(entry);
  updateTraceCounters();
}

function handleMessage(message) {
  state.messages.push(message);
  state.typing = null;
  renderMessages();
}

function handleTyping(typing) {
  state.typing = typing && typing.active ? { agent: typing.agent, network: typing.network, label: typing.label || 'thinking' } : null;
  renderMessages();
}

function handleNode(evt) {
  updateTopologyNode(evt);
}

function handleStats(stats) {
  state.stats.steps = stats.steps;
  state.stats.hops = stats.hops;
  renderStats();
}

/* ────────────────────────────── messages ────────────────────────────── */

function welcomeMessage() {
  return {
    id: uid('msg'),
    role: 'agent',
    agent: 'mesh_orchestrator',
    network: 'trustmesh-coordinator',
    at: Date.now(),
    content: 'Welcome to TrustMesh Studio. I am mesh_orchestrator — I plan in your browser, audit trust, and write to your workspace only after you confirm.',
    bullets: [
      'Peer federation = consent gate + MVP 0.3 validation + default-deny sly_data firewall.',
      'Pick a scenario on the left or type a request — no keys needed in Demo mode.',
    ],
    meta: [
      { label: 'MVP Profile 0.3', tone: 'cyan' },
      { label: 'Zero-Key Demo ready', tone: 'green' },
    ],
  };
}

function chipsHtml(meta) {
  if (!Array.isArray(meta) || meta.length === 0) return '';
  return meta.map((chip) => `<span class="chip tone-${esc(chip.tone || 'muted')}">${esc(chip.label)}</span>`).join('');
}

function messageHtml(m) {
  if (m.role === 'user') {
    return `<div class="msg msg-user"><div class="msg-main"><div class="msg-head"><span class="msg-author">You</span><span class="msg-time">${esc(fmtTime(m.at))}</span></div><div class="msg-bubble"><p class="msg-text">${esc(m.content)}</p>${chipsHtml(m.meta) ? `<div class="msg-chips">${chipsHtml(m.meta)}</div>` : ''}</div></div><div class="avatar avatar-user" aria-hidden="true">Y</div></div>`;
  }
  if (m.role === 'system') {
    return `<div class="msg msg-system"><div class="msg-bubble"><span class="sys-tag">RUNTIME</span><p class="msg-text">${esc(m.content)}</p>${chipsHtml(m.meta) ? `<div class="msg-chips">${chipsHtml(m.meta)}</div>` : ''}</div></div>`;
  }
  const meta = AGENT_META[m.agent] || { name: m.agent || 'agent', role: m.network || 'agent', tone: 'cyan', initial: String(m.agent || 'A').slice(0, 1).toUpperCase() };
  const isPeer = Boolean(m.network && m.network !== 'trustmesh-coordinator');
  const bullets = Array.isArray(m.bullets) && m.bullets.length > 0 ? `<ul class="msg-bullets">${m.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '';
  const networkChip = isPeer ? `<span class="msg-network is-peer">${esc(m.network)}</span>` : '';
  return `<div class="msg msg-agent"><div class="avatar avatar-${esc(meta.tone)}" aria-hidden="true">${esc(meta.initial)}</div><div class="msg-main"><div class="msg-head"><span class="msg-author">${esc(meta.name)}</span><span class="msg-role">${esc(meta.role)}</span>${networkChip}<span class="msg-time">${esc(fmtTime(m.at))}</span></div><div class="msg-bubble"><p class="msg-text">${esc(m.content)}</p>${bullets}${chipsHtml(m.meta) ? `<div class="msg-chips">${chipsHtml(m.meta)}</div>` : ''}</div></div></div>`;
}

function typingHtml(typing) {
  const meta = AGENT_META[typing.agent] || { name: typing.agent || 'agent', role: typing.network || '', tone: 'cyan', initial: String(typing.agent || 'A').slice(0, 1).toUpperCase() };
  return `<div class="msg msg-agent"><div class="avatar avatar-${esc(meta.tone)}" aria-hidden="true">${esc(meta.initial)}</div><div class="msg-main"><div class="msg-head"><span class="msg-author">${esc(meta.name)}</span><span class="msg-role">${esc(meta.role)}</span></div><div class="typing-bubble"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="typing-label">${esc(typing.agent)} is ${esc(typing.label || 'thinking')}…</span></div></div></div>`;
}

function renderMessages() {
  const box = $('#messages');
  if (!box) return;
  const items = state.messages.map(messageHtml);
  if (state.typing) items.push(typingHtml(state.typing));
  box.innerHTML = items.join('');
  box.scrollTop = box.scrollHeight;
}

function addSystemMessage(content, meta = []) {
  state.messages.push({ id: uid('msg'), role: 'system', content, meta, at: Date.now() });
  renderMessages();
}

function resetSession() {
  if (state.running) {
    toast('Wait for the current run to finish before resetting the session.', 'warn');
    return;
  }
  state.messages = [welcomeMessage()];
  state.typing = null;
  state.trace = [];
  state.stats.steps = 0;
  state.stats.hops = 0;
  renderMessages();
  renderTraceEmpty();
  updateTraceCounters();
  resetTopologyUI();
  renderStats();
  toast('Session reset · workspace board kept', 'info');
}

/* ────────────────────────────── trace rendering ────────────────────────────── */

function traceDataJson(data) {
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
}

function traceItemHtml(entry) {
  const kindLabel = TRACE_KIND_LABELS[entry.kind] || String(entry.kind || 'EVENT').toUpperCase();
  const level = ['info', 'success', 'warn', 'error', 'shield'].includes(entry.level) ? entry.level : 'info';
  const duration = entry.durationMs != null ? `<span class="trace-dur">${Math.round(entry.durationMs)} ms</span>` : '';
  const agents = entry.agent || entry.network ? `<div class="trace-agents">${entry.agent ? `<code>${esc(entry.agent)}</code>` : ''}${entry.network ? `<span>@ ${esc(entry.network)}</span>` : ''}</div>` : '';
  const detail = entry.detail ? `<p class="trace-detail">${esc(entry.detail)}</p>` : '';
  const json = entry.data !== undefined ? `<details class="trace-json"><summary>JSON</summary><pre>${esc(traceDataJson(entry.data))}</pre></details>` : '';
  return `<article class="trace-item level-${level}" data-kind="${esc(entry.kind || 'event')}"><div class="trace-rail" aria-hidden="true"><span class="trace-dot"></span></div><div class="trace-body"><div class="trace-top"><span class="trace-time">+${(Number(entry.elapsedMs || 0) / 1000).toFixed(2)}s</span><span class="trace-kind">${esc(kindLabel)}</span><span class="trace-title">${esc(entry.title || '')}</span>${duration}</div>${agents}${detail}${json}</div></article>`;
}

function renderTraceEmpty() {
  const list = $('#traceList');
  if (!list) return;
  list.innerHTML = '<div class="trace-empty"><span class="trace-empty-icon" aria-hidden="true">◎</span><strong>No trace events yet</strong><span>Run a scenario to watch every delegation, consent decision, red-shield block, inference call and Site Action receipt stream in here in real time.</span></div>';
}

function appendTraceItem(entry) {
  const list = $('#traceList');
  if (!list) return;
  const empty = list.querySelector('.trace-empty');
  if (empty) empty.remove();
  list.insertAdjacentHTML('beforeend', traceItemHtml(entry));
  while (list.children.length > 320) list.removeChild(list.firstElementChild);
  list.scrollTop = list.scrollHeight;
}

function updateTraceCounters() {
  const shieldCount = state.trace.filter((e) => e.level === 'shield').length;
  const errors = state.trace.filter((e) => e.level === 'error').length;
  const shieldEl = $('#traceShieldCount');
  const countEl = $('#traceCount');
  if (shieldEl) shieldEl.textContent = `${shieldCount} shielded`;
  if (countEl) {
    countEl.textContent = `${state.trace.length} event${state.trace.length === 1 ? '' : 's'}`;
    countEl.classList.toggle('tone-red', errors > 0);
  }
}

function clearTrace() {
  state.trace = [];
  renderTraceEmpty();
  updateTraceCounters();
  toast('Trace cleared', 'info', 2200);
}

/* ────────────────────────────── topology ────────────────────────────── */

function resetTopologyUI() {
  $$('.topo-node').forEach((node) => node.classList.remove('is-active', 'is-done', 'is-alert', 'is-denied'));
  $$('.topo-edge').forEach((edge) => edge.classList.remove('is-active', 'is-traversed', 'is-alert', 'is-denied'));
}

function updateTopologyNode(evt) {
  if (!evt || !evt.id) return;
  const node = document.querySelector(`.topo-node[data-node="${evt.id}"]`);
  if (!node) return;
  const stateName = evt.state;
  node.classList.remove('is-active', 'is-done', 'is-alert', 'is-denied');
  const edges = (EDGE_MAP[evt.id] || []).map((id) => document.getElementById(id)).filter(Boolean);
  if (stateName === 'active') {
    node.classList.add('is-active');
    edges.forEach((edge) => {
      edge.classList.remove('is-traversed', 'is-alert', 'is-denied');
      edge.classList.add('is-active');
    });
  } else if (stateName === 'done') {
    node.classList.add('is-done');
    edges.forEach((edge) => {
      edge.classList.remove('is-active', 'is-alert', 'is-denied');
      edge.classList.add('is-traversed');
    });
  } else if (stateName === 'alert') {
    node.classList.add('is-alert');
    edges.forEach((edge) => {
      edge.classList.remove('is-active', 'is-traversed', 'is-denied');
      edge.classList.add('is-alert');
    });
  } else if (stateName === 'denied') {
    node.classList.add('is-denied');
    edges.forEach((edge) => {
      edge.classList.remove('is-active', 'is-traversed', 'is-alert');
      edge.classList.add('is-denied');
    });
  }
}

function renderStats() {
  const steps = $('#statSteps');
  const hops = $('#statHops');
  if (steps) steps.textContent = String(state.stats.steps);
  if (hops) hops.textContent = String(state.stats.hops);
}

/* ────────────────────────────── workspace board ────────────────────────────── */

function updateWorkspaceSub() {
  const sub = $('#workspaceSub');
  if (!sub) return;
  const c = state.cards.length;
  const r = state.rows.length;
  sub.textContent = `${c} card${c === 1 ? '' : 's'} · ${r} row${r === 1 ? '' : 's'} · confirmed writes only`;
}

function cardHtml(card) {
  const label = CATEGORY_LABEL[card.category] || card.category || 'Card';
  const bullets = Array.isArray(card.bullets) && card.bullets.length > 0 ? `<ul class="rec-bullets">${card.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '';
  const tags = Array.isArray(card.tags) && card.tags.length > 0 ? card.tags.map((t) => `<span class="rec-tag">#${esc(t)}</span>`).join('') : '';
  return `<article class="rec-card cat-${esc(card.category || 'insight')}" data-card-id="${esc(card.id)}"><div class="rec-head"><span class="rec-cat">${esc(label)}</span><span class="rec-prio prio-${esc(card.priority || 'medium')}">${esc(card.priority || 'medium')} priority</span><button type="button" class="rec-del" data-action="delete-card" data-card-id="${esc(card.id)}" title="Remove this card from the board" aria-label="Remove card ${esc(card.title)}">✕</button></div><h4 class="rec-title">${esc(card.title)}</h4><p class="rec-summary">${esc(card.summary)}</p>${bullets}<div class="rec-foot">${tags}<span class="rec-source">${esc(card.source || 'TrustMesh agent')}</span></div></article>`;
}

function rowHtml(row) {
  const score = Math.max(0, Math.min(100, Number(row.fitScore) || 0));
  const context = [row.locale ? `locale ${row.locale}` : null, row.budgetTier ? `tier ${row.budgetTier}` : null].filter(Boolean).join(' · ');
  return `<article class="comp-card"><div class="comp-top"><div class="comp-main"><div class="comp-program">${esc(row.program)}</div><div class="comp-advisor">${esc(row.advisor)}${context ? ` · ${esc(context)}` : ''}</div></div><div class="comp-fit"><span class="fit-num">${score}<small>/100 fit</small></span><span class="fit-bar" aria-hidden="true"><i style="width:${score}%"></i></span></div></div><div class="comp-meta"><span>${esc(row.monthlyCost)}</span><span>${esc(row.deadline)}</span></div><p class="comp-rec">${esc(row.recommendation)}</p></article>`;
}

function renderWorkspace() {
  const cardsList = $('#cardsList');
  const compWrap = $('#comparisonWrap');
  if (!cardsList || !compWrap) return;
  if (state.cards.length === 0) {
    cardsList.innerHTML = '<div class="board-empty"><strong>No cards yet</strong>deal_planner writes cards here through the add_workspace_card Site Action — only after you approve each write.</div>';
  } else {
    cardsList.innerHTML = state.cards.map(cardHtml).join('');
  }
  if (state.rows.length === 0) {
    compWrap.innerHTML = '<div class="board-empty"><strong>No comparison rows yet</strong>Verified grant matches land here through the update_comparison_row Site Action, one confirmed row at a time.</div>';
  } else {
    compWrap.innerHTML = state.rows.map(rowHtml).join('');
  }
  const cardCount = $('#cardCount');
  const rowCount = $('#rowCount');
  if (cardCount) cardCount.textContent = `${state.cards.length} card${state.cards.length === 1 ? '' : 's'}`;
  if (rowCount) rowCount.textContent = `${state.rows.length} row${state.rows.length === 1 ? '' : 's'}`;
  updateWorkspaceSub();
}

function deleteCard(cardId) {
  const before = state.cards.length;
  state.cards = state.cards.filter((c) => c.id !== cardId);
  if (state.cards.length !== before) {
    renderWorkspace();
    toast('Card removed from the board', 'info', 2200);
  }
}

function clearWorkspace() {
  const total = state.cards.length + state.rows.length;
  if (total === 0) {
    toast('Workspace board is already empty', 'info', 2200);
    return;
  }
  state.cards = [];
  state.rows = [];
  renderWorkspace();
  toast(`Workspace cleared · ${total} item${total === 1 ? '' : 's'} removed`, 'info');
}

function exportWorkspaceJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    application: 'TrustMesh — Open Agentic Web Studio & Peer Trust Runtime',
    profile: `Worldwide Agentic Web MVP Profile ${PROFILE_VERSION}`,
    router: runtime.routerSummary(),
    workspace: {
      cards: state.cards,
      comparisonRows: state.rows.map(({ key, ...rest }) => rest),
    },
  };
  downloadFile(`trustmesh-workspace-${stamp()}.json`, JSON.stringify(payload, null, 2), 'application/json');
  toast(`Workspace exported · ${state.cards.length} card(s), ${state.rows.length} row(s)`, 'success');
}

async function invokeExportAudit() {
  if (state.running) {
    toast('Wait for the current run to finish before exporting.', 'warn');
    return;
  }
  try {
    const receipt = await runtime.executeSiteAction('export_audit_report', { format: 'markdown', include_trace: true }, { sourceAgent: 'workspace_ui' });
    if (receipt.ok) toast(`Audit report exported · ${receipt.result?.filename || 'download started'}`, 'success');
    else toast(receipt.error || receipt.status || 'Audit export failed', 'error');
  } catch (err) {
    toast(err?.message || 'Audit export failed', 'error');
  }
}

/* ────────────────────────────── run controls ────────────────────────────── */

function buildSlyData(text) {
  const sly = { ...DEFAULT_SLY_DATA };
  const email = String(text || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (email) sly.user_email = email[0];
  const key = String(text || '').match(/\b(sk-[A-Za-z0-9_-]{8,})\b/);
  if (key) sly.api_key = key[1];
  const payToken = String(text || '').match(/\b(tok_[A-Za-z0-9_-]{4,})\b/);
  if (payToken) sly.payment_token = payToken[0];
  const locale = String(text || '').match(/\b(?:locale|lang(?:uage)?)\s*[:=]?\s*([a-z]{2}-[A-Z]{2})\b/);
  if (locale) sly.session_locale = locale[1];
  return sly;
}

function onlyNonSensitiveSly() {
  return { session_locale: DEFAULT_SLY_DATA.session_locale, budget_tier: DEFAULT_SLY_DATA.budget_tier };
}

function sendButtonHtml(running) {
  if (running) return '<span class="btn-spinner" aria-hidden="true"></span><span>Running…</span>';
  return '<span id="sendBtnLabel">Send</span><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';
}

function setRunningUI(running) {
  document.body.classList.toggle('is-running', running);
  $$('.scenario-btn').forEach((btn) => {
    btn.disabled = running;
    btn.classList.toggle('is-running', running && btn.dataset.scenario === state.activeScenario);
  });
  const input = $('#chatInput');
  const send = $('#sendBtn');
  if (input) input.disabled = running;
  if (send) {
    send.disabled = running;
    send.innerHTML = sendButtonHtml(running);
  }
  $('#modeDemoBtn').disabled = running;
  $('#modeByokBtn').disabled = running;
}

async function runFlow({ request, displayText, scenario = null }) {
  if (state.running) return;
  if (!runtime.networks.has('trustmesh-coordinator')) {
    try {
      await refreshSiteBundle();
    } catch (err) {
      addSystemMessage(`Cannot start: the published site files could not be loaded (${err?.message || err}). Serve TrustMesh over HTTP — for example "python -m http.server 8080" — and reload.`, [{ label: 'LOAD_FAILED', tone: 'red' }]);
      toast('Published site files are not available', 'error');
      return;
    }
  }
  const shownText = (displayText || request || '').trim() || DEMO_SCENARIOS[0].request;
  const runRequest = (request || shownText).trim();
  const slyData = scenario === 'site-action-dom' ? onlyNonSensitiveSly() : buildSlyData(shownText);
  const summary = runtime.routerSummary();

  state.running = true;
  state.activeScenario = scenario;
  state.typing = null;
  setRunningUI(true);
  state.messages.push({
    id: uid('msg'),
    role: 'user',
    content: shownText,
    at: Date.now(),
    meta: [{ label: summary.mode === 'demo' ? 'Zero-Key Demo' : `BYOK · ${summary.model}`, tone: 'muted' }],
  });
  renderMessages();

  try {
    const result = await runtime.run('trustmesh-coordinator', { request: runRequest, slyData, scenario });
    if (result.failed) {
      toast(result.error?.message || 'Run halted (fail-closed)', 'error', 5200);
    } else {
      toast(`Run complete · ${result.steps} agent steps · ${result.hops} peer hop${result.hops === 1 ? '' : 's'} · ${fmtMs(result.durationMs)}`, 'success', 4200);
    }
    updateWorkspaceSub();
  } catch (err) {
    addSystemMessage(`Run halted (fail-closed): ${err?.message || err}`, [{ label: err?.code || 'RUN_FAILED', tone: 'red' }, { label: 'No unverified result produced', tone: 'muted' }]);
    toast(err?.message || 'Run failed', 'error', 5200);
  } finally {
    state.running = false;
    state.activeScenario = null;
    state.typing = null;
    setRunningUI(false);
    renderMessages();
    renderStats();
  }
}

function runScenario(scenarioId) {
  if (state.running) {
    toast('A run is already in progress — answer the open prompt first.', 'warn');
    return;
  }
  const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
  if (!scenario) return;
  runFlow({ request: scenario.request, displayText: scenario.request, scenario: scenario.id });
}

function submitComposer() {
  if (state.running) {
    toast('A run is already in progress — answer the open prompt first.', 'warn');
    return;
  }
  const input = $('#chatInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  input.value = '';
  runFlow({ request: text, displayText: text, scenario: null });
}

/* ────────────────────────────── modals ────────────────────────────── */

function mountModal({ html, className = '', labelledBy = 'modalTitle' }) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop"></div><div class="modal-card ${className}" role="dialog" aria-modal="true" aria-labelledby="${labelledBy}">${html}</div>`;
  root.classList.add('is-open');
  document.body.classList.add('modal-open');
  state.modal = { cancel: null };
  const focusTarget = root.querySelector('[data-autofocus]') || root.querySelector('button');
  window.setTimeout(() => {
    if (focusTarget && document.body.contains(focusTarget)) {
      try {
        focusTarget.focus({ preventScroll: true });
      } catch {
        focusTarget.focus();
      }
    }
  }, 50);
}

function unmountModal() {
  const root = $('#modalRoot');
  if (!root) return;
  root.classList.remove('is-open');
  root.innerHTML = '';
  document.body.classList.remove('modal-open');
  state.modal = null;
}

function consentModalHtml(request) {
  const p = request.peer;
  const allowed = request.slyData.allowed || [];
  const blocked = request.slyData.blocked || [];
  const originLabel = p.sameOrigin ? `same-origin · ${originHost(p.origin)}` : originHost(p.origin);

  const complianceHtml = request.compliance
    ? `<div class="compliance-box"><span class="compliance-score">${request.compliance.score}<small>/100 · ${esc(request.compliance.grade)}</small></span><span class="compliance-meta"><strong>MVP Profile 0.3 validation passed</strong> · ${request.compliance.summary.pass} checks passed, ${request.compliance.summary.warn} warning(s), ${request.compliance.summary.fail} failure(s). The network is validated again after any redirect before a peer agent can run.</span></div>`
    : `<div class="compliance-box pending"><span class="compliance-score">pending validation</span><span class="compliance-meta"><strong>External destination.</strong> To honor consent-before-contact, the peer manifest and network definition are fetched and validated only after you approve. If validation fails, execution is refused (fail-closed).</span></div>`;

  const allowedHtml = allowed.length > 0
    ? allowed.map((f) => `<li class="field-item allowed"><span class="field-item-icon" aria-hidden="true">✓</span><span class="field-item-copy"><code class="field-code">${esc(f.field)}</code><span class="field-val">${esc(f.value)}</span></span></li>`).join('')
    : '<li class="field-empty">No private-context fields are shared with this peer.</li>';

  const blockedHtml = blocked.length > 0
    ? blocked.map((f) => `<li class="field-item blocked"><span class="field-item-icon" aria-hidden="true">✕</span><span class="field-item-copy"><code class="field-code">${esc(f.field)}</code><span class="field-val">${esc(f.valueMasked)}</span><span class="field-reason">${esc(REASON_LABELS[f.reason] || f.reason || 'blocked')}</span></span></li>`).join('')
    : '<li class="field-empty">No sensitive fields are present in this session.</li>';

  return `
    <div class="modal-scroll">
    <div class="modal-head">
      <span class="modal-icon shield" aria-hidden="true">${chromeIcon('shield')}</span>
      <div class="modal-head-copy">
        <h2 class="modal-title" id="consentTitle">Peer Trust &amp; Consent Gate</h2>
        <p class="modal-sub">An agent network wants to run in this browser tab. No request has been sent to it yet — review the destination and data boundary first.</p>
      </div>
      <button type="button" class="icon-btn modal-x" id="consentCloseBtn" aria-label="Deny and close">✕</button>
    </div>

    <div class="consent-destination">
      <div class="dest-main">
        <div class="dest-name">${esc(p.displayName || p.name)} <span class="dest-origin">${esc(originLabel)}</span></div>
        <div class="dest-url">${esc(p.networkUrl || '')}${p.manifestUrl ? ` · manifest: ${esc(p.manifestUrl)}` : ''}</div>
      </div>
      <span class="dest-tag ${p.sameOrigin ? '' : 'external'}">${p.sameOrigin ? 'same-origin peer' : 'external peer'}</span>
    </div>

    ${complianceHtml}
    <p class="consent-purpose"><strong>Purpose.</strong> ${esc(request.purpose)}</p>

    <div class="field-columns">
      <div class="field-col allowed">
        <h4>Shared via allowlist <span>${allowed.length} field${allowed.length === 1 ? '' : 's'}</span></h4>
        <ul class="field-list">${allowedHtml}</ul>
      </div>
      <div class="field-col blocked">
        <h4>Blocked by red-shield firewall <span>${blocked.length} field${blocked.length === 1 ? '' : 's'}</span></h4>
        <ul class="field-list">${blockedHtml}</ul>
      </div>
    </div>

    <div class="consent-request">
      <span>Delegated request text the peer would receive (ordinary input, not private context)</span>
      <pre>${esc(request.requestText || '—')}</pre>
    </div>

    <ul class="guarantee-list">
      <li>The peer network runs locally in your browser under your active router (${esc(request.router?.label || 'Zero-Key Demo Engine')}).</li>
      <li>Your LLM API key is never sent to the peer site or placed in the delegated request.</li>
      <li>Only the allowlisted fields above are shared. Blocked values stay in this tab and are masked in logs.</li>
      <li>Any further peer hop asks for consent again, and a redirect to another origin is treated as a new destination.</li>
    </ul>

    <label class="consent-remember" for="consentRememberChk">
      <input type="checkbox" id="consentRememberChk" />
      <span>Remember this decision for this peer in this browser session<small>Leave unchecked to be asked again on every contact (the profile default).</small></span>
    </label>
    </div>

    <div class="modal-actions">
      <button type="button" class="btn btn-deny" id="consentDenyBtn">Deny</button>
      <button type="button" class="btn btn-primary" id="consentAllowBtn" data-autofocus>Allow Once</button>
    </div>`;
}

function askPeerConsent(request) {
  return new Promise((resolve) => {
    mountModal({ html: consentModalHtml(request), className: 'modal-consent', labelledBy: 'consentTitle' });
    let settled = false;
    const finish = (decision) => {
      if (settled) return;
      settled = true;
      unmountModal();
      resolve(decision);
    };
    state.modal.cancel = () => finish({ approved: false, remember: false });
    $('#consentDenyBtn').addEventListener('click', () => finish({ approved: false, remember: false }));
    $('#consentCloseBtn').addEventListener('click', () => finish({ approved: false, remember: false }));
    $('#consentAllowBtn').addEventListener('click', () => {
      const remember = Boolean($('#consentRememberChk')?.checked);
      finish({ approved: true, remember });
    });
  });
}

function actionModalHtml(proposal) {
  let argsJson = '{}';
  try {
    argsJson = JSON.stringify(proposal.args, null, 2);
  } catch {
    argsJson = String(proposal.args);
  }
  return `
    <div class="modal-scroll">
    <div class="modal-head">
      <span class="modal-icon pen" aria-hidden="true">${chromeIcon('pen')}</span>
      <div class="modal-head-copy">
        <h2 class="modal-title" id="actionModalTitle">Site Action Confirmation</h2>
        <p class="modal-sub">deal_planner wants to run a write action on this page. Nothing has been changed yet.</p>
      </div>
      <button type="button" class="icon-btn modal-x" id="actionCloseBtn" aria-label="Reject and close">✕</button>
    </div>

    <div class="proposal-grid">
      <div class="meta-cell"><span class="meta-label">Action</span><span class="meta-value">${esc(proposal.action.name)}</span></div>
      <div class="meta-cell"><span class="meta-label">Effect</span><span class="meta-value"><span class="effect-badge effect-write">${esc(proposal.action.effect)}</span></span></div>
      <div class="meta-cell"><span class="meta-label">Destination origin</span><span class="meta-value">${esc(proposal.origin)}</span></div>
      <div class="meta-cell"><span class="meta-label">Request ID</span><span class="meta-value">${esc(proposal.requestId)}</span></div>
    </div>

    <p class="action-summary">${esc(proposal.action.description || 'No description was provided for this action.')}</p>

    <div class="args-label">Exact arguments to execute <span>validated against the action's JSON Schema</span></div>
    <pre class="args-pre">${esc(argsJson)}</pre>

    <div class="modal-note">
      ${chromeIcon('info')}
      <span>You are approving this exact payload for <strong>${esc(proposal.origin)}</strong>. The runtime owns confirmation: the handler receives the reviewed arguments unchanged. A write that fails or times out after it begins is reported as having an unknown outcome and is never retried automatically.</span>
    </div>
    </div>

    <div class="modal-actions">
      <button type="button" class="btn btn-deny" id="actionRejectBtn">Reject</button>
      <button type="button" class="btn btn-primary" id="actionApproveBtn" data-autofocus>Approve &amp; Execute</button>
    </div>`;
}

function askSiteActionConfirm(proposal) {
  return new Promise((resolve) => {
    mountModal({ html: actionModalHtml(proposal), className: 'modal-action', labelledBy: 'actionModalTitle' });
    let settled = false;
    const finish = (approved) => {
      if (settled) return;
      settled = true;
      unmountModal();
      resolve({ approved });
    };
    state.modal.cancel = () => finish(false);
    $('#actionRejectBtn').addEventListener('click', () => finish(false));
    $('#actionCloseBtn').addEventListener('click', () => finish(false));
    $('#actionApproveBtn').addEventListener('click', () => finish(true));
  });
}

/* ────────────────────────────── router drawer / BYOK ────────────────────────────── */

function readSavedRouter() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return isObject(data) ? data : null;
  } catch {
    return null;
  }
}

function writeSavedRouter(data) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* sessionStorage can be unavailable in hardened contexts */
  }
}

function removeSavedRouter() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

function loadSavedRouter() {
  const saved = readSavedRouter();
  if (saved && saved.activeMode === 'byok' && saved.apiKey && saved.baseUrl && saved.model) {
    try {
      runtime.configureRouter({
        mode: 'byok',
        providerId: saved.providerId || 'custom',
        baseUrl: saved.baseUrl,
        model: saved.model,
        apiKey: saved.apiKey,
        temperature: Number.isFinite(Number(saved.temperature)) ? Number(saved.temperature) : 0.2,
      });
      return;
    } catch {
      /* saved settings became invalid — fall back to the demo engine */
    }
  }
  runtime.configureRouter({ mode: 'demo' });
}

function applyRouterToUI() {
  if (!runtime) return;
  const summary = runtime.routerSummary();
  const isByok = summary.mode === 'byok';
  const demoBtn = $('#modeDemoBtn');
  const byokBtn = $('#modeByokBtn');
  if (demoBtn) {
    demoBtn.classList.toggle('is-active', !isByok);
    demoBtn.setAttribute('aria-pressed', String(!isByok));
  }
  if (byokBtn) {
    byokBtn.classList.toggle('is-active', isByok);
    byokBtn.setAttribute('aria-pressed', String(isByok));
  }
  const stripLabel = $('#routerStripLabel');
  const stripSub = $('#routerStripSub');
  if (stripLabel) {
    stripLabel.textContent = isByok ? summary.label : 'Zero-Key Demo Engine';
    stripLabel.title = summary.label;
  }
  if (stripSub) {
    stripSub.textContent = isByok ? `${summary.providerName} · key stays in this tab` : 'No key · local deterministic run';
  }
  const pill = $('#sessionModePill');
  if (pill) {
    pill.textContent = isByok ? `BYOK · ${summary.model}` : 'Demo engine';
    pill.parentElement?.classList.toggle('is-byok', isByok);
  }
  const hint = $('#composerHint');
  if (hint) hint.textContent = isByok ? `Enter to send · real calls to ${summary.model} via ${summary.providerName}` : 'Enter to send · Shift+Enter for a new line';
}

function renderPresets(selectedId) {
  const grid = $('#presetGrid');
  if (!grid) return;
  grid.innerHTML = ROUTER_PRESETS.map((preset) => `<button type="button" class="preset-btn ${preset.id === selectedId ? 'is-active' : ''}" data-action="preset" data-preset="${esc(preset.id)}" aria-pressed="${preset.id === selectedId}"><span class="preset-name">${esc(preset.name)}</span><span class="preset-model">${esc(preset.model)}</span></button>`).join('');
}

function updatePresetNote(presetId) {
  const preset = ROUTER_PRESETS.find((p) => p.id === presetId);
  const note = $('#routerPresetNote');
  if (!note) return;
  if (preset) {
    note.textContent = `${preset.note} Requests go straight from this browser tab to ${preset.baseUrl.replace(/^https?:\/\//, '')}.`;
    const keyInput = $('#routerApiKey');
    if (keyInput) keyInput.placeholder = preset.keyHint;
  } else {
    note.textContent = 'Choose a preset or enter any OpenAI-compatible endpoint that allows browser CORS.';
  }
}

function showRouterStatus(kind, text) {
  const el = $('#routerStatus');
  if (!el) return;
  el.hidden = false;
  el.className = `router-status ${kind}`;
  el.textContent = text;
}

function hideRouterStatus() {
  const el = $('#routerStatus');
  if (!el) return;
  el.hidden = true;
  el.textContent = '';
  el.className = 'router-status';
}

function openDrawer() {
  const r = runtime.router;
  const saved = readSavedRouter() || {};
  const providerId = r.mode === 'byok' ? r.providerId : (saved.providerId || 'deepseek');
  const preset = ROUTER_PRESETS.find((p) => p.id === providerId) || ROUTER_PRESETS[0];
  state.drawerPreset = preset.id;
  $('#routerBaseUrl').value = r.mode === 'byok' ? r.baseUrl : (saved.baseUrl || preset.baseUrl);
  $('#routerModel').value = r.mode === 'byok' ? r.model : (saved.model || preset.model);
  $('#routerApiKey').value = r.mode === 'byok' ? r.apiKey : (saved.apiKey || '');
  $('#routerTemp').value = r.mode === 'byok' ? r.temperature : (Number.isFinite(Number(saved.temperature)) && saved.temperature !== undefined ? Number(saved.temperature) : 0.2);
  $('#routerApiKey').type = 'password';
  $('#toggleKeyBtn').textContent = 'Show';
  renderPresets(preset.id);
  updatePresetNote(preset.id);
  hideRouterStatus();
  const drawer = $('#routerDrawer');
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  $('#drawerBackdrop').classList.add('is-open');
  document.body.classList.add('drawer-open');
  state.drawerOpen = true;
  window.setTimeout(() => {
    const focusEl = $('#routerBaseUrl');
    if (focusEl) focusEl.focus({ preventScroll: true });
  }, 90);
}

function closeDrawer() {
  const drawer = $('#routerDrawer');
  if (!drawer || !state.drawerOpen) return;
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  $('#drawerBackdrop').classList.remove('is-open');
  document.body.classList.remove('drawer-open');
  state.drawerOpen = false;
}

function gatherRouterForm() {
  return {
    providerId: state.drawerPreset || 'deepseek',
    baseUrl: ($('#routerBaseUrl')?.value || '').trim(),
    model: ($('#routerModel')?.value || '').trim(),
    apiKey: ($('#routerApiKey')?.value || '').trim(),
    temperature: Math.max(0, Math.min(1, Number($('#routerTemp')?.value) || 0)),
  };
}

function saveRouterFromForm() {
  const cfg = gatherRouterForm();
  if (!cfg.apiKey && cfg.providerId !== 'custom') {
    showRouterStatus('error', 'An API key is required for this provider. Paste a key with a low spending limit, or switch to Zero-Key Demo.');
    $('#routerApiKey').focus();
    return;
  }
  try {
    runtime.configureRouter({ mode: 'byok', ...cfg });
  } catch (err) {
    showRouterStatus('error', err?.message || 'Router configuration is invalid.');
    return;
  }
  writeSavedRouter({ activeMode: 'byok', ...cfg });
  applyRouterToUI();
  showRouterStatus('success', `BYOK router saved for this tab: ${runtime.routerSummary().label}. It is now the active inference path.`);
  toast(`BYOK active · ${cfg.model}`, 'success');
  window.setTimeout(closeDrawer, 620);
}

async function testRouterFromForm() {
  const cfg = gatherRouterForm();
  if (!cfg.baseUrl || !cfg.model) {
    showRouterStatus('error', 'Enter a base URL and model before testing the connection.');
    return;
  }
  const btn = $('#testRouterBtn');
  if (!btn || btn.disabled) return;
  const original = btn.textContent;
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span><span>Testing…</span>';
  showRouterStatus('info', `Sending a tiny chat completion to ${cfg.baseUrl.replace(/\/+$/, '')}/chat/completions …`);
  try {
    const res = await runtime.testRouterConnection(cfg);
    if (res.ok) showRouterStatus('success', `Connection OK · ${res.model} replied "${res.reply}" in ${res.latencyMs} ms. Save & Activate BYOK to use it.`);
    else showRouterStatus('error', `Connection failed: ${res.error}`);
  } catch (err) {
    showRouterStatus('error', `Connection failed: ${err?.message || err}`);
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
}

function switchToDemoFromDrawer() {
  runtime.configureRouter({ mode: 'demo' });
  const saved = readSavedRouter();
  if (saved) writeSavedRouter({ ...saved, activeMode: 'demo' });
  applyRouterToUI();
  showRouterStatus('success', 'Zero-Key Demo Engine is active. Saved BYOK settings stay in this tab until you delete them or close the tab.');
  toast('Zero-Key Demo Engine active', 'info');
  window.setTimeout(closeDrawer, 620);
}

function clearRouterSettings() {
  removeSavedRouter();
  runtime.configureRouter({ mode: 'demo' });
  applyRouterToUI();
  state.drawerPreset = 'deepseek';
  const preset = ROUTER_PRESETS[0];
  $('#routerBaseUrl').value = preset.baseUrl;
  $('#routerModel').value = preset.model;
  $('#routerApiKey').value = '';
  $('#routerTemp').value = '0.2';
  renderPresets('deepseek');
  updatePresetNote('deepseek');
  showRouterStatus('info', 'Saved router settings deleted. Zero-Key Demo Engine is active.');
  toast('Saved LLM router settings deleted', 'info');
}

function applyPresetToForm(presetId) {
  const preset = ROUTER_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  state.drawerPreset = presetId;
  $('#routerBaseUrl').value = preset.baseUrl;
  $('#routerModel').value = preset.model;
  renderPresets(presetId);
  updatePresetNote(presetId);
  hideRouterStatus();
}

function toggleKeyVisibility() {
  const input = $('#routerApiKey');
  const btn = $('#toggleKeyBtn');
  if (!input || !btn) return;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  btn.textContent = show ? 'Hide' : 'Show';
}

function requestMode(mode) {
  if (state.running) {
    toast('Wait for the current run to finish before switching inference mode.', 'warn');
    return;
  }
  const current = runtime.routerSummary().mode;
  if (mode === current) return;
  if (mode === 'demo') {
    runtime.configureRouter({ mode: 'demo' });
    const saved = readSavedRouter();
    if (saved) writeSavedRouter({ ...saved, activeMode: 'demo' });
    applyRouterToUI();
    toast('Zero-Key Demo Engine active', 'info');
    return;
  }
  const saved = readSavedRouter();
  if (saved && saved.apiKey && saved.baseUrl && saved.model) {
    try {
      runtime.configureRouter({
        mode: 'byok',
        providerId: saved.providerId || 'custom',
        baseUrl: saved.baseUrl,
        model: saved.model,
        apiKey: saved.apiKey,
        temperature: Number.isFinite(Number(saved.temperature)) ? Number(saved.temperature) : 0.2,
      });
      writeSavedRouter({ ...saved, activeMode: 'byok' });
      applyRouterToUI();
      toast(`BYOK active · ${runtime.routerSummary().label}`, 'success');
    } catch (err) {
      toast(err?.message || 'Saved router settings are invalid', 'error');
      openDrawer();
    }
  } else {
    toast('Add a router key to use BYOK LLM mode', 'info');
    openDrawer();
  }
}

/* ────────────────────────────── site bundle, validator & inspector ────────────────────────────── */

function currentSiteManifestUrl() {
  return new URL('./agent-manifest.json', window.location.href).href;
}

function buildInspectorFiles(bundle) {
  const files = [{
    key: 'manifest',
    label: 'agent-manifest.json',
    kind: 'manifest',
    note: 'Site manifest · public index',
    data: bundle.manifest,
    error: null,
    url: bundle.manifestUrl,
  }];
  for (const item of bundle.networks) {
    files.push({
      key: `network:${item.name}`,
      label: item.network ? `${item.name}.network.json` : `${item.name} (load failed)`,
      kind: 'network',
      note: item.network ? 'Resolved portable network definition' : `Error: ${item.error || 'unknown'}`,
      data: item.network || null,
      error: item.error || null,
      url: item.url || '',
    });
  }
  return files;
}

async function refreshSiteBundle() {
  const bundle = await loadPublishedSite(currentSiteManifestUrl());
  state.bundle = bundle;
  state.bundleError = null;
  runtime.configureSite({ manifest: bundle.manifest, manifestUrl: bundle.manifestUrl });
  for (const item of bundle.networks) {
    if (item.network) runtime.installNetwork(item.name, item.network, { url: item.url, frontAgent: item.manifestEntry?.front_agent || item.frontAgent });
  }
  state.inspectorFiles = buildInspectorFiles(bundle);
  if (!state.inspectorFiles.some((f) => f.key === state.inspectorKey)) state.inspectorKey = state.inspectorFiles[0]?.key || 'manifest';
  renderInspector();
  return bundle;
}

function runAuditFromBundle() {
  if (!state.bundle) return null;
  const audit = auditPublishedSite({ manifest: state.bundle.manifest, manifestUrl: state.bundle.manifestUrl, networks: state.bundle.networks });
  state.siteAudit = audit;
  const result = { kind: 'site', title: 'TrustMesh published site audit', url: state.bundle.manifestUrl, audit };
  state.validator.result = result;
  updateComplianceBadge(audit);
  renderValidationResult(result);
  return result;
}

function updateComplianceBadge(audit) {
  const badge = $('#complianceBadge');
  const text = $('#complianceBadgeText');
  if (!badge || !text) return;
  const ok = audit.summary.fail === 0;
  text.textContent = ok
    ? `MVP Profile 0.3 Compliant · ${audit.score}/100`
    : `MVP Profile 0.3 · ${audit.summary.fail} blocking issue${audit.summary.fail === 1 ? '' : 's'}`;
  badge.classList.toggle('is-warn', ok && audit.summary.warn > 0);
  badge.classList.toggle('is-fail', !ok);
  const stripScore = $('#stripScore');
  const stripScoreSub = $('#stripScoreSub');
  if (stripScore) stripScore.textContent = `${audit.score}/100 · ${audit.grade}`;
  if (stripScoreSub) stripScoreSub.textContent = `MVP Profile 0.3 · ${audit.summary.pass} pass · ${audit.summary.warn} warn · ${audit.summary.fail} fail`;
}

function setValidatorControlsBusy(busy) {
  const siteBtn = $('#validateSiteBtn');
  const pasteBtn = $('#validatePasteBtn');
  const urlBtn = $('#validateUrlBtn');
  if (siteBtn) {
    siteBtn.disabled = busy;
    siteBtn.innerHTML = busy ? '<span class="btn-spinner" aria-hidden="true"></span><span>Auditing…</span>' : "Check this site's manifest &amp; networks";
  }
  if (pasteBtn) {
    pasteBtn.disabled = busy;
    pasteBtn.textContent = 'Validate pasted JSON';
  }
  if (urlBtn) {
    urlBtn.disabled = busy;
    urlBtn.textContent = 'Audit URL';
  }
}

function renderValidatorPlaceholder(message, title = 'Working on it') {
  const host = $('#validatorResult');
  if (!host) return;
  host.innerHTML = `<div class="validator-placeholder"><span class="spinner" aria-hidden="true"></span><strong>${esc(title)}</strong><span>${esc(message)}</span></div>`;
}

function renderValidatorError(err) {
  const host = $('#validatorResult');
  if (!host) return;
  host.innerHTML = `<div class="validator-error"><span aria-hidden="true">✕</span><div><strong>Audit could not be completed</strong>${esc(err?.message || String(err))}<br /><br />If you opened this page from a local file, serve it over HTTP instead: <code>python -m http.server 8080</code> and open <code>http://localhost:8080/</code>. Remote sites must send <code>Access-Control-Allow-Origin</code> on their public artifacts.</div></div>`;
}

function renderValidatorMessage(html) {
  const host = $('#validatorResult');
  if (host) host.innerHTML = html;
}

function scoreTone(score) {
  if (score >= 90) return 'green';
  if (score >= 75) return 'cyan';
  if (score >= 60) return 'amber';
  return 'red';
}

function sectionHtml(section) {
  const report = section.report;
  const tone = report.score >= 90 ? 'green' : report.score >= 70 ? 'amber' : 'red';
  const checks = (report.checks || []).map((c) => {
    const icon = c.level === 'pass' ? '✓' : c.level === 'warn' ? '!' : '✕';
    return `<div class="check-item level-${esc(c.level)}"><span class="check-icon" aria-hidden="true">${icon}</span><div class="check-copy"><div class="check-head"><strong>${esc(c.title)}</strong><code class="check-id">${esc(c.id)}</code></div><p>${esc(c.message)}</p></div></div>`;
  }).join('');
  return `<section class="report-section"><div class="report-head"><div><div class="report-title">${esc(section.title)}</div>${section.url ? `<div class="report-url">${esc(section.url)}</div>` : ''}</div><span class="report-score tone-${tone}">${report.score}<span>/100 · ${esc(report.grade)}</span></span></div><div class="check-list">${checks}</div></section>`;
}

function renderValidationResult(result) {
  const host = $('#validatorResult');
  if (!host || !result || !result.audit) return;
  const audit = result.audit;
  const tone = scoreTone(audit.score);
  const verdict = audit.summary.fail > 0 ? { label: 'Non-compliant', cls: 'bad' } : audit.summary.warn > 0 ? { label: 'Compliant with warnings', cls: 'warn' } : { label: 'Fully compliant', cls: 'good' };
  const generated = new Date(audit.generatedAt || Date.now()).toLocaleString();
  const sectionsHtml = audit.sections.map(sectionHtml).join('');
  host.innerHTML = `
    <div class="result-top">
      <div class="gauge-box" role="img" aria-label="Conformance score ${audit.score} out of 100, grade ${esc(audit.grade)}">
        <svg class="gauge" viewBox="0 0 140 140" aria-hidden="true">
          <circle class="gauge-track" cx="70" cy="70" r="56" />
          <circle class="gauge-value tone-${tone}" id="gaugeValue" cx="70" cy="70" r="56" style="stroke-dasharray:${CIRCLED.toFixed(2)};stroke-dashoffset:${CIRCLED.toFixed(2)}" />
        </svg>
        <div class="gauge-center"><strong>${audit.score}</strong><span>/ 100</span><em>grade ${esc(audit.grade)}</em></div>
      </div>
      <div class="result-summary">
        <span class="result-eyebrow">Worldwide Agentic Web · MVP Profile 0.3 conformance</span>
        <h3 class="result-title">${esc(result.title || audit.title || 'Conformance audit')}</h3>
        <div class="result-url">${esc(result.url || 'Pasted JSON (validated locally)')}</div>
        <div class="verdict-row">
          <span class="verdict-badge ${verdict.cls}">${verdict.label}</span>
          <span class="count-pill pass">${audit.summary.pass} passed</span>
          <span class="count-pill warn">${audit.summary.warn} warning${audit.summary.warn === 1 ? '' : 's'}</span>
          <span class="count-pill fail">${audit.summary.fail} failed</span>
        </div>
      </div>
    </div>
    <div class="result-actions">
      <button type="button" class="btn btn-secondary btn-small" data-action="export-report">Export Markdown Report</button>
      <button type="button" class="btn btn-ghost btn-small" data-action="copy-report">Copy Markdown</button>
      <span class="result-generated">generated ${esc(generated)}</span>
    </div>
    <div class="result-sections">${sectionsHtml}</div>`;
  window.requestAnimationFrame(() => {
    const gauge = document.getElementById('gaugeValue');
    if (gauge) gauge.style.strokeDashoffset = String(CIRCLED * (1 - Math.max(0, Math.min(100, audit.score)) / 100));
  });
}

function buildConformanceMarkdown(result) {
  const audit = result.audit;
  const verdict = audit.summary.fail > 0 ? 'Non-compliant' : audit.summary.warn > 0 ? 'Compliant with warnings' : 'Fully compliant';
  const lines = [];
  lines.push('# TrustMesh Conformance Report — Worldwide Agentic Web MVP Profile 0.3', '');
  lines.push(`- **Target:** ${result.title || 'Conformance audit'}`);
  lines.push(`- **Source:** ${result.url || 'Pasted JSON (validated locally)'}`);
  lines.push(`- **Generated:** ${audit.generatedAt || new Date().toISOString()}`);
  lines.push(`- **Overall score:** ${audit.score}/100 (grade ${audit.grade})`);
  lines.push(`- **Verdict:** ${verdict}`);
  lines.push(`- **Checks:** ${audit.summary.pass} passed · ${audit.summary.warn} warnings · ${audit.summary.fail} failed`, '');
  lines.push('## Section scores', '', '| Section | Score | Grade | Pass | Warn | Fail |', '| --- | --- | --- | --- | --- | --- |');
  for (const section of audit.sections) {
    lines.push(`| ${mdCell(section.title)} | ${section.report.score}/100 | ${section.report.grade} | ${section.report.summary.pass} | ${section.report.summary.warn} | ${section.report.summary.fail} |`);
  }
  lines.push('');
  for (const section of audit.sections) {
    lines.push(`## ${section.title}${section.url ? ` — ${section.url}` : ''}`, '');
    for (const check of section.report.checks) {
      lines.push(`- [${check.level === 'pass' ? 'x' : ' '}] **${check.level.toUpperCase()}** \`${check.id}\` — ${check.title}: ${check.message}`);
    }
    lines.push('');
  }
  lines.push('---', '', 'Generated by TrustMesh — Open Agentic Web Studio (Spec Conformance Validator). Scoring: 100 − 14 per failed check − 4 per warning; any failed check makes the artifact non-compliant.');
  return `${lines.join('\n')}\n`;
}

function exportValidationReport() {
  const result = state.validator.result;
  if (!result) {
    toast('Run a validation first', 'warn');
    return;
  }
  const filename = `trustmesh-mvp03-report-${stamp()}.md`;
  downloadFile(filename, buildConformanceMarkdown(result), 'text/markdown');
  toast(`Markdown report exported · ${filename}`, 'success');
}

async function copyValidationReport() {
  const result = state.validator.result;
  if (!result) {
    toast('Run a validation first', 'warn');
    return;
  }
  const ok = await copyText(buildConformanceMarkdown(result));
  toast(ok ? 'Markdown report copied to clipboard' : 'Clipboard unavailable — use Export Markdown Report instead', ok ? 'success' : 'warn');
}

async function checkSiteFromUI() {
  if (state.validator.busy) return;
  state.validator.busy = true;
  setValidatorControlsBusy(true);
  renderValidatorPlaceholder('Fetching agent-manifest.json, resolving network definitions and running every MVP Profile 0.3 check…');
  try {
    await refreshSiteBundle();
    const audit = runAuditFromBundle();
    if (audit) toast(`Site audit complete · ${audit.score}/100 (${audit.grade})`, audit.ok ? 'success' : 'error');
  } catch (err) {
    state.bundleError = err;
    state.siteAudit = null;
    renderValidatorError(err);
    renderInspectorError(err);
    const stripScore = $('#stripScore');
    const stripScoreSub = $('#stripScoreSub');
    if (stripScore) stripScore.textContent = 'unavailable';
    if (stripScoreSub) stripScoreSub.textContent = 'Could not load public artifacts · serve over HTTP';
    toast('Could not load this site’s public artifacts', 'error');
  } finally {
    state.validator.busy = false;
    setValidatorControlsBusy(false);
  }
}

function validatePastedJson() {
  const text = ($('#validatorJson')?.value || '').trim();
  if (!text) {
    toast('Paste a manifest or network JSON first', 'warn');
    return;
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    renderValidatorMessage(`<div class="validator-error"><span aria-hidden="true">✕</span><div><strong>Invalid JSON</strong>${esc(err?.message || err)}</div></div>`);
    return;
  }
  let result;
  if (isObject(data) && Array.isArray(data.tools) && !Array.isArray(data.networks)) {
    const report = validateNetwork(data, {});
    result = { kind: 'paste', title: 'Pasted network definition', url: '', audit: auditFromReport(report, { title: 'Pasted network definition' }) };
  } else if (isObject(data) && Array.isArray(data.networks)) {
    const report = validateManifest(data, {});
    result = { kind: 'paste', title: 'Pasted agent-manifest.json', url: '', audit: auditFromReport(report, { title: 'Pasted agent-manifest.json' }) };
  } else {
    renderValidatorMessage('<div class="validator-error"><span aria-hidden="true">✕</span><div><strong>Unrecognized artifact</strong>A manifest needs a <code>networks[]</code> array; a resolved network definition needs <code>metadata</code> and <code>tools[]</code>. Use the URL audit above to validate a manifest together with its network definitions.</div></div>');
    return;
  }
  state.validator.result = result;
  renderValidationResult(result);
  toast(`Validation complete · ${result.audit.score}/100 (${result.audit.grade})`, result.audit.ok ? 'success' : 'error');
}

async function validateByUrl() {
  if (state.validator.busy) return;
  let raw = ($('#validatorUrl')?.value || '').trim();
  if (!raw) {
    toast('Enter a public agentic site URL first', 'warn');
    return;
  }
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  let url;
  try {
    url = new URL(raw);
  } catch {
    renderValidatorMessage('<div class="validator-error"><span aria-hidden="true">✕</span><div><strong>Invalid URL</strong>Enter a full site base URL such as <code>https://peer.example/agents/</code> or a network URL such as <code>https://peer.example/agents/transit</code>.</div></div>');
    return;
  }
  if (!/^https?:$/.test(url.protocol)) {
    renderValidatorMessage('<div class="validator-error"><span aria-hidden="true">✕</span><div><strong>Unsupported protocol</strong>Only http(s) URLs can be audited.</div></div>');
    return;
  }
  state.validator.busy = true;
  setValidatorControlsBusy(true);
  renderValidatorPlaceholder(`Auditing ${url.href} — fetching its manifest and network definitions with credentials omitted…`);
  try {
    let result;
    if (/\.json$/i.test(url.pathname)) {
      const res = await fetchJsonArtifact(url.href, { label: 'JSON artifact' });
      if (isObject(res.data) && Array.isArray(res.data.networks)) {
        const bundle = await loadPublishedSite(res.url || url.href);
        const audit = auditPublishedSite({ manifest: bundle.manifest, manifestUrl: bundle.manifestUrl, networks: bundle.networks });
        result = { kind: 'url', title: `Remote site audit · ${url.host}`, url: bundle.manifestUrl, audit };
      } else {
        const report = validateNetwork(res.data, {});
        result = { kind: 'url', title: `Remote network audit · ${url.host}`, url: res.url || url.href, audit: auditFromReport(report, { title: `Remote network audit · ${url.host}`, url: res.url || url.href }) };
      }
    } else {
      const basePath = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
      const manifestUrl = new URL(`${basePath}agent-manifest.json`, url.origin).href;
      const bundle = await loadPublishedSite(manifestUrl);
      const audit = auditPublishedSite({ manifest: bundle.manifest, manifestUrl: bundle.manifestUrl, networks: bundle.networks });
      result = { kind: 'url', title: `Remote site audit · ${url.host}`, url: bundle.manifestUrl, audit };
    }
    state.validator.result = result;
    renderValidationResult(result);
    toast(`Remote audit complete · ${result.audit.score}/100 (${result.audit.grade})`, result.audit.ok ? 'success' : 'error');
  } catch (err) {
    renderValidatorError(err);
  } finally {
    state.validator.busy = false;
    setValidatorControlsBusy(false);
  }
}

/* ────────────────────────────── inspector ────────────────────────────── */

function highlightJson(value) {
  const json = JSON.stringify(value, null, 2);
  const safe = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return safe.replace(/("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g, (match) => {
    let cls = 'j-num';
    if (match.startsWith('"')) cls = /:\s*$/.test(match) ? 'j-key' : 'j-str';
    else if (match === 'true' || match === 'false') cls = 'j-bool';
    else if (match === 'null') cls = 'j-null';
    return `<span class="${cls}">${match}</span>`;
  });
}

function renderInspectorError(err) {
  const nav = $('#inspectorNav');
  const code = $('#jsonCode');
  const matrix = $('#inspectorMatrix');
  if (nav) nav.innerHTML = '';
  if (code) code.innerHTML = `<span class="j-null">${esc(err?.message || 'Published artifacts could not be loaded.')}</span>`;
  if (matrix) matrix.innerHTML = `<div class="inspector-error"><strong>Permission matrix unavailable.</strong><br />${esc(err?.message || 'Serve TrustMesh over HTTP so agent-manifest.json and the network definitions can be fetched.')}<br /><br />Run <code>python -m http.server 8080</code> in the project folder and open <code>http://localhost:8080/</code>.</div>`;
}

function renderActiveJson() {
  const file = state.inspectorFiles.find((f) => f.key === state.inspectorKey) || state.inspectorFiles[0];
  const code = $('#jsonCode');
  const copyBtn = $('#copyJsonBtn');
  if (!code) return;
  if (!file) {
    code.textContent = '';
    if (copyBtn) copyBtn.disabled = true;
    return;
  }
  if (file.data === null || file.data === undefined) {
    code.innerHTML = `<span class="j-null">${esc(file.error || 'Artifact could not be loaded.')}</span>`;
    if (copyBtn) copyBtn.disabled = true;
    return;
  }
  code.innerHTML = highlightJson(file.data);
  if (copyBtn) copyBtn.disabled = false;
}

function buildMatrixHtml(bundle) {
  const manifest = bundle.manifest || {};
  const entryByName = new Map((Array.isArray(manifest.networks) ? manifest.networks : []).filter(isObject).map((e) => [e.name, e]));
  const items = (bundle.networks || []).map((item) => ({ ...item, entry: item.manifestEntry || entryByName.get(item.name) || null }));

  const agentRows = [];
  const actionRows = new Map();
  const slyRows = [];

  for (const item of items) {
    const net = item.network;
    if (!net || !Array.isArray(net.tools)) {
      agentRows.push(`<tr><td><span class="cell-agent">${esc(item.name)}</span></td><td>—</td><td><span class="role-badge role-peer">unavailable</span></td><td>${esc(item.error || 'Network definition failed to load')}</td></tr>`);
      continue;
    }
    const netName = net.metadata?.name || item.name;
    const front = net.metadata?.front_agent || item.frontAgent;
    const isPeerRole = item.entry?.role === 'peer';
    const localNames = new Set(net.tools.map((t) => t?.name).filter(Boolean));
    const declaredActions = new Map((Array.isArray(net.site_actions) ? net.site_actions : []).filter(isObject).map((a) => [a.name, a]));

    for (const tool of net.tools) {
      if (!tool || !tool.name) continue;
      const isFront = tool.name === front;
      const roleCls = isFront ? 'role-front' : isPeerRole ? 'role-peer' : 'role-internal';
      const roleLabel = isFront ? 'front' : isPeerRole ? 'peer' : 'internal';
      const refs = Array.isArray(tool.tools) ? tool.tools : [];
      const refHtml = refs.length === 0
        ? '<span class="ref-none">— none (leaf)</span>'
        : refs.map((ref) => {
          if (typeof ref === 'string') {
            if (localNames.has(ref)) return `<span class="ref-chip ref-local" title="Local agent delegation">agent: ${esc(ref)}</span>`;
            if (declaredActions.has(ref) || runtime.actions.has(ref)) return `<span class="ref-chip ref-action" title="Registered Site Action">action: ${esc(ref)}</span>`;
            return `<span class="ref-chip ref-peer" title="Peer network reference">peer: ${esc(ref)}</span>`;
          }
          if (isObject(ref) && typeof ref.url === 'string') return `<span class="ref-chip ref-mcp" title="MCP server descriptor">mcp: ${esc(ref.url)}</span>`;
          return `<span class="ref-chip ref-mcp">${esc(JSON.stringify(ref))}</span>`;
        }).join('');
      agentRows.push(`<tr><td><span class="cell-agent">${esc(tool.name)}</span><span class="cell-desc">${esc(truncateText(tool.function?.description || '', 160))}</span></td><td>${esc(netName)}</td><td><span class="role-badge ${roleCls}">${roleLabel}</span></td><td>${refHtml}</td></tr>`);
    }

    for (const [name, action] of declaredActions) {
      if (actionRows.has(name)) continue;
      actionRows.set(name, {
        name,
        network: netName,
        effect: action.effect,
        description: action.description || '',
        required: Array.isArray(action.schema?.required) ? action.schema.required : [],
      });
    }

    const sly = isObject(net.sly_data) ? net.sly_data : {};
    const allowRaw = sly.allow_cross_peer ?? sly.accepted_fields ?? sly.allowed_fields ?? sly.allow;
    const blockRaw = sly.blocked_sensitive_fields ?? sly.never_accept ?? sly.deny_fields ?? sly.blocked_fields;
    const allow = Array.isArray(allowRaw) ? allowRaw : [];
    const block = Array.isArray(blockRaw) ? blockRaw : [];
    slyRows.push(`<tr><td><span class="cell-agent">${esc(netName)}</span><span class="cell-desc">${esc(truncateText(sly.notes || sly.retention || 'Default deny across agent-site boundaries.', 140))}</span></td><td><span class="effect-badge effect-read">${esc(sly.default_policy || 'deny')}</span></td><td>${allow.length > 0 ? allow.map((f) => `<span class="ref-chip ref-action">${esc(f)}</span>`).join('') : '<span class="ref-none">none — deny all</span>'}</td><td>${block.length > 0 ? block.map((f) => `<span class="ref-chip ref-blocked">${esc(f)}</span>`).join('') : '<span class="ref-none">—</span>'}</td></tr>`);
  }

  for (const [name, action] of runtime.actions) {
    if (actionRows.has(name)) continue;
    actionRows.set(name, {
      name,
      network: 'runtime',
      effect: action.effect,
      description: action.description || '',
      required: Array.isArray(action.schema?.required) ? action.schema.required : [],
    });
  }

  const actionHtml = actionRows.size > 0
    ? Array.from(actionRows.values()).map((a) => `<tr><td><span class="cell-agent">${esc(a.name)}</span><span class="cell-desc">${esc(truncateText(a.description, 140))}</span></td><td>${esc(a.network)}</td><td><span class="effect-badge ${a.effect === 'read' ? 'effect-read' : 'effect-write'}">${esc(a.effect)}</span><span class="effect-confirm">${a.effect === 'read' ? 'runs directly · no side effects' : 'visitor confirmation required'}</span></td><td>${a.required.length > 0 ? a.required.map((r) => `<code class="check-id">${esc(r)}</code>`).join(' ') : '<span class="ref-none">none</span>'}</td></tr>`).join('')
    : '<tr><td colspan="4"><span class="ref-none">No site actions are registered or declared.</span></td></tr>';

  const slyHtml = slyRows.length > 0 ? slyRows.join('') : '<tr><td colspan="4"><span class="ref-none">No networks loaded.</span></td></tr>';

  return `
    <div class="matrix-note"><strong>${esc(manifest.site?.name || 'This site')}</strong> · spec_version <code>${esc(manifest.spec_version || '—')}</code> · license <code>${esc(manifest.site?.license || '—')}</code> · default network <code>${esc(manifest.default_network || manifest.networks?.[0]?.name || '—')}</code>. Published instructions are public by design; secrets belong behind site actions or authenticated services, never in manifests.</div>
    <div class="matrix-block">
      <h3>Delegation graph &amp; capabilities</h3>
      <div class="table-wrap"><table class="matrix-table"><colgroup><col style="width:30%"><col style="width:19%"><col style="width:13%"><col style="width:38%"></colgroup><thead><tr><th>Agent</th><th>Network</th><th>Role</th><th>May call / use</th></tr></thead><tbody>${agentRows.join('') || '<tr><td colspan="4"><span class="ref-none">No agents loaded.</span></td></tr>'}</tbody></table></div>
    </div>
    <div class="matrix-block">
      <h3>Site Actions &amp; effects</h3>
      <div class="table-wrap"><table class="matrix-table"><colgroup><col style="width:29%"><col style="width:17%"><col style="width:20%"><col style="width:34%"></colgroup><thead><tr><th>Action</th><th>Network</th><th>Effect &amp; confirmation</th><th>Required arguments</th></tr></thead><tbody>${actionHtml}</tbody></table></div>
    </div>
    <div class="matrix-block">
      <h3>sly_data boundary policy</h3>
      <div class="table-wrap"><table class="matrix-table"><colgroup><col style="width:24%"><col style="width:13%"><col style="width:28%"><col style="width:35%"></colgroup><thead><tr><th>Network</th><th>Default</th><th>May cross a peer boundary</th><th>Explicitly blocked</th></tr></thead><tbody>${slyHtml}</tbody></table></div>
      <p class="matrix-note" style="margin-top:8px">Runtime enforcement: a field is shared only when it is in the caller's cross-peer allowlist <em>and</em> accepted by the peer; anything matching a sensitive pattern is blocked even if allowlisted, and every blocked value is masked in trace logs.</p>
    </div>`;
}

function renderInspector() {
  const matrix = $('#inspectorMatrix');
  const nav = $('#inspectorNav');
  if (!state.bundle) {
    renderInspectorError(state.bundleError || new Error('Published artifacts have not been loaded yet.'));
    return;
  }
  if (nav) {
    nav.innerHTML = state.inspectorFiles.map((f) => `<button type="button" class="nav-item ${f.kind === 'network' ? 'is-network' : ''} ${f.error ? 'has-error' : ''} ${f.key === state.inspectorKey ? 'is-active' : ''}" data-action="inspector-file" data-key="${esc(f.key)}" aria-pressed="${f.key === state.inspectorKey}"><span class="nav-dot" aria-hidden="true"></span><span class="nav-name">${esc(f.label)}</span></button>`).join('');
  }
  renderActiveJson();
  if (matrix) matrix.innerHTML = buildMatrixHtml(state.bundle);
}

function selectInspectorFile(key) {
  if (!state.inspectorFiles.some((f) => f.key === key)) return;
  state.inspectorKey = key;
  $$('#inspectorNav .nav-item').forEach((btn) => {
    const active = btn.dataset.key === key;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  renderActiveJson();
}

async function copyActiveJson() {
  const file = state.inspectorFiles.find((f) => f.key === state.inspectorKey);
  if (!file || file.data == null) {
    toast('Nothing to copy for this artifact', 'warn');
    return;
  }
  const ok = await copyText(JSON.stringify(file.data, null, 2));
  toast(ok ? `Copied ${file.label} to clipboard` : 'Clipboard unavailable in this browser', ok ? 'success' : 'warn');
}

/* ────────────────────────────── tabs & events ────────────────────────────── */

function switchTab(tab) {
  if (!['studio', 'validator', 'inspector'].includes(tab)) return;
  const changed = state.activeTab !== tab;
  state.activeTab = tab;
  $$('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $$('.tab-panel').forEach((panel) => {
    panel.hidden = panel.id !== `tab-${tab}`;
  });
  if (tab === 'validator' && changed && !state.validator.result && !state.validator.busy && !state.bundleError) {
    /* initial audit already ran at boot; nothing else to do */
  }
  if (tab === 'inspector' && state.bundle) renderInspector();
  if (tab === 'studio') {
    const messages = $('#messages');
    if (messages) messages.scrollTop = messages.scrollHeight;
  }
}

function handleGlobalClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  switch (action) {
    case 'tab':
      switchTab(target.dataset.tab);
      break;
    case 'scenario':
      runScenario(target.dataset.scenario);
      break;
    case 'mode':
      requestMode(target.dataset.mode);
      break;
    case 'open-router':
      openDrawer();
      break;
    case 'close-drawer':
      closeDrawer();
      break;
    case 'modal-backdrop':
      if (state.modal && typeof state.modal.cancel === 'function') state.modal.cancel();
      break;
    case 'reset-session':
      resetSession();
      break;
    case 'clear-trace':
      clearTrace();
      break;
    case 'clear-workspace':
      clearWorkspace();
      break;
    case 'export-workspace':
      exportWorkspaceJson();
      break;
    case 'export-audit':
      invokeExportAudit();
      break;
    case 'delete-card':
      deleteCard(target.dataset.cardId);
      break;
    case 'validate-site':
      checkSiteFromUI();
      break;
    case 'validate-paste':
      validatePastedJson();
      break;
    case 'validate-url':
      validateByUrl();
      break;
    case 'export-report':
      exportValidationReport();
      break;
    case 'copy-report':
      copyValidationReport();
      break;
    case 'inspector-file':
      selectInspectorFile(target.dataset.key);
      break;
    case 'copy-json':
      copyActiveJson();
      break;
    case 'toggle-key':
      toggleKeyVisibility();
      break;
    case 'preset':
      applyPresetToForm(target.dataset.preset);
      break;
    case 'save-router':
      saveRouterFromForm();
      break;
    case 'use-demo':
      switchToDemoFromDrawer();
      break;
    case 'clear-router':
      clearRouterSettings();
      break;
    case 'test-router':
      testRouterFromForm();
      break;
    default:
      break;
  }
}

function handleGlobalKeydown(event) {
  if (event.key === 'Escape') {
    if (state.modal) {
      if (typeof state.modal.cancel === 'function') state.modal.cancel();
      event.preventDefault();
      return;
    }
    if (state.drawerOpen) {
      closeDrawer();
      event.preventDefault();
    }
    return;
  }
  if (event.key === 'Tab' && state.modal) {
    const card = document.querySelector('#modalRoot .modal-card');
    if (!card) return;
    const focusables = $$('button:not([disabled]), input:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex="-1"])', card).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !card.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

function bindEvents() {
  document.addEventListener('click', handleGlobalClick);
  document.addEventListener('keydown', handleGlobalKeydown);
  const form = $('#composer');
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitComposer();
    });
  }
  const input = $('#chatInput');
  if (input) {
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        submitComposer();
      }
    });
  }
  const urlInput = $('#validatorUrl');
  if (urlInput) {
    urlInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        validateByUrl();
      }
    });
  }
}

/* ────────────────────────────── boot ────────────────────────────── */

async function boot() {
  bindEvents();
  buildRuntime();
  window.trustmeshRuntime = runtime;
  state.messages = [welcomeMessage()];
  state.cards = [];
  state.rows = [];
  renderMessages();
  renderWorkspace();
  renderTraceEmpty();
  updateTraceCounters();
  renderStats();
  renderPresets('deepseek');
  loadSavedRouter();
  applyRouterToUI();
  renderValidatorPlaceholder('Fetching agent-manifest.json, resolving network definitions and running every MVP Profile 0.3 check…', 'Auditing this site');
  try {
    await refreshSiteBundle();
    runAuditFromBundle();
  } catch (err) {
    state.bundleError = err;
    state.siteAudit = null;
    renderInspectorError(err);
    renderValidatorError(err);
    const stripScore = $('#stripScore');
    const stripScoreSub = $('#stripScoreSub');
    if (stripScore) stripScore.textContent = 'unavailable';
    if (stripScoreSub) stripScoreSub.textContent = 'Could not load public artifacts · serve over HTTP';
  }
}

boot().catch((err) => {
  console.error('[TrustMesh] boot failure', err);
  const host = document.getElementById('validatorResult');
  if (host) renderValidatorError(err);
});
