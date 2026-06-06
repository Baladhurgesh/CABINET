import { subscribe } from "@/lib/innerboard/councilBus";
import type { CouncilStreamEvent } from "@/lib/innerboard/councilEvents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/council/stream?session_id=...
 *
 * Server-Sent Events stream for one council session. The browser subscribes
 * here (before / as it starts a run); the per-session bus replays any buffered
 * events and then forwards live ones as `data: <json>` frames.
 */
export async function GET(request: Request) {
  const sessionId =
    new URL(request.url).searchParams.get("session_id")?.trim() ?? "";
  if (!sessionId) {
    return new Response("missing session_id", { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let unsubscribe: () => void = () => {};
      let ping: ReturnType<typeof setInterval> | undefined;

      const close = () => {
        if (closed) return;
        closed = true;
        if (ping) clearInterval(ping);
        unsubscribe();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };

      const send = (event: CouncilStreamEvent) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
          );
        } catch {
          close();
          return;
        }
        if (event.kind === "done" || event.kind === "interrupted") close();
      };

      // Initial comment flushes headers so EventSource fires `open` promptly.
      controller.enqueue(encoder.encode(": connected\n\n"));

      unsubscribe = subscribe(sessionId, send);

      ping = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          close();
        }
      }, 15_000);

      request.signal.addEventListener("abort", close);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
