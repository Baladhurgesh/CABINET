"use client";

import { getAgent, isSpeakingAgent } from "@/lib/innerboard/agents";
import type { AudioStatus, DebateMessage } from "@/lib/innerboard/types";
import { accentFor } from "./agentTheme";

type Props = {
  message: DebateMessage;
  audioStatus: AudioStatus;
  isCurrent: boolean;
};

const AUDIO_LABEL: Record<AudioStatus, { text: string; color: string }> = {
  idle: { text: "Queued", color: "#9aa0b4" },
  loading: { text: "Loading voice…", color: "#a5b4fc" },
  ready: { text: "Ready", color: "#a5b4fc" },
  playing: { text: "Playing", color: "#7dd3fc" },
  done: { text: "Done", color: "#6ee7b7" },
  error: { text: "Transcript only", color: "#fcd34d" },
};

export function DebateMessageCard({ message, audioStatus, isCurrent }: Props) {
  const agent = getAgent(message.agentId);
  const accent = accentFor(agent);
  const target = message.targetAgentId
    ? getAgent(message.targetAgentId)
    : null;
  const background = !isSpeakingAgent(message.agentId);
  const audio = AUDIO_LABEL[audioStatus];

  return (
    <div
      className="glass anim-fade-up relative rounded-2xl p-4 transition-all"
      style={{
        borderColor: isCurrent ? accent.base : "rgba(255,255,255,0.08)",
        boxShadow: isCurrent ? `0 0 24px ${accent.soft}` : undefined,
      }}
    >
      <div
        className="absolute left-0 top-4 bottom-4 w-[3px] rounded-full"
        style={{ background: accent.base, opacity: isCurrent ? 1 : 0.45 }}
      />
      <div className="flex items-center justify-between gap-2 pl-2">
        <div className="flex items-center gap-2">
          <span className="text-lg" aria-hidden>
            {agent.emoji}
          </span>
          <span className="text-sm font-semibold text-white">
            {agent.name}
          </span>
          {target && (
            <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium text-white/55">
              {agent.name} → {target.name}
            </span>
          )}
        </div>
        {background ? (
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
            Background
          </span>
        ) : (
          <span
            className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: audio.color }}
          >
            {audioStatus === "playing" && (
              <span
                className="inline-block h-1.5 w-1.5 animate-pulse rounded-full"
                style={{ background: audio.color }}
              />
            )}
            {audio.text}
          </span>
        )}
      </div>
      <p className="mt-2 pl-2 text-sm leading-relaxed text-white/80">
        {message.text}
      </p>
    </div>
  );
}
