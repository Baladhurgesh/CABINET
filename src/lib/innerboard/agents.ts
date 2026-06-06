import type { Agent, AgentId } from "./types";

export const AGENTS: Agent[] = [
  {
    id: "vitalia",
    name: "Vitalia",
    emoji: "🌿",
    image: "/vitalia.png",
    domain: "Health & Wellbeing",
    shortLabel: "Body & Mind",
    personality: "Calm, grounded, protective of health and energy.",
    accent: "emerald",
  },
  {
    id: "maven",
    name: "Maven",
    emoji: "🔥",
    image: "/maven.png",
    domain: "Career & Ambition",
    shortLabel: "Ambition",
    personality: "Strategic, bold, opportunity-driven.",
    accent: "orange",
  },
  {
    id: "sterling",
    name: "Sterling",
    emoji: "💰",
    image: "/sterling.png",
    domain: "Finance & Risk",
    shortLabel: "Risk",
    personality: "Precise, numbers-driven, downside-aware.",
    accent: "amber",
  },
  {
    id: "ember",
    name: "Ember",
    emoji: "❤️",
    image: "/ember.png",
    domain: "Relations & Emotional Connection",
    shortLabel: "Connection",
    personality: "Empathetic, emotionally intelligent, human-centered.",
    accent: "rose",
  },
  {
    id: "guardian",
    name: "Guardian",
    emoji: "🛡️",
    domain: "Security & Privacy",
    shortLabel: "Security",
    personality:
      "Sentinel screens untrusted input; Redactor scrubs outputs before they reach you.",
    accent: "sky",
  },
  {
    id: "moderator",
    name: "Moderator",
    emoji: "🎙️",
    domain: "Synthesis",
    shortLabel: "Summary",
    personality: "Neutral, clear, synthesizes the debate.",
    accent: "violet",
  },
  {
    id: "operator",
    name: "Operator",
    emoji: "⚙️",
    domain: "Execution",
    shortLabel: "Action",
    personality: "Turns decisions into concrete next steps.",
    accent: "cyan",
  },
];

/**
 * Advisors in GraphN Personal Council v2.0. Sentinel (input guard) and Redactor
 * (output scrub) run in the background; only these four speak in debate rounds.
 */
export const ADVISOR_IDS: AgentId[] = ["vitalia", "maven", "sterling", "ember"];

/**
 * The only agents that speak out loud and light up on the Stage.
 * Guardian (security) runs silently in the background; Moderator (synthesis)
 * and Operator (execution) output appears in the Console only.
 */
export const SPEAKING_AGENT_IDS: AgentId[] = ADVISOR_IDS;

/** Agents shown as glowing orbs on the immersive Stage. */
export const STAGE_AGENTS: Agent[] = AGENTS.filter((a) =>
  SPEAKING_AGENT_IDS.includes(a.id),
);

export function isSpeakingAgent(id: AgentId): boolean {
  return SPEAKING_AGENT_IDS.includes(id);
}

const AGENT_MAP: Record<AgentId, Agent> = AGENTS.reduce(
  (acc, agent) => {
    acc[agent.id] = agent;
    return acc;
  },
  {} as Record<AgentId, Agent>,
);

export function getAgent(id: AgentId): Agent {
  return AGENT_MAP[id];
}
