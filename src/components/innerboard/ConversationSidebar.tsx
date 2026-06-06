"use client";

import { useMemo } from "react";
import type { Conversation } from "@/lib/innerboard/types";

type Props = {
  conversations: Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
};

export function ConversationSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
}: Props) {
  const sorted = useMemo(
    () => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations],
  );

  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10"
        >
          <span aria-hidden className="text-base leading-none">
            +
          </span>
          New conversation
        </button>
      </div>

      <p className="px-4 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
        Previous conversations
      </p>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {sorted.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-white/35">
            No conversations yet.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {sorted.map((conv) => {
              const active = conv.id === activeId;
              const label =
                conv.title || (conv.turns.length === 0 ? "New conversation" : "Untitled");
              return (
                <li key={conv.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelect(conv.id)}
                    className={`flex w-full items-center rounded-xl px-3 py-2 pr-8 text-left text-sm transition-colors ${
                      active
                        ? "bg-white/10 text-white"
                        : "text-white/60 hover:bg-white/5 hover:text-white/90"
                    }`}
                  >
                    <span className="truncate">{label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(conv.id);
                    }}
                    title="Delete conversation"
                    aria-label="Delete conversation"
                    className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-white/40 opacity-0 transition-all hover:bg-white/10 hover:text-rose-300 focus:opacity-100 group-hover:opacity-100"
                  >
                    <span aria-hidden className="text-xs">
                      ✕
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
