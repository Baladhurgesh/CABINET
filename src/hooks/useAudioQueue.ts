"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AgentId,
  AudioStatus,
  DebateMessage,
} from "@/lib/innerboard/types";

export type UseAudioQueueOptions = {
  autoPlay?: boolean;
  /**
   * Live mode: messages may still be arriving (streaming). When the queue runs
   * out of items it waits for more instead of completing, until `live` flips
   * back to false (the stream finished).
   */
  live?: boolean;
  /**
   * Resolve audio for a message just-in-time. Return an audio URL (e.g. a
   * blob: URL from ElevenLabs) or null to fall back to simulated speech.
   */
  fetchAudio?: (message: DebateMessage) => Promise<string | null>;
  onSpeakerChange?: (agentId: AgentId | null) => void;
  onMessageStatusChange?: (
    messageId: string,
    status: AudioStatus,
  ) => void;
  onComplete?: () => void;
};

export type AudioQueueController = {
  currentMessage: DebateMessage | null;
  currentSpeakerId: AgentId | null;
  currentIndex: number;
  isPlaying: boolean;
  isPaused: boolean;
  isActive: boolean;
  play: () => void;
  pause: () => void;
  resume: () => void;
  skip: () => void;
  stop: () => void;
};

const MIN_SIM_MS = 1800;
const MAX_SIM_MS = 9000;
const MS_PER_CHAR = 55;

function simulatedDuration(text: string): number {
  return Math.min(MAX_SIM_MS, Math.max(MIN_SIM_MS, text.length * MS_PER_CHAR));
}

/**
 * Sequential audio queue for the council. Guarantees exactly one speaker at a
 * time: it plays each message's audio (or simulates speaking when audio is
 * unavailable), then advances. Supports pause / resume / skip / stop and
 * cleans up audio + object URLs on unmount.
 */
export function useAudioQueue(
  messages: DebateMessage[],
  options: UseAudioQueueOptions = {},
): AudioQueueController {
  const autoPlay = options.autoPlay ?? false;

  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isActive, setIsActive] = useState(false);

  // Mutable refs keep the async loop coherent without stale closures.
  const messagesRef = useRef(messages);
  const optionsRef = useRef(options);
  const runTokenRef = useRef(0);
  const runningRef = useRef(false);
  const completedRef = useRef(false);
  const pausedRef = useRef(false);
  // Resolver used to wake a live queue that's idling at the end of the list.
  const wakeRef = useRef<(() => void) | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  // Resolver to advance past the current item (skip / ended / error).
  const advanceRef = useRef<(() => void) | null>(null);
  // Controls for the pausable simulated-speech timer.
  const simCtlRef = useRef<{ pause: () => void; resume: () => void } | null>(
    null,
  );

  // Keep refs in sync with the latest props, wake a live queue that's idling so
  // it can pick up appended messages (or notice the stream ended), and
  // auto-start once when the first messages arrive. Runs after every render;
  // the runningRef/completedRef guards keep it from restarting playback.
  useEffect(() => {
    messagesRef.current = messages;
    optionsRef.current = options;
    wakeRef.current?.();
    if (
      autoPlay &&
      !runningRef.current &&
      !completedRef.current &&
      messages.length > 0
    ) {
      // Bridges into the external Audio/timer loop; not a render-time setState.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void runQueue(0);
    }
  });

  const teardownAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
      } catch {
        /* ignore */
      }
      audioRef.current = null;
    }
    simCtlRef.current = null;
    advanceRef.current = null;
  }, []);

  const playUrl = useCallback(
    (url: string, token: number) =>
      new Promise<void>((resolve) => {
        const audio = new Audio(url);
        audioRef.current = audio;

        const finish = () => {
          if (audioRef.current === audio) {
            audio.onended = null;
            audio.onerror = null;
            audioRef.current = null;
          }
          advanceRef.current = null;
          resolve();
        };

        audio.onended = finish;
        audio.onerror = finish;
        // skip() calls this to abandon the current clip immediately.
        advanceRef.current = () => {
          try {
            audio.pause();
          } catch {
            /* ignore */
          }
          finish();
        };

        if (token === runTokenRef.current && !pausedRef.current) {
          audio.play().catch(() => finish());
        }
      }),
    [],
  );

  const simulateSpeak = useCallback(
    (text: string) =>
      new Promise<void>((resolve) => {
        const total = simulatedDuration(text);
        let remaining = total;
        let startedAt = Date.now();
        let timer: ReturnType<typeof setTimeout> | null = null;

        const finish = () => {
          if (timer) clearTimeout(timer);
          timer = null;
          simCtlRef.current = null;
          advanceRef.current = null;
          resolve();
        };
        const start = () => {
          startedAt = Date.now();
          timer = setTimeout(finish, remaining);
        };

        simCtlRef.current = {
          pause: () => {
            if (timer) {
              clearTimeout(timer);
              timer = null;
              remaining -= Date.now() - startedAt;
            }
          },
          resume: () => {
            if (!timer) start();
          },
        };
        advanceRef.current = finish;

        if (!pausedRef.current) start();
      }),
    [],
  );

  const trackUrl = useCallback((url: string | null) => {
    if (url && url.startsWith("blob:")) {
      objectUrlsRef.current.add(url);
    }
  }, []);

  const runQueue = useCallback(
    async (startIndex: number) => {
      const token = ++runTokenRef.current;
      runningRef.current = true;
      completedRef.current = false;
      pausedRef.current = false;
      setIsActive(true);
      setIsPaused(false);

      let i = startIndex;
      while (true) {
        if (token !== runTokenRef.current) return;

        const opts = optionsRef.current;
        const list = messagesRef.current;

        if (i >= list.length) {
          // Live mode: idle and wait for more messages (or for the stream to
          // end). Otherwise we're done.
          if (opts.live) {
            opts.onSpeakerChange?.(null);
            setIsPlaying(false);
            setCurrentIndex(-1);
            await new Promise<void>((resolve) => {
              wakeRef.current = resolve;
            });
            wakeRef.current = null;
            continue;
          }
          break;
        }

        const msg = list[i];
        setCurrentIndex(i);
        opts.onSpeakerChange?.(msg.agentId);
        opts.onMessageStatusChange?.(msg.id, "loading");

        let url: string | null = msg.audioUrl ?? null;
        if (!url && opts.fetchAudio) {
          try {
            url = await opts.fetchAudio(msg);
          } catch {
            url = null;
          }
          if (token !== runTokenRef.current) return;
          trackUrl(url);
        }

        opts.onMessageStatusChange?.(msg.id, "playing");
        setIsPlaying(true);

        if (url) {
          await playUrl(url, token);
        } else {
          await simulateSpeak(msg.text);
        }

        if (token !== runTokenRef.current) return;
        opts.onMessageStatusChange?.(msg.id, "done");
        i += 1;
      }

      runningRef.current = false;
      completedRef.current = true;
      setIsPlaying(false);
      setIsActive(false);
      setCurrentIndex(-1);
      optionsRef.current.onSpeakerChange?.(null);
      optionsRef.current.onComplete?.();
    },
    [playUrl, simulateSpeak, trackUrl],
  );

  const stop = useCallback(() => {
    runTokenRef.current += 1;
    runningRef.current = false;
    completedRef.current = false;
    pausedRef.current = false;
    // Release a queue that's parked waiting for more live messages.
    wakeRef.current?.();
    wakeRef.current = null;
    teardownAudio();
    setIsPlaying(false);
    setIsPaused(false);
    setIsActive(false);
    setCurrentIndex(-1);
    optionsRef.current.onSpeakerChange?.(null);
  }, [teardownAudio]);

  const play = useCallback(() => {
    if (runningRef.current) return;
    if (messagesRef.current.length === 0) return;
    completedRef.current = false;
    void runQueue(0);
  }, [runQueue]);

  const pause = useCallback(() => {
    if (!runningRef.current || pausedRef.current) return;
    pausedRef.current = true;
    audioRef.current?.pause();
    simCtlRef.current?.pause();
    setIsPaused(true);
    setIsPlaying(false);
  }, []);

  const resume = useCallback(() => {
    if (!runningRef.current || !pausedRef.current) return;
    pausedRef.current = false;
    audioRef.current?.play().catch(() => advanceRef.current?.());
    simCtlRef.current?.resume();
    setIsPaused(false);
    setIsPlaying(true);
  }, []);

  const skip = useCallback(() => {
    if (!runningRef.current) return;
    // If paused, unpause timing so the next item starts cleanly.
    pausedRef.current = false;
    setIsPaused(false);
    advanceRef.current?.();
  }, []);

  // Tear down audio + revoke object URLs on unmount only.
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      runTokenRef.current += 1;
      runningRef.current = false;
      wakeRef.current?.();
      wakeRef.current = null;
      teardownAudio();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, [teardownAudio]);

  const currentMessage =
    currentIndex >= 0 && currentIndex < messages.length
      ? messages[currentIndex]
      : null;

  return {
    currentMessage,
    currentSpeakerId: currentMessage?.agentId ?? null,
    currentIndex,
    isPlaying,
    isPaused,
    isActive,
    play,
    pause,
    resume,
    skip,
    stop,
  };
}
