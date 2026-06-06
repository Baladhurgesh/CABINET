"use client";

type Props = {
  isActive: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onStop: () => void;
};

export function AudioControls({
  isActive,
  isPlaying,
  isPaused,
  onPause,
  onResume,
  onSkip,
  onStop,
}: Props) {
  if (!isActive) return null;

  return (
    <div className="glass flex items-center gap-2 rounded-full px-2 py-1.5">
      {isPaused || !isPlaying ? (
        <ControlButton label="Resume" icon="▶" onClick={onResume} />
      ) : (
        <ControlButton label="Pause" icon="⏸" onClick={onPause} />
      )}
      <ControlButton label="Skip" icon="⏭" onClick={onSkip} />
      <ControlButton label="Stop" icon="⏹" onClick={onStop} danger />
    </div>
  );
}

function ControlButton({
  label,
  icon,
  onClick,
  danger,
}: {
  label: string;
  icon: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all ${
        danger
          ? "text-rose-300 hover:bg-rose-500/15"
          : "text-white/80 hover:bg-white/10"
      }`}
    >
      <span aria-hidden>{icon}</span>
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
