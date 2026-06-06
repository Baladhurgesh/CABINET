"use client";

import {
  ROUND_META,
  type AudioStatus,
  type DebateMessage,
  type DebateRound,
} from "@/lib/innerboard/types";
import { DebateMessageCard } from "./DebateMessageCard";

type Props = {
  messages: DebateMessage[];
  audioStatuses: Record<string, AudioStatus>;
  currentMessageId: string | null;
  loading: boolean;
};

const ROUND_ORDER: DebateRound[] = [
  "round1",
  "round2",
  "guardian",
  "moderator",
  "operator",
];

export function DebateTimeline({
  messages,
  audioStatuses,
  currentMessageId,
  loading,
}: Props) {
  const grouped = ROUND_ORDER.map((round) => ({
    round,
    items: messages.filter((m) => m.round === round),
  })).filter((g) => g.items.length > 0);

  return (
    <section className="glass-strong rounded-3xl p-5">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-white/60">
        Debate Timeline
      </h2>

      {loading && messages.length === 0 && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-2xl bg-white/5"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      )}

      {!loading && messages.length === 0 && (
        <p className="py-8 text-center text-sm text-white/40">
          No debate yet. Start the council to watch positions, rebuttals, and
          the final plan unfold here.
        </p>
      )}

      <div className="space-y-6">
        {grouped.map(({ round, items }) => (
          <div key={round}>
            <div className="mb-2.5 flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">
                {ROUND_META[round].label}
              </span>
              <span className="h-px flex-1 bg-gradient-to-r from-white/15 to-transparent" />
            </div>
            <div className="space-y-2.5">
              {items.map((message) => (
                <DebateMessageCard
                  key={message.id}
                  message={message}
                  audioStatus={
                    audioStatuses[message.id] ?? message.audioStatus ?? "idle"
                  }
                  isCurrent={message.id === currentMessageId}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
