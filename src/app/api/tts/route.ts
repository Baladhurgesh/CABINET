import { NextResponse } from "next/server";
import {
  DEFAULT_MODEL_ID,
  VOICE_CONFIG,
} from "@/lib/innerboard/voiceConfig";
import type { AgentId } from "@/lib/innerboard/types";

export const runtime = "nodejs";

const ELEVENLABS_BASE = "https://api.elevenlabs.io/v1/text-to-speech";

/**
 * POST /api/tts
 *
 * Body: { agentId, text }
 * Returns: raw audio bytes (audio/mpeg) on success, or JSON { error } so the
 * client can fall back to a transcript. The ElevenLabs API key is read from
 * the server environment only and never sent to the browser.
 */
export async function POST(request: Request) {
  let body: { agentId?: string; text?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const agentId = body.agentId as AgentId | undefined;
  const text = (body.text ?? "").toString().trim();

  if (!agentId || !VOICE_CONFIG[agentId]) {
    return NextResponse.json({ error: "Unknown agentId" }, { status: 400 });
  }
  if (!text) {
    return NextResponse.json({ error: "Text is required" }, { status: 400 });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voice = VOICE_CONFIG[agentId];

  // Graceful, expected fallback: no key configured or placeholder voice id.
  // 503 signals "voice unavailable" so the UI continues with transcript only.
  if (!apiKey) {
    return NextResponse.json(
      { error: "ELEVENLABS_API_KEY not configured" },
      { status: 503 },
    );
  }
  if (!voice.voiceId || voice.voiceId === "PLACEHOLDER") {
    return NextResponse.json(
      { error: `No voice id configured for ${agentId}` },
      { status: 503 },
    );
  }

  try {
    const upstream = await fetch(
      `${ELEVENLABS_BASE}/${voice.voiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: DEFAULT_MODEL_ID,
          voice_settings: {
            stability: voice.stability,
            similarity_boost: voice.similarityBoost,
            style: voice.style,
            use_speaker_boost: true,
          },
        }),
      },
    );

    if (!upstream.ok || !upstream.body) {
      const detail = await upstream.text().catch(() => "");
      return NextResponse.json(
        { error: `ElevenLabs error (${upstream.status})`, detail },
        { status: 502 },
      );
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Failed to reach ElevenLabs",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 },
    );
  }
}
