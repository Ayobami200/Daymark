"use client";

import * as React from "react";
import { Mic, Pause, Play, RotateCcw, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceRecorderProps {
  onRecordingUploaded: (result: {
    recordingId: string;
    transcript: string;
  }) => void;
  uploadAudio: (
    blob: Blob,
    durationSeconds: number,
    transcript: string
  ) => Promise<{ id: string; transcript: string | null }>;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function VoiceRecorder({ onRecordingUploaded, uploadAudio }: VoiceRecorderProps) {
  const [status, setStatus] = React.useState<"idle" | "recording" | "paused" | "recorded">("idle");
  const [elapsed, setElapsed] = React.useState(0);
  const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
  const [audioBlob, setAudioBlob] = React.useState<Blob | null>(null);
  const [dictatedText, setDictatedText] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<BlobPart[]>([]);
  const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      recognitionRef.current?.stop();
    };
  }, [audioUrl]);

  const startTimer = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startSpeechRecognition = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = "en-US";
      rec.onresult = (event) => {
        let added = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            added += event.results[i][0].transcript + " ";
          }
        }
        if (added.trim()) {
          setDictatedText((prev) => `${prev}${prev ? " " : ""}${added.trim()}`);
        }
      };
      rec.onerror = () => {
        // Browser speech dictation is optional; audio recording continues unaffected
      };
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Ignore if browser blocks speech recognition
    }
  };

  const handleStart = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Audio recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setElapsed(0);
      setDictatedText("");
      setStatus("recording");
      startTimer();
      startSpeechRecognition();
    } catch {
      setError("Microphone permission was denied or unavailable.");
    }
  };

  const handlePause = () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.pause();
      recognitionRef.current?.stop();
      stopTimer();
      setStatus("paused");
    }
  };

  const handleResume = () => {
    if (mediaRecorderRef.current?.state === "paused") {
      mediaRecorderRef.current.resume();
      startSpeechRecognition();
      startTimer();
      setStatus("recording");
    }
  };

  const handleFinish = () => {
    stopTimer();
    recognitionRef.current?.stop();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setStatus("recorded");
  };

  const handleReset = () => {
    stopTimer();
    recognitionRef.current?.stop();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
    setDictatedText("");
    setElapsed(0);
    setStatus("idle");
    setError(null);
  };

  const handleUseRecording = async () => {
    if (!audioBlob) return;
    setUploading(true);
    setError(null);
    try {
      const rec = await uploadAudio(audioBlob, elapsed, dictatedText);
      onRecordingUploaded({
        recordingId: rec.id,
        transcript: rec.transcript ?? dictatedText,
      });
      handleReset();
    } catch {
      setError("Could not save recording. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="border-[var(--accent-forest)]/25">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="h-4 w-4 text-[var(--accent-forest)]" />
          <span>Voice Note</span>
        </CardTitle>
        <CardDescription>
          Speak freely. DAYMARK records your audio and captures live browser dictation when supported.
        </CardDescription>
      </CardHeader>

      {error && (
        <div className="mb-3 rounded-lg bg-[var(--status-danger-soft)] px-3 py-2 text-xs text-[var(--status-danger)]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        {status === "idle" && (
          <Button type="button" onClick={() => void handleStart()}>
            <Mic className="h-4 w-4" />
            <span>Start recording</span>
          </Button>
        )}

        {status === "recording" && (
          <>
            <Button type="button" variant="secondary" onClick={handlePause}>
              <Pause className="h-4 w-4" />
              <span>Pause</span>
            </Button>
            <Button type="button" variant="danger" onClick={handleFinish}>
              <Square className="h-4 w-4" />
              <span>Finish</span>
            </Button>
          </>
        )}

        {status === "paused" && (
          <>
            <Button type="button" onClick={handleResume}>
              <Play className="h-4 w-4" />
              <span>Resume</span>
            </Button>
            <Button type="button" variant="danger" onClick={handleFinish}>
              <Square className="h-4 w-4" />
              <span>Finish</span>
            </Button>
          </>
        )}

        {(status === "recording" || status === "paused") && (
          <span className="ml-auto font-mono text-sm font-medium text-[var(--accent-forest)]">
            {formatDuration(elapsed)}
          </span>
        )}
      </div>

      {status === "recorded" && audioUrl && (
        <div className="mt-4 space-y-3">
          <audio controls src={audioUrl} className="w-full" />
          {dictatedText && (
            <div className="rounded-lg bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs text-[var(--text-secondary)]">
              <p className="mb-1 font-medium text-[var(--text-primary)]">Captured transcript:</p>
              <p>{dictatedText}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => void handleUseRecording()}
              disabled={uploading}
            >
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Saving..." : "Use in entry below"}</span>
            </Button>
            <Button type="button" variant="ghost" onClick={handleReset} disabled={uploading}>
              <RotateCcw className="h-4 w-4" />
              <span>Discard</span>
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
