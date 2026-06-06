import type { AgentId } from "./types";

export type VoiceSettings = {
  voiceId: string;
  stability: number;
  similarityBoost: number;
  style: number;
};

/**
 * Per-agent ElevenLabs voice configuration. Voice IDs are read from
 * environment variables (server-side only) so the demo never ships keys or
 * voice IDs in client code. Replace the PLACEHOLDER fallbacks with real IDs.
 *
 * NOTE: This file is imported only by the server-side /api/tts route.
 */
export const VOICE_CONFIG: Record<AgentId, VoiceSettings> = {
  vitalia: {
    voiceId: process.env.ELEVENLABS_VOICE_VITALIA || "PLACEHOLDER",
    stability: 0.8,
    similarityBoost: 0.7,
    style: 0.3,
  },
  maven: {
    voiceId: process.env.ELEVENLABS_VOICE_MAVEN || "PLACEHOLDER",
    stability: 0.5,
    similarityBoost: 0.75,
    style: 0.75,
  },
  sterling: {
    voiceId: process.env.ELEVENLABS_VOICE_STERLING || "PLACEHOLDER",
    stability: 0.9,
    similarityBoost: 0.8,
    style: 0.2,
  },
  ember: {
    voiceId: process.env.ELEVENLABS_VOICE_EMBER || "PLACEHOLDER",
    stability: 0.7,
    similarityBoost: 0.8,
    style: 0.5,
  },
  guardian: {
    voiceId: process.env.ELEVENLABS_VOICE_GUARDIAN || "PLACEHOLDER",
    stability: 0.85,
    similarityBoost: 0.8,
    style: 0.25,
  },
  moderator: {
    voiceId: process.env.ELEVENLABS_VOICE_MODERATOR || "PLACEHOLDER",
    stability: 0.75,
    similarityBoost: 0.75,
    style: 0.35,
  },
  operator: {
    voiceId: process.env.ELEVENLABS_VOICE_OPERATOR || "PLACEHOLDER",
    stability: 0.7,
    similarityBoost: 0.75,
    style: 0.4,
  },
};

export const DEFAULT_MODEL_ID =
  process.env.ELEVENLABS_MODEL_ID || "eleven_turbo_v2_5";
