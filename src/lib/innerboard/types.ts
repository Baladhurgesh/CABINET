export type AgentId =
  | "vitalia"
  | "maven"
  | "sterling"
  | "ember"
  | "guardian"
  | "moderator"
  | "operator";

export type Agent = {
  id: AgentId;
  name: string;
  emoji: string;
  /** Optional portrait in /public used instead of the emoji on the Stage. */
  image?: string;
  domain: string;
  shortLabel: string;
  personality: string;
  /** Tailwind-friendly accent token used for glow/ring styling. */
  accent: string;
};

export type AgentState =
  | "idle"
  | "thinking"
  | "queued"
  | "speaking"
  | "done"
  | "blocked"
  | "error";

export type DebateRound =
  | "round1"
  | "round2"
  | "guardian"
  | "moderator"
  | "operator";

export type AudioStatus =
  | "idle"
  | "loading"
  | "ready"
  | "playing"
  | "done"
  | "error";

export type DebateMessage = {
  id: string;
  round: DebateRound;
  agentId: AgentId;
  text: string;
  /** Optional rebuttal/relationship target, e.g. Sterling -> Maven. */
  targetAgentId?: AgentId;
  audioUrl?: string;
  audioStatus?: AudioStatus;
};

export type SecuritySeverity = "safe" | "sensitive" | "warning" | "blocked";

export type SecurityEvent = {
  id: string;
  severity: SecuritySeverity;
  title: string;
  description: string;
  attackType?: string;
};

export type CouncilSummary = {
  consensus?: string;
  mainTension?: string;
  recommendation?: string;
  whatUserMustDecide?: string;
  watchOutFor?: string;
  nextAction?: string;
};

export type CouncilRunRequest = {
  question: string;
};

export type CouncilRunResponse = {
  messages: DebateMessage[];
  securityEvents: SecurityEvent[];
  /** Either a structured summary object or a plain text fallback. */
  summary?: CouncilSummary | string;
};

/**
 * One exchange in the chat-style Console: the user's question plus the
 * council's spoken debate and final recommendation for that turn.
 */
export type ChatTurn = {
  id: string;
  question: string;
  messages: DebateMessage[];
  summary: CouncilSummary | string | null;
  /** True while this turn is still streaming/deliberating. */
  pending: boolean;
};

/**
 * A saved chat with the council — a list of turns the user can revisit and
 * continue later. Persisted client-side so previous conversations show up.
 */
export type Conversation = {
  id: string;
  title: string;
  turns: ChatTurn[];
  updatedAt: number;
};

/** High-level lifecycle of the whole council experience. */
export type CouncilStatus =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "complete";

export const ROUND_META: Record<
  DebateRound,
  { label: string; order: number }
> = {
  round1: { label: "Round 1 · Initial Positions", order: 0 },
  round2: { label: "Round 2 · Rebuttals", order: 1 },
  guardian: { label: "Guardian Check", order: 2 },
  moderator: { label: "Moderator Summary", order: 3 },
  operator: { label: "Operator Plan", order: 4 },
};
