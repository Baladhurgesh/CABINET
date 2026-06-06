"use client";

import type { Agent, AgentState } from "@/lib/innerboard/types";
import { accentFor } from "./agentTheme";

type Props = {
  agent: Agent;
  state: AgentState;
  size?: number;
};

/**
 * Isolated avatar component. Today it renders an animated emoji medallion;
 * swap the inner content for a video/lip-synced avatar later without touching
 * the rest of the UI.
 */
export function AgentAvatar({ agent, state, size = 56 }: Props) {
  const accent = accentFor(agent);
  const speaking = state === "speaking";
  const thinking = state === "thinking";
  const blocked = state === "blocked";

  const ringColor = blocked ? "#f87171" : accent.base;

  return (
    <div
      className={`relative flex items-center justify-center rounded-full ${
        speaking ? "anim-speaking" : thinking ? "anim-thinking" : ""
      } ${blocked ? "anim-blocked" : ""}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 25%, ${accent.soft}, rgba(255,255,255,0.02))`,
        border: `1.5px solid ${ringColor}`,
        boxShadow: speaking
          ? `0 0 22px ${accent.soft}`
          : thinking
            ? `0 0 14px ${accent.soft}`
            : "none",
      }}
    >
      <span style={{ fontSize: size * 0.46, lineHeight: 1 }}>
        {agent.emoji}
      </span>
      {speaking && (
        <span
          className="absolute inset-0 rounded-full"
          style={{ border: `1.5px solid ${accent.base}`, opacity: 0.4 }}
        />
      )}
    </div>
  );
}
