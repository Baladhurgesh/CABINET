"use client";

import { useEffect, useRef } from "react";
import { getAgent, isSpeakingAgent } from "@/lib/innerboard/agents";
import type {
  AudioStatus,
  ChatTurn,
  DebateMessage,
} from "@/lib/innerboard/types";
import { accentFor } from "./agentTheme";
import { AgentAvatar } from "./AgentAvatar";
import { FinalRecommendation } from "./FinalRecommendation";

type Props = {
  turns: ChatTurn[];
  audioStatuses: Record<string, AudioStatus>;
  currentMessageId: string | null;
  isPlaying: boolean;
  voiceFallback: boolean;
};

export function ChatThread({
  turns,
  audioStatuses,
  currentMessageId,
  isPlaying,
  voiceFallback,
}: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the newest content as the council speaks.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, currentMessageId]);

  if (turns.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <div className="max-w-md">
          <p className="text-2xl font-semibold text-white/90">
            Your council is listening
          </p>
          <p className="mt-3 text-sm leading-relaxed text-white/45">
            Ask about a decision you&apos;re weighing. Vitalia, Maven, Sterling
            and Ember will debate it out loud, then deliver a recommendation —
            and you can keep the conversation going right here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6">
        {turns.map((turn) => (
          <TurnBlock
            key={turn.id}
            turn={turn}
            audioStatuses={audioStatuses}
            currentMessageId={currentMessageId}
            isPlaying={isPlaying}
            voiceFallback={voiceFallback}
          />
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}

function TurnBlock({
  turn,
  audioStatuses,
  currentMessageId,
  isPlaying,
  voiceFallback,
}: {
  turn: ChatTurn;
  audioStatuses: Record<string, AudioStatus>;
  currentMessageId: string | null;
  isPlaying: boolean;
  voiceFallback: boolean;
}) {
  const spoken = turn.messages.filter((m) => isSpeakingAgent(m.agentId));
  const waitingForFirstWord = turn.pending && spoken.length === 0;

  return (
    <div className="flex flex-col gap-4">
      {/* User question */}
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-br-md bg-indigo-500/20 px-4 py-2.5 text-[15px] leading-relaxed text-white ring-1 ring-indigo-400/25">
          {turn.question}
        </div>
      </div>

      {/* Council deliberation */}
      {waitingForFirstWord ? (
        <ThinkingBubble />
      ) : (
        spoken.map((message) => (
          <CouncilBubble
            key={message.id}
            message={message}
            status={audioStatuses[message.id] ?? "idle"}
            isCurrent={message.id === currentMessageId}
            isPlaying={isPlaying}
            voiceFallback={voiceFallback && message.id === currentMessageId}
          />
        ))
      )}

      {/* Final recommendation, inline in the chat context */}
      {turn.summary && (
        <div className="anim-fade-up">
          <FinalRecommendation summary={turn.summary} ready />
        </div>
      )}
    </div>
  );
}

function CouncilBubble({
  message,
  status,
  isCurrent,
  isPlaying,
  voiceFallback,
}: {
  message: DebateMessage;
  status: AudioStatus;
  isCurrent: boolean;
  isPlaying: boolean;
  voiceFallback: boolean;
}) {
  const agent = getAgent(message.agentId);
  const accent = accentFor(agent);
  const speakingNow = isCurrent && isPlaying;

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0">
        <AgentAvatar
          agent={agent}
          state={speakingNow ? "speaking" : "idle"}
          size={36}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-sm font-semibold text-white">
            {agent.name}
          </span>
          <span className="text-[11px]" style={{ color: accent.base }}>
            {agent.shortLabel}
          </span>
          {speakingNow && (
            <span
              className="inline-block h-1.5 w-1.5 animate-pulse rounded-full"
              style={{ background: accent.base }}
            />
          )}
        </div>
        <div
          className="max-w-[92%] rounded-3xl rounded-tl-md px-4 py-2.5 text-[15px] leading-relaxed text-white/85 transition-all"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: `1px solid ${
              isCurrent ? accent.base : "rgba(255,255,255,0.08)"
            }`,
            boxShadow: isCurrent ? `0 0 24px ${accent.soft}` : undefined,
          }}
        >
          {message.text}
          {voiceFallback && (
            <span className="mt-2 block text-[11px] font-medium text-amber-300">
              ⚠️ Voice unavailable — transcript only.
            </span>
          )}
          {status === "error" && !voiceFallback && (
            <span className="mt-2 block text-[11px] font-medium text-amber-300/80">
              Transcript only
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex items-center gap-3 text-white/50">
      <span className="text-sm">The council is deliberating</span>
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/50"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </span>
    </div>
  );
}
