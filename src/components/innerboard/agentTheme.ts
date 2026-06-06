import type { Agent } from "@/lib/innerboard/types";

export type AccentColors = {
  /** Solid accent (rings, text highlights). */
  base: string;
  /** Translucent accent for glows/backgrounds. */
  soft: string;
};

/**
 * Explicit color values keyed by the accent token on each agent. Using inline
 * style values (instead of dynamic Tailwind class names) keeps these reliable
 * regardless of Tailwind's content scanning.
 */
export const ACCENTS: Record<string, AccentColors> = {
  emerald: { base: "#34d399", soft: "rgba(52, 211, 153, 0.18)" },
  orange: { base: "#fb923c", soft: "rgba(251, 146, 60, 0.18)" },
  amber: { base: "#fbbf24", soft: "rgba(251, 191, 36, 0.18)" },
  rose: { base: "#fb7185", soft: "rgba(251, 113, 133, 0.18)" },
  fuchsia: { base: "#e879f9", soft: "rgba(232, 121, 249, 0.18)" },
  sky: { base: "#38bdf8", soft: "rgba(56, 189, 248, 0.18)" },
  violet: { base: "#a78bfa", soft: "rgba(167, 139, 250, 0.18)" },
  cyan: { base: "#22d3ee", soft: "rgba(34, 211, 238, 0.18)" },
};

export function accentFor(agent: Agent): AccentColors {
  return ACCENTS[agent.accent] ?? ACCENTS.violet;
}
