"use client";

type Props = {
  active: boolean;
  color?: string;
  bars?: number;
  height?: number;
};

/** Lightweight CSS equalizer/waveform animation shown while audio plays. */
export function Waveform({
  active,
  color = "#38bdf8",
  bars = 7,
  height = 22,
}: Props) {
  return (
    <div className="flex items-end gap-[3px]" style={{ height }}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={active ? "eq-bar" : ""}
          style={{
            width: 3,
            height: "100%",
            borderRadius: 999,
            background: color,
            opacity: active ? 0.9 : 0.25,
            transform: active ? undefined : "scaleY(0.3)",
            transformOrigin: "bottom",
            animationDelay: `${i * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
}
