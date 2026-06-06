"use client";

import type { Agent, AgentState } from "@/lib/innerboard/types";
import { AgentAvatar } from "./AgentAvatar";
import { StateBadge } from "./StateBadge";
import { accentFor } from "./agentTheme";

type Props = {
  agent: Agent;
  state: AgentState;
};

export function AgentCard({ agent, state }: Props) {
  const accent = accentFor(agent);
  const speaking = state === "speaking";
  const blocked = state === "blocked";
  const dimmed = state === "idle";

  const borderColor = speaking
    ? accent.base
    : blocked
      ? "#f87171"
      : "rgba(255,255,255,0.1)";

  return (
    <div
      className={`glass relative flex flex-col gap-3 rounded-2xl p-4 transition-all duration-300 ${
        dimmed ? "opacity-55" : "opacity-100"
      }`}
      style={{
        borderColor,
        boxShadow: speaking
          ? `0 0 30px ${accent.soft}`
          : blocked
            ? "0 0 26px rgba(248,113,113,0.25)"
            : undefined,
        transform: speaking ? "translateY(-3px)" : undefined,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <AgentAvatar agent={agent} state={state} size={52} />
        <StateBadge state={state} />
      </div>

      <div>
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-white">{agent.name}</h3>
        </div>
        <p
          className="text-xs font-medium"
          style={{ color: accent.base }}
        >
          {agent.domain}
        </p>
      </div>

      <p className="text-[11px] leading-relaxed text-white/55">
        {agent.personality}
      </p>
    </div>
  );
}
