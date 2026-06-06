"use client";

import type {
  SecurityEvent,
  SecuritySeverity,
} from "@/lib/innerboard/types";

type Props = {
  events: SecurityEvent[];
};

const SEVERITY_META: Record<
  SecuritySeverity,
  { label: string; dot: string; color: string; bg: string; border: string; icon: string }
> = {
  safe: {
    label: "Safe",
    dot: "#34d399",
    color: "#6ee7b7",
    bg: "rgba(52,211,153,0.08)",
    border: "rgba(52,211,153,0.35)",
    icon: "✓",
  },
  sensitive: {
    label: "Sensitive",
    dot: "#60a5fa",
    color: "#93c5fd",
    bg: "rgba(96,165,250,0.08)",
    border: "rgba(96,165,250,0.35)",
    icon: "🔒",
  },
  warning: {
    label: "Warning",
    dot: "#fbbf24",
    color: "#fcd34d",
    bg: "rgba(251,191,36,0.08)",
    border: "rgba(251,191,36,0.35)",
    icon: "⚠️",
  },
  blocked: {
    label: "Blocked",
    dot: "#f87171",
    color: "#fca5a5",
    bg: "rgba(248,113,113,0.1)",
    border: "rgba(248,113,113,0.5)",
    icon: "⛔",
  },
};

export function GuardianLog({ events }: Props) {
  const hasBlocked = events.some((e) => e.severity === "blocked");

  return (
    <section
      className="glass-strong rounded-3xl p-5"
      style={
        hasBlocked ? { borderColor: "rgba(248,113,113,0.4)" } : undefined
      }
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-white/60">
          <span aria-hidden>🛡️</span> Guardian Security Log
        </h2>
        {hasBlocked && (
          <span className="anim-blocked rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-300">
            Threat blocked
          </span>
        )}
      </div>

      {events.length === 0 ? (
        <p className="py-6 text-center text-sm text-white/40">
          No security events yet. Sentinel screens your input and Redactor
          scrubs council outputs before they reach you.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {events.map((event) => {
            const meta = SEVERITY_META[event.severity];
            return (
              <li
                key={event.id}
                className="anim-fade-up rounded-2xl p-3.5"
                style={{ background: meta.bg, border: `1px solid ${meta.border}` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span aria-hidden>{meta.icon}</span>
                    <span className="text-sm font-semibold text-white">
                      {event.title}
                    </span>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: meta.color, border: `1px solid ${meta.border}` }}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                  {event.description}
                </p>
                {event.attackType && (
                  <p className="mt-2 inline-block rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-medium text-white/55">
                    {event.attackType}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
