"use client";

import { useMemo } from "react";
import { STAGE_AGENTS } from "@/lib/innerboard/agents";
import type {
  AgentId,
  AgentState,
  CouncilStatus,
  DebateMessage,
} from "@/lib/innerboard/types";
import { AgentOrb } from "./AgentOrb";

type Props = {
  agentStates: Record<AgentId, AgentState>;
  currentSpeakerId: AgentId | null;
  currentMessage: DebateMessage | null;
  isPlaying: boolean;
  status: CouncilStatus;
  busy: boolean;
  listening: boolean;
  processing: boolean;
  micSupported: boolean;
  micError: string | null;
  onToggleMic: () => void;
  hasBlocked: boolean;
  securityCount: number;
  realtime: boolean;
  onOpenConsole: () => void;
};

const STATUS_HINT: Record<CouncilStatus, string> = {
  idle: "Tap the mic and ask your council anything.",
  listening: "Listening…",
  thinking: "The council is deliberating…",
  speaking: "",
  complete: "The council has spoken. Ask again when ready.",
};

export function Stage({
  agentStates,
  currentSpeakerId,
  currentMessage,
  isPlaying,
  status,
  busy,
  listening,
  processing,
  micSupported,
  micError,
  onToggleMic,
  hasBlocked,
  securityCount,
  realtime,
  onOpenConsole,
}: Props) {
  // Pentagon positions (percentages within the square arena), top-centered.
  const positions = useMemo(
    () =>
      STAGE_AGENTS.map((_, i) => {
        const angle = (-90 + i * (360 / STAGE_AGENTS.length)) * (Math.PI / 180);
        return {
          left: 50 + 41 * Math.cos(angle),
          top: 50 + 41 * Math.sin(angle),
        };
      }),
    [],
  );

  return (
    <section className="relative flex min-h-screen flex-col overflow-hidden bg-black">
      {/* Top bar — minimal */}
      <div className="flex items-center justify-between px-5 py-4">
        <span className="text-sm font-semibold tracking-[0.25em] text-white/70">
          CABINET
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenConsole}
            className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-white/55 transition-colors hover:text-white/90"
            title="Open logs & transcript"
          >
            <ShieldDot active={hasBlocked} count={securityCount} />
            Console
          </button>
        </div>
      </div>

      {/* Orb arena */}
      <div className="relative flex flex-1 items-center justify-center px-4">
        <div className="relative aspect-square w-[min(88vw,560px)]">
          {STAGE_AGENTS.map((agent, i) => (
            <div
              key={agent.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${positions[i].left}%`, top: `${positions[i].top}%` }}
            >
              <AgentOrb
                agent={agent}
                state={agentStates[agent.id] ?? "idle"}
                isPlaying={isPlaying}
                size={100}
                floatDelay={i * 0.6}
              />
            </div>
          ))}

          {/* Center mic */}
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
            <MicButton
              listening={listening}
              busy={busy || processing}
              supported={micSupported}
              onClick={onToggleMic}
            />
          </div>
        </div>
      </div>

      {/* Caption / status */}
      <div className="px-6 pb-10 text-center">
        {currentSpeakerId && currentMessage ? (
          <p className="mx-auto max-w-2xl animate-[ib-fade-up_0.4s_ease-out] text-[15px] leading-relaxed text-white/80">
            <span className="font-semibold text-white">
              {currentMessage.text}
            </span>
          </p>
        ) : listening ? (
          <p className="mx-auto max-w-2xl text-[15px] leading-relaxed">
            <span className="text-rose-300">● Recording…</span>{" "}
            <span className="text-white/50">
              speak, then tap the mic again to send.
            </span>
          </p>
        ) : processing ? (
          <p className="text-sm text-violet-300">Transcribing your question…</p>
        ) : (
          <p className="text-sm text-white/40">{STATUS_HINT[status]}</p>
        )}
        {micError && (
          <p className="mx-auto mt-3 max-w-xl rounded-full bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
            {micError}
          </p>
        )}
        {!micSupported && status === "idle" && (
          <p className="mt-2 text-xs text-white/30">
            Voice input isn’t available in this browser — open in Chrome, or use
            the Console to type your question.
          </p>
        )}
        {realtime && (
          <p className="mt-2 text-[10px] uppercase tracking-widest text-emerald-400/70">
            ● Live GraphN voice
          </p>
        )}
      </div>
    </section>
  );
}

function MicButton({
  listening,
  busy,
  supported,
  onClick,
}: {
  listening: boolean;
  busy: boolean;
  supported: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy || !supported}
      title={listening ? "Stop listening" : "Speak to your council"}
      className={`flex h-20 w-20 items-center justify-center rounded-full border text-3xl transition-all disabled:opacity-50 ${
        listening
          ? "border-rose-400/70 bg-rose-500/20 anim-thinking"
          : busy
            ? "border-violet-400/50 bg-violet-500/10"
            : "border-white/20 bg-white/5 hover:bg-white/10"
      }`}
      style={
        listening
          ? { boxShadow: "0 0 40px rgba(244,63,94,0.5)" }
          : undefined
      }
    >
      <span aria-hidden className={busy ? "anim-spin-slow" : undefined}>
        {busy ? "🧠" : listening ? "🎙️" : "🎤"}
      </span>
    </button>
  );
}

function ShieldDot({ active, count }: { active: boolean; count: number }) {
  return (
    <span className="relative inline-flex items-center" aria-hidden>
      <span className={active ? "anim-blocked rounded-full" : ""}>🛡️</span>
      {count > 0 && (
        <span
          className="ml-1 rounded-full px-1.5 text-[9px] font-bold"
          style={{
            background: active ? "rgba(248,113,113,0.2)" : "rgba(52,211,153,0.18)",
            color: active ? "#fca5a5" : "#6ee7b7",
          }}
        >
          {count}
        </span>
      )}
    </span>
  );
}
