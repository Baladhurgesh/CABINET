"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CouncilStreamEvent } from "@/lib/innerboard/councilEvents";
import type {
  CouncilSummary,
  DebateMessage,
  SecurityEvent,
} from "@/lib/innerboard/types";

export type CouncilPhase = "idle" | "thinking" | "active" | "complete";

export type UseCouncilStream = {
  messages: DebateMessage[];
  securityEvents: SecurityEvent[];
  summary: CouncilSummary | string | null;
  phase: CouncilPhase;
  /** True while the SSE connection is open and events may still arrive. */
  streaming: boolean;
  /** "live-webhook" | "error" once a run has started. */
  mode: string | null;
  error: string | null;
  start: (question: string, options?: { chatHistory?: string }) => Promise<void>;
  reset: () => void;
};

/**
 * Drives a council run over Server-Sent Events. The browser opens
 * /api/council/stream, then POSTs /api/council/start; GraphN streams live
 * webhook events back through the bus and down the same SSE connection.
 */
export function useCouncilStream(): UseCouncilStream {
  const [messages, setMessages] = useState<DebateMessage[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [summary, setSummary] = useState<CouncilSummary | string | null>(null);
  const [phase, setPhase] = useState<CouncilPhase>("idle");
  const [streaming, setStreaming] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const esRef = useRef<EventSource | null>(null);

  const closeStream = useCallback(() => {
    esRef.current?.close();
    esRef.current = null;
  }, []);

  const reset = useCallback(() => {
    closeStream();
    setMessages([]);
    setSecurityEvents([]);
    setSummary(null);
    setPhase("idle");
    setStreaming(false);
    setMode(null);
    setError(null);
  }, [closeStream]);

  const handleEvent = useCallback(
    (event: CouncilStreamEvent) => {
      switch (event.kind) {
        case "session_started":
          setPhase((p) => (p === "complete" ? p : "thinking"));
          break;
        case "message":
          setMessages((prev) =>
            prev.some((m) => m.id === event.message.id)
              ? prev
              : [...prev, event.message],
          );
          setPhase("active");
          break;
        case "security":
          setSecurityEvents((prev) =>
            prev.some((s) => s.id === event.event.id)
              ? prev
              : [...prev, event.event],
          );
          break;
        case "summary":
          setSummary(event.summary);
          break;
        case "interrupted":
          setError("The council session was interrupted.");
          break;
        case "error":
          setError(event.message);
          break;
        case "done":
          setStreaming(false);
          setPhase((p) => (p === "idle" ? "idle" : "complete"));
          closeStream();
          break;
      }
    },
    [closeStream],
  );

  const start = useCallback(
    async (question: string, options?: { chatHistory?: string }) => {
      reset();
      const sessionId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`;

      setStreaming(true);
      setPhase("thinking");

      const es = new EventSource(
        `/api/council/stream?session_id=${encodeURIComponent(sessionId)}`,
      );
      esRef.current = es;
      es.onmessage = (ev) => {
        if (!ev.data) return;
        try {
          handleEvent(JSON.parse(ev.data) as CouncilStreamEvent);
        } catch {
          /* ignore malformed frame */
        }
      };

      // Wait for the connection to open (buffered replay covers any race).
      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        es.onopen = done;
        setTimeout(done, 1000);
      });

      try {
        const res = await fetch("/api/council/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: sessionId,
            question,
            ...(options?.chatHistory
              ? { chat_history: options.chatHistory }
              : {}),
          }),
        });
        if (!res.ok) throw new Error(`Council start failed (${res.status})`);
        const data = (await res.json()) as { mode?: string };
        setMode(data.mode ?? null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to start the council",
        );
        setStreaming(false);
        setPhase("idle");
        closeStream();
      }
    },
    [reset, handleEvent, closeStream],
  );

  useEffect(() => () => closeStream(), [closeStream]);

  return {
    messages,
    securityEvents,
    summary,
    phase,
    streaming,
    mode,
    error,
    start,
    reset,
  };
}
