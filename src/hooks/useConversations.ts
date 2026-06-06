"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatTurn, Conversation } from "@/lib/innerboard/types";

const STORAGE_KEY = "cabinet.conversations.v1";
const ACTIVE_KEY = "cabinet.activeConversation.v1";

function uid(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `conv_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function makeConversation(): Conversation {
  return { id: uid(), title: "", turns: [], updatedAt: Date.now() };
}

function deriveTitle(question: string): string {
  const trimmed = question.trim().replace(/\s+/g, " ");
  if (trimmed.length <= 48) return trimmed;
  return `${trimmed.slice(0, 48).trimEnd()}…`;
}

export type UseConversations = {
  conversations: Conversation[];
  activeId: string;
  activeConversation: Conversation | undefined;
  /** Create (or reuse an empty) conversation and make it active. */
  newConversation: () => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  appendTurn: (conversationId: string, turn: ChatTurn) => void;
};

/**
 * Stores the user's council chats in localStorage so previous conversations
 * persist across reloads and can be revisited.
 */
export function useConversations(): UseConversations {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const hydrated = useRef(false);

  const conversationsRef = useRef(conversations);
  useEffect(() => {
    conversationsRef.current = conversations;
  });

  // Hydrate once on mount.
  useEffect(() => {
    let loaded: Conversation[] = [];
    let storedActive = "";
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      storedActive = localStorage.getItem(ACTIVE_KEY) ?? "";
      if (raw) loaded = JSON.parse(raw) as Conversation[];
    } catch {
      loaded = [];
    }
    if (loaded.length > 0) {
      setConversations(loaded);
      setActiveId(
        loaded.some((c) => c.id === storedActive) ? storedActive : loaded[0].id,
      );
    } else {
      const fresh = makeConversation();
      setConversations([fresh]);
      setActiveId(fresh.id);
    }
    hydrated.current = true;
  }, []);

  // Persist whenever data changes (after hydration).
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
      localStorage.setItem(ACTIVE_KEY, activeId);
    } catch {
      /* ignore quota / unavailable storage */
    }
  }, [conversations, activeId]);

  const newConversation = useCallback(() => {
    const empty = conversationsRef.current.find((c) => c.turns.length === 0);
    if (empty) {
      setActiveId(empty.id);
      return empty.id;
    }
    const fresh = makeConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    return fresh.id;
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const deleteConversation = useCallback((id: string) => {
    const remaining = conversationsRef.current.filter((c) => c.id !== id);
    if (remaining.length === 0) {
      const fresh = makeConversation();
      setConversations([fresh]);
      setActiveId(fresh.id);
      return;
    }
    setConversations(remaining);
    setActiveId((cur) => (cur === id ? remaining[0].id : cur));
  }, []);

  const appendTurn = useCallback(
    (conversationId: string, turn: ChatTurn) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                title: c.title || deriveTitle(turn.question),
                turns: [...c.turns, turn],
                updatedAt: Date.now(),
              }
            : c,
        ),
      );
    },
    [],
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId),
    [conversations, activeId],
  );

  return {
    conversations,
    activeId,
    activeConversation,
    newConversation,
    selectConversation,
    deleteConversation,
    appendTurn,
  };
}
