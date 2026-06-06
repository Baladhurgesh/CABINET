import type { CouncilStatus } from "@/lib/innerboard/types";

const META: Record<
  CouncilStatus,
  { label: string; color: string; pulse: boolean }
> = {
  idle: { label: "Idle", color: "#9aa0b4", pulse: false },
  listening: { label: "Listening", color: "#34d399", pulse: true },
  thinking: { label: "Thinking", color: "#c4b5fd", pulse: true },
  speaking: { label: "Speaking", color: "#7dd3fc", pulse: true },
  complete: { label: "Complete", color: "#6ee7b7", pulse: false },
};

export function StatusIndicator({ status }: { status: CouncilStatus }) {
  const meta = META[status];
  return (
    <div
      className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5"
      style={{ borderColor: `${meta.color}55` }}
    >
      <span className="relative flex h-2.5 w-2.5">
        {meta.pulse && (
          <span
            className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70"
            style={{ background: meta.color }}
          />
        )}
        <span
          className="relative inline-flex h-2.5 w-2.5 rounded-full"
          style={{ background: meta.color }}
        />
      </span>
      <span
        className="text-xs font-semibold uppercase tracking-wider"
        style={{ color: meta.color }}
      >
        {meta.label}
      </span>
    </div>
  );
}
