"use client";

import { AGENTS } from "@/lib/innerboard/agents";
import type { AgentId, AgentState } from "@/lib/innerboard/types";
import { AgentCard } from "./AgentCard";

type Props = {
  agentStates: Record<AgentId, AgentState>;
};

export function CouncilRoom({ agentStates }: Props) {
  return (
    <section className="glass-strong rounded-3xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-white/60">
          The Council Chamber
        </h2>
        <span className="text-xs text-white/40">{AGENTS.length} voices</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {AGENTS.map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            state={agentStates[agent.id] ?? "idle"}
          />
        ))}
      </div>
    </section>
  );
}
