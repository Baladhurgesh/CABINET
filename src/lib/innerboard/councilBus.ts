import type { CouncilStreamEvent } from "./councilEvents";

/**
 * In-memory per-session pub/sub bridge between the GraphN webhook receiver
 * (or the local runner) and the browser's SSE connection.
 *
 * It buffers recent events per session so an SSE subscriber that connects a
 * moment late still receives everything (replayed on subscribe). State lives
 * on globalThis so it survives Next.js dev hot-reloads.
 *
 * NOTE: this is a single-process bus — perfect for local dev and a single
 * server instance (hackathon). A multi-instance deployment would need Redis
 * pub/sub or similar; the public surface here would stay the same.
 */
type Listener = (event: CouncilStreamEvent) => void;

type Session = {
  listeners: Set<Listener>;
  buffer: CouncilStreamEvent[];
  cleanupTimer?: ReturnType<typeof setTimeout>;
};

const MAX_BUFFER = 200;
const SESSION_TTL_MS = 60_000;

const globalForBus = globalThis as unknown as {
  __councilBus?: Map<string, Session>;
};

const store: Map<string, Session> =
  globalForBus.__councilBus ?? (globalForBus.__councilBus = new Map());

function getSession(sessionId: string): Session {
  let session = store.get(sessionId);
  if (!session) {
    session = { listeners: new Set(), buffer: [] };
    store.set(sessionId, session);
  }
  return session;
}

export function publish(sessionId: string, event: CouncilStreamEvent): void {
  const session = getSession(sessionId);
  session.buffer.push(event);
  if (session.buffer.length > MAX_BUFFER) session.buffer.shift();

  for (const listener of session.listeners) {
    try {
      listener(event);
    } catch {
      /* never let one bad listener break delivery */
    }
  }

  if (event.kind === "done" || event.kind === "interrupted") {
    if (session.cleanupTimer) clearTimeout(session.cleanupTimer);
    session.cleanupTimer = setTimeout(() => {
      store.delete(sessionId);
    }, SESSION_TTL_MS);
  }
}

export function subscribe(sessionId: string, listener: Listener): () => void {
  const session = getSession(sessionId);
  // Replay anything already buffered so a late subscriber doesn't miss events.
  for (const event of session.buffer) {
    try {
      listener(event);
    } catch {
      /* ignore */
    }
  }
  session.listeners.add(listener);
  return () => {
    session.listeners.delete(listener);
  };
}
