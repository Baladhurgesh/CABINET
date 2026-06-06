import { randomUUID } from "node:crypto";
import { getGraphnSyncUrl, getGraphnToken } from "./graphnConfig";
import type {
  AgentId,
  CouncilRunResponse,
  CouncilSummary,
  DebateMessage,
  DebateRound,
  SecurityEvent,
  SecuritySeverity,
} from "./types";

/**
 * Calls the real GraphN council workflow (single sync endpoint) server-side.
 *
 *   POST {GRAPHN_SYNC_URL}
 *   Authorization: Bearer {GRAPHN_TOKEN}
 *   { "input": { session_id, transcript, context? }, "background": false }
 *
 * We send a pre-transcribed `transcript` (the browser already does STT via
 * ElevenLabs Scribe). The response is normalized into our CouncilRunResponse.
 *
 * Personal Council v2: Sentinel screens input, Moderator frames each round,
 * four advisors debate (with Redactor scrubbing), then Moderator synthesizes.
 * Live runs use background:true + callback_url; sync is only for debugging.
 */
/**
 * Low-level POST to the GraphN council sync endpoint. `background:false` blocks
 * until the workflow finishes and returns the full result envelope;
 * `background:true` returns a 202-style job stub immediately and the workflow
 * streams events to its `callback_url`.
 */
export async function postGraphnWorkflow(
  input: Record<string, unknown>,
  background: boolean,
): Promise<unknown> {
  const url = getGraphnSyncUrl();
  const token = getGraphnToken();

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ input, background }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`GraphN workflow error (${res.status}): ${detail}`);
  }

  const raw = await res.json();
  if ((process.env.GRAPHN_DEBUG ?? "") === "1") {
    console.log("[graphn] raw response:", JSON.stringify(raw, null, 2));
  }
  return raw;
}

export async function runGraphnCouncil(
  transcript: string,
  context?: string,
  sessionId?: string,
): Promise<CouncilRunResponse> {
  const raw = await postGraphnWorkflow(
    {
      session_id: sessionId ?? randomUUID(),
      transcript,
      ...(context ? { context } : {}),
    },
    false,
  );
  return mapGraphnResponse(raw);
}

const KNOWN_AGENTS: AgentId[] = [
  "vitalia",
  "maven",
  "sterling",
  "ember",
  "guardian",
  "moderator",
  "operator",
];
const KNOWN_ROUNDS: DebateRound[] = [
  "round1",
  "round2",
  "guardian",
  "moderator",
  "operator",
];

function resolveAgentId(value: unknown): AgentId | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  if (v.includes("sentinel")) return "guardian";
  const direct = KNOWN_AGENTS.find((a) => a === v);
  if (direct) return direct;
  const byName = KNOWN_AGENTS.find((a) => v.includes(a));
  return byName ?? null;
}

function resolveRound(value: unknown): DebateRound {
  if (typeof value === "string") {
    const v = value.trim().toLowerCase().replace(/[\s-]+/g, "");
    const match = KNOWN_ROUNDS.find((r) => v.includes(r));
    if (match) return match;
    if (v.includes("rebuttal")) return "round2";
    if (v.includes("position") || v.includes("initial")) return "round1";
    if (v.includes("summary")) return "moderator";
    if (v.includes("plan") || v.includes("action")) return "operator";
    if (v.includes("security") || v.includes("guard")) return "guardian";
  }
  return "round1";
}

type LooseRecord = Record<string, unknown>;

function asRecord(value: unknown): LooseRecord {
  return value && typeof value === "object" ? (value as LooseRecord) : {};
}

function firstString(...values: unknown[]): string | undefined {
  for (const v of values) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

function normalizeMessage(item: unknown, index: number): DebateMessage | null {
  const m = asRecord(item);
  const agentId = resolveAgentId(
    m.agentId ?? m.agent_id ?? m.agent ?? m.speaker ?? m.role,
  );
  const text = firstString(m.text, m.content, m.message, m.reply);
  if (!agentId || !text) return null;
  return {
    id: firstString(m.id, m.message_id) ?? `graphn_${index}`,
    round: resolveRound(m.round ?? m.phase ?? m.stage),
    agentId,
    text,
    targetAgentId:
      resolveAgentId(m.targetAgentId ?? m.target_agent_id ?? m.target) ??
      undefined,
    audioUrl: firstString(m.audioUrl, m.audio_url),
    audioStatus: "idle",
  };
}

function normalizeSecurity(
  item: unknown,
  index: number,
): SecurityEvent | null {
  const e = asRecord(item);
  const title = firstString(e.title, e.name, e.event);
  if (!title) return null;
  const sevRaw = firstString(e.severity, e.level)?.toLowerCase();
  const severity: SecuritySeverity =
    sevRaw === "blocked" ||
    sevRaw === "warning" ||
    sevRaw === "sensitive" ||
    sevRaw === "safe"
      ? sevRaw
      : "safe";
  return {
    id: firstString(e.id) ?? `graphn_sec_${index}`,
    severity,
    title,
    description: firstString(e.description, e.detail, e.message) ?? "",
    attackType: firstString(e.attackType, e.attack_type, e.type),
  };
}

function normalizeSummary(
  value: unknown,
): CouncilSummary | string | undefined {
  if (typeof value === "string") return value.trim() || undefined;
  const s = asRecord(value);
  if (Object.keys(s).length === 0) return undefined;
  const summary: CouncilSummary = {
    consensus: firstString(s.consensus),
    mainTension: firstString(s.mainTension, s.main_tension, s.tension),
    recommendation: firstString(s.recommendation),
    whatUserMustDecide: firstString(
      s.whatUserMustDecide,
      s.what_user_must_decide,
      s.decision,
    ),
    watchOutFor: firstString(s.watchOutFor, s.watch_out_for, s.risks),
    nextAction: firstString(s.nextAction, s.next_action, s.action),
  };
  return Object.values(summary).some(Boolean) ? summary : undefined;
}

/**
 * Real "Personal Council" output schema (confirmed from the GraphN workspace
 * via `build_result`):
 *
 *   {
 *     session_id, decision, interrupted,
 *     round_1: { vitalia, maven, sterling, ember },   // each = advisor JSON
 *     round_2: { vitalia, maven, sterling, ember } | null,
 *     moderator: { ...synthesis JSON } | null
 *   }
 *
 * Each advisor JSON has { advisor, domain, recommendation, headline, reasoning,
 * ... }. The moderator JSON has { decision_summary, overall_lean, headline,
 * consensus, core_tension, synthesized_path, what_only_you_can_decide,
 * biggest_risk, ... }.
 */
const COUNCIL_ADVISORS: AgentId[] = ["vitalia", "maven", "sterling", "ember"];

function advisorText(obj: LooseRecord): string | undefined {
  const headline = firstString(obj.headline);
  const reasoning = firstString(obj.reasoning);
  if (headline && reasoning) return `${headline} ${reasoning}`;
  return headline ?? reasoning ?? firstString(obj.recommendation);
}

function mapRoundMessages(
  round: LooseRecord,
  roundId: DebateRound,
): DebateMessage[] {
  const out: DebateMessage[] = [];
  for (const key of COUNCIL_ADVISORS) {
    const obj = asRecord(round[key]);
    const text = advisorText(obj);
    if (!text) continue;
    out.push({
      id: `${roundId}_${key}`,
      round: roundId,
      agentId: key,
      text,
      audioStatus: "idle",
    });
  }
  return out;
}

function mapCouncilResult(council: LooseRecord): CouncilRunResponse {
  const messages: DebateMessage[] = [];
  messages.push(...mapRoundMessages(asRecord(council.round_1), "round1"));
  if (council.round_2) {
    messages.push(...mapRoundMessages(asRecord(council.round_2), "round2"));
  }

  const mod = asRecord(council.moderator);
  let summary: CouncilSummary | undefined;
  if (Object.keys(mod).length > 0) {
    const consensus = asRecord(mod.consensus);
    const tension = asRecord(mod.core_tension);
    summary = {
      consensus: firstString(consensus.summary, mod.headline),
      mainTension: firstString(tension.summary),
      recommendation: firstString(mod.synthesized_path, mod.headline),
      whatUserMustDecide: firstString(mod.what_only_you_can_decide),
      watchOutFor: firstString(mod.biggest_risk),
      nextAction: firstString(mod.overall_lean),
    };
    const modText = firstString(mod.headline, mod.synthesized_path);
    if (modText) {
      messages.push({
        id: "moderator_final",
        round: "moderator",
        agentId: "moderator",
        text: modText,
        audioStatus: "idle",
      });
    }
  }

  if (messages.length === 0 && !summary) {
    throw new Error("Empty GraphN council result");
  }
  return { messages, securityEvents: [], summary };
}

export function mapGraphnResponse(raw: unknown): CouncilRunResponse {
  const root = asRecord(raw);
  // Sync envelope is { id, status, output, error }; the workflow's declared
  // output is { result: <council_result> }.
  const output = asRecord(root.output ?? root);
  const council = asRecord(output.result ?? output ?? root.result);

  // Preferred path: the confirmed Personal Council schema.
  if (council.round_1 || council.round_2 || council.moderator) {
    return mapCouncilResult(council);
  }

  // Fallback: lenient generic shape (kept for resilience).
  const body = asRecord(root.output ?? root.result ?? root.data ?? root);

  const rawMessages =
    body.messages ?? body.debate ?? body.council ?? body.turns ?? [];
  const messages = Array.isArray(rawMessages)
    ? rawMessages
        .map((m, i) => normalizeMessage(m, i))
        .filter((m): m is DebateMessage => m !== null)
    : [];

  const rawSecurity =
    body.securityEvents ?? body.security_events ?? body.security ?? [];
  const securityEvents = Array.isArray(rawSecurity)
    ? rawSecurity
        .map((e, i) => normalizeSecurity(e, i))
        .filter((e): e is SecurityEvent => e !== null)
    : [];

  const summary = normalizeSummary(body.summary ?? body.recommendation);

  if (messages.length === 0 && !summary) {
    throw new Error(
      "Unrecognized GraphN response shape (no messages or summary found)",
    );
  }

  return { messages, securityEvents, summary };
}
