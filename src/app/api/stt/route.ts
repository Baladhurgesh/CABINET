import { NextResponse } from "next/server";

export const runtime = "nodejs";

const ELEVENLABS_STT = "https://api.elevenlabs.io/v1/speech-to-text";

/**
 * POST /api/stt  (multipart/form-data with a `file` audio blob)
 *
 * Transcribes the user's recorded audio via ElevenLabs Scribe, server-side, so
 * we don't depend on the browser's (often blocked) Google speech service.
 * Returns { text }. The API key never reaches the client.
 */
export async function POST(request: Request) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ELEVENLABS_API_KEY not configured" },
      { status: 503 },
    );
  }

  let incoming: FormData;
  try {
    incoming = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data" },
      { status: 400 },
    );
  }

  const file = incoming.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No audio file" }, { status: 400 });
  }

  const model = (incoming.get("model_id") as string) || "scribe_v1";

  try {
    const upstreamForm = new FormData();
    upstreamForm.append("model_id", model);
    upstreamForm.append("file", file, file.name || "audio.webm");

    const upstream = await fetch(ELEVENLABS_STT, {
      method: "POST",
      headers: { "xi-api-key": apiKey },
      body: upstreamForm,
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      return NextResponse.json(
        { error: `ElevenLabs STT error (${upstream.status})`, detail },
        { status: 502 },
      );
    }

    const data = (await upstream.json()) as { text?: string };
    return NextResponse.json({ text: (data.text ?? "").trim() });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Failed to reach ElevenLabs STT",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 },
    );
  }
}
