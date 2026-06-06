import type { AgentState } from "@/lib/innerboard/types";

const STATE_META: Record<
  AgentState,
  { label: string; color: string; bg: string; border: string }
> = {
  idle: {
    label: "Idle",
    color: "#9aa0b4",
    bg: "rgba(154,160,180,0.12)",
    border: "rgba(154,160,180,0.3)",
  },
  thinking: {
    label: "Thinking",
    color: "#c4b5fd",
    bg: "rgba(167,139,250,0.14)",
    border: "rgba(167,139,250,0.4)",
  },
  queued: {
    label: "Queued",
    color: "#a5b4fc",
    bg: "rgba(129,140,248,0.12)",
    border: "rgba(129,140,248,0.32)",
  },
  speaking: {
    label: "Speaking",
    color: "#7dd3fc",
    bg: "rgba(56,189,248,0.18)",
    border: "rgba(56,189,248,0.55)",
  },
  done: {
    label: "Done",
    color: "#6ee7b7",
    bg: "rgba(52,211,153,0.14)",
    border: "rgba(52,211,153,0.4)",
  },
  blocked: {
    label: "Blocked",
    color: "#fca5a5",
    bg: "rgba(248,113,113,0.16)",
    border: "rgba(248,113,113,0.5)",
  },
  error: {
    label: "Error",
    color: "#fcd34d",
    bg: "rgba(251,191,36,0.14)",
    border: "rgba(251,191,36,0.4)",
  },
};

export function StateBadge({ state }: { state: AgentState }) {
  const meta = STATE_META[state];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
      style={{
        color: meta.color,
        background: meta.bg,
        border: `1px solid ${meta.border}`,
      }}
    >
      {state === "speaking" && (
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{ background: meta.color }}
        />
      )}
      {state === "done" && <span aria-hidden>✓</span>}
      {meta.label}
    </span>
  );
}
