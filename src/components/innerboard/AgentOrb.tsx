"use client";

import type { Agent, AgentState } from "@/lib/innerboard/types";
import { accentFor } from "./agentTheme";

type Props = {
  agent: Agent;
  state: AgentState;
  isPlaying: boolean;
  size?: number;
  floatDelay?: number;
};

/**
 * A single glowing agent orb for the immersive Stage. Dark and dim at rest;
 * lights up in the agent's assigned color while speaking (with pulsing rings),
 * and breathes softly while thinking.
 */
export function AgentOrb({
  agent,
  state,
  isPlaying,
  size = 104,
  floatDelay = 0,
}: Props) {
  const accent = accentFor(agent);
  // Treat "speaking" as live only while audio is actually playing; a paused
  // queue freezes the animation but keeps the agent lit.
  const speaking = state === "speaking";
  const live = speaking && isPlaying;
  const thinking = state === "thinking";
  const done = state === "done";

  // Glow intensity by state.
  const glow = speaking
    ? `0 0 ${size * 0.7}px ${size * 0.18}px ${accent.base}`
    : thinking
      ? `0 0 ${size * 0.32}px ${size * 0.05}px ${accent.soft}`
      : done
        ? `0 0 ${size * 0.18}px ${accent.soft}`
        : "none";

  const opacity = speaking ? 1 : thinking ? 0.92 : done ? 0.8 : 0.42;

  // Soft radial fade so the portrait dissolves into the black stage instead of
  // sitting inside a hard-edged circle.
  const fadeMask =
    "radial-gradient(circle at 50% 45%, #000 38%, rgba(0,0,0,0.55) 62%, transparent 78%)";

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div
        className="relative flex items-center justify-center anim-float"
        style={{ width: size, height: size, animationDelay: `${floatDelay}s` }}
      >
        {/* Expanding rings while actively speaking */}
        {live && (
          <>
            <span
              className="absolute inset-0 rounded-full anim-orb-ring"
              style={{ border: `2px solid ${accent.base}` }}
            />
            <span
              className="absolute inset-0 rounded-full anim-orb-ring"
              style={{
                border: `2px solid ${accent.base}`,
                animationDelay: "0.9s",
              }}
            />
          </>
        )}

        {/* Accent glow halo behind the portrait */}
        {glow !== "none" && (
          <span
            className="absolute inset-0 rounded-full"
            style={{ boxShadow: glow }}
          />
        )}

        <div
          className={`relative flex items-center justify-center transition-all duration-500 ${
            live ? "anim-orb-breathe" : ""
          }`}
          style={{ width: size, height: size, opacity }}
        >
          {agent.image ? (
            <img
              src={agent.image}
              alt={agent.name}
              draggable={false}
              className="h-full w-full object-cover"
              style={{
                WebkitMaskImage: fadeMask,
                maskImage: fadeMask,
                filter: speaking
                  ? `saturate(1.1) drop-shadow(0 0 16px ${accent.base})`
                  : "none",
              }}
            />
          ) : (
            <span
              style={{
                fontSize: size * 0.4,
                lineHeight: 1,
                filter: speaking
                  ? `drop-shadow(0 0 14px ${accent.base})`
                  : "none",
              }}
            >
              {agent.emoji}
            </span>
          )}
        </div>
      </div>

      <div className="text-center">
        <p
          className="text-xs font-semibold tracking-wide transition-colors duration-300"
          style={{ color: speaking ? accent.base : "rgba(255,255,255,0.5)" }}
        >
          {agent.name}
        </p>
        {speaking && (
          <p className="text-[10px] text-white/40">{agent.shortLabel}</p>
        )}
      </div>
    </div>
  );
}
