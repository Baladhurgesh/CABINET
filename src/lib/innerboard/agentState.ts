import { AGENTS, ADVISOR_IDS } from "./agents";
import type {
  AgentId,
  AgentState,
  AudioStatus,
  DebateMessage,
  SecurityEvent,
} from "./types";

export type DeriveStateArgs = {
  phase: "idle" | "thinking" | "active" | "complete";
  messages: DebateMessage[];
  audioStatuses: Record<string, AudioStatus>;
  currentSpeakerId: AgentId | null;
  securityEvents: SecurityEvent[];
};

/**
 * Single source of truth for each agent's visual state. Priority order:
 * speaking > blocked (guardian) > done > queued > thinking > idle.
 * Exactly one agent can ever be `speaking` because there is a single
 * currentSpeakerId driven by the audio queue.
 */
export function deriveAgentStates({
  phase,
  messages,
  audioStatuses,
  currentSpeakerId,
  securityEvents,
}: DeriveStateArgs): Record<AgentId, AgentState> {
  const hasBlocked = securityEvents.some((e) => e.severity === "blocked");

  const result = {} as Record<AgentId, AgentState>;

  for (const agent of AGENTS) {
    const agentMessages = messages.filter((m) => m.agentId === agent.id);
    const statuses = agentMessages.map(
      (m) => audioStatuses[m.id] ?? m.audioStatus ?? "idle",
    );

    let state: AgentState = "idle";

    if (agent.id === currentSpeakerId) {
      state = "speaking";
    } else if (statuses.some((s) => s === "error")) {
      state = "error";
    } else if (agent.id === "guardian" && hasBlocked && phase !== "thinking") {
      state = "blocked";
    } else if (agentMessages.length > 0 && statuses.every((s) => s === "done")) {
      state = "done";
    } else if (agentMessages.length > 0) {
      state = "queued";
    } else if (phase === "thinking" && ADVISOR_IDS.includes(agent.id)) {
      state = "thinking";
    } else {
      state = "idle";
    }

    result[agent.id] = state;
  }

  return result;
}
