import { publish } from "./councilBus";
import {
  getGraphnSyncUrl,
  getGraphnToken,
  getPublicBaseUrl,
  isGraphnWorkflowConfigured,
} from "./graphnConfig";
import { postGraphnWorkflow } from "./graphnWorkflow";
export type StartArgs = {
  sessionId: string;
  question: string;
  context?: string;
  /** JSON string of prior turns for GraphN short-term context. */
  chatHistory?: string;
};

export type StreamMode = "live-webhook" | "error";

/**
 * Start a council session against the REAL GraphN workflow and feed the
 * per-session bus from GraphN's webhook callbacks.
 *
 * There is intentionally NO mock and NO sync fallback: the Personal Council
 * runs two debate rounds and takes well over Cloudflare's 100s sync timeout,
 * so the only viable path is background:true + callback_url, where GraphN POSTs
 * live events (session_started, advisor_thought, round_complete, final_verdict)
 * to /api/council/events. Those are republished to the browser over SSE.
 *
 * Returns immediately; the work runs in the background.
 */
export function startCouncilStream(args: StartArgs): StreamMode {
  const baseUrl = getPublicBaseUrl();

  if (!isGraphnWorkflowConfigured()) {
    publish(args.sessionId, {
      kind: "error",
      message:
        "GraphN is not configured. Set GRAPHN_SYNC_URL and GRAPHN_API_KEY.",
    });
    publish(args.sessionId, { kind: "done" });
    return "error";
  }

  if (!baseUrl) {
    publish(args.sessionId, {
      kind: "error",
      message:
        "Live streaming needs a public callback URL. Set PUBLIC_BASE_URL to a tunnel (cloudflared) reachable by GraphN.",
    });
    publish(args.sessionId, { kind: "done" });
    return "error";
  }

  const callbackUrl = `${baseUrl}/api/council/events`;
  void runWebhookMode(args, callbackUrl);
  return "live-webhook";
}

async function runWebhookMode(
  args: StartArgs,
  callbackUrl: string,
): Promise<void> {
  publish(args.sessionId, { kind: "session_started", decision: args.question });

  if (!getGraphnSyncUrl() || !getGraphnToken()) {
    publish(args.sessionId, {
      kind: "error",
      message: "GraphN credentials are missing.",
    });
    publish(args.sessionId, { kind: "done" });
    return;
  }

  try {
    await postGraphnWorkflow(
      {
        session_id: args.sessionId,
        transcript: args.question,
        callback_url: callbackUrl,
        ...(args.context ? { context: args.context } : {}),
        ...(args.chatHistory ? { chat_history: args.chatHistory } : {}),
      },
      true,
    );
    // GraphN now drives the session via POSTs to /api/council/events; those are
    // normalized and published to the per-session bus by that route handler.
  } catch (err) {
    console.error("[council] failed to start GraphN run:", err);
    publish(args.sessionId, {
      kind: "error",
      message:
        err instanceof Error
          ? `Failed to start GraphN council: ${err.message}`
          : "Failed to start GraphN council.",
    });
    publish(args.sessionId, { kind: "done" });
  }
}
