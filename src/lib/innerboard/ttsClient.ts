import type { AgentId } from "./types";

export type TtsResult =
  | { ok: true; audioUrl: string }
  | { ok: false; reason: string };

/**
 * Requests ElevenLabs audio for a single line from our server route. The
 * server returns raw audio bytes (audio/mpeg); we turn them into an object
 * URL the <audio> element can play. The API key never reaches the client.
 *
 * Always resolves (never throws) so a TTS failure can never block the debate.
 */
export async function synthesizeSpeech(
  agentId: AgentId,
  text: string,
  signal?: AbortSignal,
): Promise<TtsResult> {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId, text }),
      signal,
    });

    if (!res.ok) {
      let reason = `TTS failed (${res.status})`;
      try {
        const data = await res.json();
        if (data?.error) reason = String(data.error);
      } catch {
        // non-JSON error body; keep the generic reason
      }
      return { ok: false, reason };
    }

    const blob = await res.blob();
    if (blob.size === 0) {
      return { ok: false, reason: "Empty audio response" };
    }
    const audioUrl = URL.createObjectURL(blob);
    return { ok: true, audioUrl };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { ok: false, reason: "aborted" };
    }
    return {
      ok: false,
      reason: err instanceof Error ? err.message : "Unknown TTS error",
    };
  }
}
