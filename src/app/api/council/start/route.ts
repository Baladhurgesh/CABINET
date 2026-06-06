import { NextResponse } from "next/server";
import { startCouncilStream } from "@/lib/innerboard/councilStreamRunner";
export const runtime = "nodejs";
// GraphN sync runs can take a while; keep the handler alive for fallbacks.
export const maxDuration = 300;

/**
 * POST /api/council/start
 *
 * Kicks off a council run for a given session_id. Returns immediately with the
 * chosen streaming mode; events flow to the browser via /api/council/stream.
 */
export async function POST(request: Request) {
  let body: {
    session_id?: string;
    question?: string;
    context?: string;
    chat_history?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionId = (body.session_id ?? "").toString();
  const question = (body.question ?? "").toString();

  if (!sessionId) {
    return NextResponse.json(
      { error: "session_id is required" },
      { status: 400 },
    );
  }
  if (!question.trim()) {
    return NextResponse.json(
      { error: "A question is required" },
      { status: 400 },
    );
  }

  const streamMode = startCouncilStream({
    sessionId,
    question,
    context: body.context,
    chatHistory: body.chat_history,
  });

  return NextResponse.json({ mode: streamMode });
}
