import type { AgentId } from "./types";

/**
 * Per-agent GraphN endpoint configuration (server-side only).
 *
 * The conversation model is: the browser transcribes the user's speech to
 * text, then each speaking agent has its OWN GraphN endpoint that receives
 * that text and returns the agent's reply (text, optionally with audio).
 *
 * Configure one URL per agent via env, e.g.:
 *   GRAPHN_AGENT_VITALIA_URL=https://graphn.example.com/agents/vitalia
 *
 * The main council flow uses GRAPHN_SYNC_URL + webhook streaming instead.
 */
export function getAgentEndpoint(agentId: AgentId): string {
  const key = `GRAPHN_AGENT_${agentId.toUpperCase()}_URL`;
  return (process.env[key] ?? "").trim();
}

export function getGraphnApiKey(): string {
  return (process.env.GRAPHN_API_KEY ?? "").trim();
}

export function isAgentConfigured(agentId: AgentId): boolean {
  return getAgentEndpoint(agentId).length > 0;
}

// --- GraphN council workflow (single sync endpoint) ----------------------

export function getGraphnSyncUrl(): string {
  return (process.env.GRAPHN_SYNC_URL ?? "").trim();
}

export function getGraphnToken(): string {
  // Accept either name; the project's .env uses GRAPHN_API_KEY.
  return (process.env.GRAPHN_TOKEN ?? process.env.GRAPHN_API_KEY ?? "").trim();
}

/** Workflow that interrupts/cancels a running council session. */
export function getGraphnInterruptUrl(): string {
  return (process.env.GRAPHN_INTERRUPT_URL ?? "").trim();
}

/** Run the council via the real GraphN workflow when both URL + token exist. */
export function isGraphnWorkflowConfigured(): boolean {
  return getGraphnSyncUrl().length > 0 && getGraphnToken().length > 0;
}

/**
 * Public base URL of THIS app, reachable by GraphN's servers (e.g. an ngrok /
 * cloudflared tunnel for local dev). Required for live webhook streaming;
 * without it we fall back to a blocking sync call replayed over SSE.
 */
export function getPublicBaseUrl(): string {
  return (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
}
