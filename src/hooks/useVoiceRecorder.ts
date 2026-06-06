"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type UseVoiceRecorder = {
  supported: boolean;
  /** Currently capturing microphone audio. */
  listening: boolean;
  /** Uploading + transcribing the captured audio. */
  processing: boolean;
  error: string | null;
  toggle: () => void;
  stop: () => void;
};

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

/**
 * Push-to-talk voice capture that transcribes server-side via ElevenLabs
 * Scribe (/api/stt) — reliable, with no dependency on the browser's Google
 * speech service. Tap to start recording, tap again to stop & transcribe.
 */
export function useVoiceRecorder(
  onTranscript: (text: string) => void,
): UseVoiceRecorder {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onTranscriptRef = useRef(onTranscript);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const mimeRef = useRef<string>("");

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ok =
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices?.getUserMedia &&
      typeof window.MediaRecorder !== "undefined";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(ok);
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const transcribe = useCallback(async (blob: Blob) => {
    setProcessing(true);
    try {
      const form = new FormData();
      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      form.append("file", blob, `speech.${ext}`);
      const res = await fetch("/api/stt", { method: "POST", body: form });
      if (!res.ok) {
        let reason = `Transcription failed (${res.status})`;
        try {
          const data = await res.json();
          if (data?.error) reason = String(data.error);
        } catch {
          /* keep generic reason */
        }
        setError(reason);
        return;
      }
      const data = (await res.json()) as { text?: string };
      const text = (data.text ?? "").trim();
      if (text) {
        onTranscriptRef.current(text);
      } else {
        setError("Didn’t catch anything — tap and speak again.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transcription error");
    } finally {
      setProcessing(false);
    }
  }, []);

  const start = useCallback(async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(
        "Microphone access is blocked. Allow it in your browser (address-bar icon), then tap again.",
      );
      return;
    }
    streamRef.current = stream;
    const mime = pickMimeType();
    mimeRef.current = mime;
    chunksRef.current = [];

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined,
      );
    } catch {
      setError("Recording isn’t supported in this browser.");
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      const type = mimeRef.current || "audio/webm";
      const blob = new Blob(chunksRef.current, { type });
      chunksRef.current = [];
      if (blob.size > 0) void transcribe(blob);
    };

    recorderRef.current = recorder;
    recorder.start();
    setListening(true);
  }, [transcribe]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
    recorderRef.current = null;
    setListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
    } else {
      void start();
    }
  }, [listening, start, stop]);

  return { supported, listening, processing, error, toggle, stop };
}
