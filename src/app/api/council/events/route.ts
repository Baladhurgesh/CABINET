import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { publish } from "@/lib/innerboard/councilBus";
import {
  webhookEventToStream,
  type CouncilWebhookBody,
} from "@/lib/innerboard/councilEvents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/council/events
 *
 * Webhook receiver for GraphN's `notify_frontend` events. GraphN POSTs compact
 * JSON here (session_started, advisor_thought, round_complete, final_verdict,
 * session_interrupted) and signs it with HMAC-SHA256 over the raw body using
 * FRONTEND_WEBHOOK_SECRET, sent as `X-Council-Signature: sha256=<hex>`.
 *
 * We verify the signature (when a secret is configured), normalize the event,
 * and publish it to the per-session bus so the browser's SSE stream receives it.
 */
export async function POST(request: Request) {
  const raw = await request.text();

  const secret = (process.env.FRONTEND_WEBHOOK_SECRET ?? "").trim();
  if (secret) {
    const provided = request.headers.get("x-council-signature") ?? "";
    const expected = `sha256=${crypto
      .createHmac("sha256", secret)
      .update(raw)
      .digest("hex")}`;
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!valid) {
      return NextResponse.json({ error: "invalid signature" }, { status: 401 });
    }
  }

  let body: CouncilWebhookBody;
  try {
    body = JSON.parse(raw) as CouncilWebhookBody;
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const sessionId = (body.session_id ?? "").toString();
  if (!sessionId) {
    return NextResponse.json({ error: "missing session_id" }, { status: 400 });
  }

  for (const event of webhookEventToStream(body)) {
    publish(sessionId, event);
  }

  return NextResponse.json({ ok: true });
}
