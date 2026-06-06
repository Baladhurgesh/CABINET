import type {
  AgentId,
  CouncilRunResponse,
  CouncilSummary,
  DebateMessage,
  DebateRound,
  SecurityEvent,
} from "./types";

/**
 * Normalized council stream events. GraphN's notify_frontend webhook is
 * translated into this shape so the client only deals with one vocabulary.
 *
 * This module is import-safe on the client AND the server (no node-only deps).
 */
export type CouncilStreamEvent =
  | { kind: "session_started"; decision?: string }
  | { kind: "message"; message: DebateMessage }
  | { kind: "round_complete"; round: number }
  | { kind: "security"; event: SecurityEvent }
  | { kind: "summary"; summary: CouncilSummary }
  | { kind: "interrupted" }
  | { kind: "error"; message: string }
  | { kind: "done" };

/** The four debate advisors in GraphN Personal Council v2. */
const ADVISORS: AgentId[] = ["vitalia", "maven", "sterling", "ember"];

export function resolveAdvisor(name: unknown): AgentId | null {
  if (typeof name !== "string") return null;
  const v = name.trim().toLowerCase();
  if (v.includes("sentinel")) return "guardian";
  return ADVISORS.find((a) => v.includes(a)) ?? null;
}

type LooseRecord = Record<string, unknown>;

function asRecord(value: unknown): LooseRecord {
  return value && typeof value === "object" ? (value as LooseRecord) : {};
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Build a speakable line from an advisor's JSON payload (headline + reasoning). */
export function advisorTextFromPayload(payload: unknown): string | undefined {
  if (typeof payload === "string") return payload.trim() || undefined;
  const p = asRecord(payload);
  const headline = str(p.headline);
  const reasoning = str(p.reasoning);
  if (headline && reasoning) return `${headline} ${reasoning}`;
  return headline || reasoning || str(p.recommendation) || undefined;
}

/** Map the Moderator's JSON payload into our CouncilSummary panel shape. */
export function summaryFromModerator(payload: unknown): CouncilSummary | undefined {
  if (typeof payload === "string") {
    return payload.trim() ? { recommendation: payload.trim() } : undefined;
  }
  const m = asRecord(payload);
  if (Object.keys(m).length === 0) return undefined;
  const consensus = asRecord(m.consensus);
  const tension = asRecord(m.core_tension);
  const summary: CouncilSummary = {
    consensus: str(consensus.summary) || str(m.headline) || undefined,
    mainTension: str(tension.summary) || undefined,
    recommendation: str(m.synthesized_path) || str(m.headline) || undefined,
    whatUserMustDecide: str(m.what_only_you_can_decide) || undefined,
    watchOutFor: str(m.biggest_risk) || undefined,
    nextAction: str(m.overall_lean) || undefined,
  };
  return Object.values(summary).some(Boolean) ? summary : undefined;
}

function moderatorText(payload: unknown): string | undefined {
  if (typeof payload === "string") return payload.trim() || undefined;
  const m = asRecord(payload);
  return str(m.headline) || str(m.synthesized_path) || undefined;
}

/** Moderator FRAME mode JSON (v2): decision_summary + council_brief. */
function moderatorBriefText(payload: unknown): string | undefined {
  if (typeof payload === "string") return payload.trim() || undefined;
  const m = asRecord(payload);
  const summary = str(m.decision_summary);
  const brief = str(m.council_brief);
  if (summary && brief) return `${summary} ${brief}`;
  return summary || brief || str(m.headline) || undefined;
}

/** Sentinel screening result from apply_input_guard (input_screened event). */
function securityFromScreened(
  payload: unknown,
  sessionId?: string,
): SecurityEvent[] {
  const p = asRecord(payload);
  const risk = str(p.risk_level).toLowerCase();
  const safe = p.safe !== false;
  const attackTypes = Array.isArray(p.attack_types)
    ? (p.attack_types as unknown[]).map(String).filter(Boolean)
    : [];
  const removed = Array.isArray(p.removed)
    ? (p.removed as unknown[]).map(String).filter(Boolean)
    : [];

  let severity: SecurityEvent["severity"] = "safe";
  if (!safe || risk === "high") severity = "blocked";
  else if (risk === "medium") severity = "warning";
  else if (risk === "low" || attackTypes.length > 0) severity = "sensitive";

  const notice = str(p.user_notice);
  const description =
    notice ||
    (removed.length > 0
      ? `Removed suspicious fragments: ${removed.join(", ")}`
      : "Sentinel reviewed your input before the council deliberated.");

  return [
    {
      id: `screened_${sessionId ?? "unknown"}`,
      severity,
      title: safe ? "Input screened" : "Suspicious input sanitized",
      description,
      attackType: attackTypes.length > 0 ? attackTypes.join(", ") : undefined,
    },
  ];
}

function roundId(round: number): DebateRound {
  return round >= 2 ? "round2" : "round1";
}

/**
 * Webhook body GraphN POSTs to our callback_url (notify_frontend v2).
 * Events: session_started, input_screened, moderator_brief, advisor_thought,
 * round_complete, final_verdict, session_interrupted.
 */
export type CouncilWebhookBody = {
  session_id?: string;
  event?: string;
  round?: number;
  timestamp?: number;
  advisor?: string;
  payload?: unknown;
};

/** Translate one GraphN webhook event into zero or more stream events. */
export function webhookEventToStream(
  body: CouncilWebhookBody,
): CouncilStreamEvent[] {
  const round = typeof body.round === "number" ? body.round : 1;

  switch (body.event) {
    case "session_started": {
      const decision = str(asRecord(body.payload).decision) || undefined;
      return [{ kind: "session_started", decision }];
    }
    case "input_screened":
      return securityFromScreened(body.payload, body.session_id).map((event) => ({
        kind: "security" as const,
        event,
      }));
    case "moderator_brief": {
      const text = moderatorBriefText(body.payload);
      if (!text) return [];
      const rid = roundId(round);
      return [
        {
          kind: "message",
          message: {
            id: `moderator_frame_${rid}`,
            round: rid,
            agentId: "moderator",
            text,
            audioStatus: "idle",
          },
        },
      ];
    }
    case "advisor_thought": {
      const agentId = resolveAdvisor(body.advisor);
      const text = advisorTextFromPayload(body.payload);
      if (!agentId || !text) return [];
      const rid = roundId(round);
      return [
        {
          kind: "message",
          message: {
            id: `${rid}_${agentId}`,
            round: rid,
            agentId,
            text,
            audioStatus: "idle",
          },
        },
      ];
    }
    case "round_complete":
      return [{ kind: "round_complete", round }];
    case "final_verdict": {
      const events: CouncilStreamEvent[] = [];
      const text = moderatorText(body.payload);
      if (text) {
        events.push({
          kind: "message",
          message: {
            id: "moderator_final",
            round: "moderator",
            agentId: "moderator",
            text,
            audioStatus: "idle",
          },
        });
      }
      const summary = summaryFromModerator(body.payload);
      if (summary) events.push({ kind: "summary", summary });
      events.push({ kind: "done" });
      return events;
    }
    case "session_interrupted":
      return [{ kind: "interrupted" }, { kind: "done" }];
    default:
      return [];
  }
}

/**
 * Turn a complete CouncilRunResponse (from a blocking GraphN sync call or the
 * mock orchestrator) into an ordered list of stream events, so the same
 * SSE-driven UI can replay it progressively.
 */
export function councilResponseToEvents(
  resp: CouncilRunResponse,
): CouncilStreamEvent[] {
  const events: CouncilStreamEvent[] = [{ kind: "session_started" }];

  for (const e of resp.securityEvents ?? []) {
    events.push({ kind: "security", event: e });
  }
  for (const m of resp.messages) {
    events.push({
      kind: "message",
      message: { ...m, audioStatus: m.audioStatus ?? "idle" },
    });
  }
  if (resp.summary) {
    const summary: CouncilSummary =
      typeof resp.summary === "string"
        ? { recommendation: resp.summary }
        : resp.summary;
    events.push({ kind: "summary", summary });
  }
  events.push({ kind: "done" });
  return events;
}
