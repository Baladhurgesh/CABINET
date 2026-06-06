"use client";

import type { CouncilSummary } from "@/lib/innerboard/types";

type Props = {
  summary: CouncilSummary | string | null;
  ready: boolean;
};

const FIELDS: { key: keyof CouncilSummary; label: string; icon: string }[] = [
  { key: "consensus", label: "Consensus", icon: "🤝" },
  { key: "mainTension", label: "Main Tension", icon: "⚖️" },
  { key: "recommendation", label: "Recommendation", icon: "🎯" },
  { key: "whatUserMustDecide", label: "What You Must Decide", icon: "🧭" },
  { key: "watchOutFor", label: "Watch Out For", icon: "⚠️" },
  { key: "nextAction", label: "Next Action", icon: "⚙️" },
];

export function FinalRecommendation({ summary, ready }: Props) {
  if (!summary) {
    return (
      <section className="glass-strong rounded-3xl p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-white/60">
          <span aria-hidden>🎙️</span> Final Recommendation
        </h2>
        <p className="py-6 text-center text-sm text-white/40">
          {ready
            ? "The Moderator will deliver a synthesized recommendation once the debate concludes."
            : "Awaiting the council's verdict…"}
        </p>
      </section>
    );
  }

  return (
    <section
      className="glass-strong anim-fade-up rounded-3xl p-6"
      style={{ boxShadow: "0 0 44px rgba(167,139,250,0.2)" }}
    >
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-violet-200">
        <span aria-hidden>🎙️</span> Final Recommendation
      </h2>

      {typeof summary === "string" ? (
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-white/85">
          {summary}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map(({ key, label, icon }) => {
            const value = summary[key];
            if (!value) return null;
            const highlight = key === "recommendation";
            return (
              <div
                key={key}
                className={`rounded-2xl border p-4 ${
                  highlight
                    ? "sm:col-span-2 border-violet-400/40 bg-violet-500/10"
                    : "border-white/10 bg-white/[0.03]"
                }`}
              >
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                  <span aria-hidden>{icon}</span> {label}
                </p>
                <p
                  className={`leading-relaxed ${
                    highlight
                      ? "text-base font-medium text-white"
                      : "text-sm text-white/80"
                  }`}
                >
                  {value}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
