import { useState, useRef, useEffect } from 'react';
import { FormTemplateSchema } from '../types/form';
import { useAuth } from '../services/firebase';

interface Props {
  template: FormTemplateSchema;
  onTranscriptionComplete: (values: Record<string, unknown>, transcript: string) => void;
}

function getSupportedMimeType(): string {
  const candidates = [
    'audio/webm',
    'audio/webm;codecs=opus',
    'audio/mp4',
    'audio/aac',
    'audio/wav',
  ];
  return candidates.find(c => MediaRecorder.isTypeSupported(c)) || 'audio/wav';
}

export default function VoiceRecorder({ template, onTranscriptionComplete }: Props) {
  const { getIdToken } = useAuth();
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [recordTime, setRecordTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const mimeTypeRef = useRef<string>(getSupportedMimeType());

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function startTimer() {
    setRecordTime(0);
    timerRef.current = window.setInterval(() => {
      setRecordTime(s => s + 1);
    }, 1000);
  }

  function stopTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mimeTypeRef.current = getSupportedMimeType();
      const mediaRecorder = new MediaRecorder(stream, { mimeType: mimeTypeRef.current });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e: BlobEvent) => {
        audioChunksRef.current.push(e.data);
      };

      mediaRecorder.start();
      setRecording(true);
      setError(null);
      setTranscript('');
      startTimer();
    } catch {
      setError('Microphone access denied or unavailable.');
    }
  }

  async function stopRecording() {
    if (!mediaRecorderRef.current) return;

    mediaRecorderRef.current.onstop = () => {
      setRecording(false);
      stopTimer();
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeTypeRef.current });
      convertAndSend(audioBlob);
    };
    mediaRecorderRef.current.stop();
  }

  async function convertAndSend(audioBlob: Blob) {
    setTranscribing(true);
    setError(null);

    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

      const token = await getIdToken();
      const response = await fetch('/api/handovers/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          templateId: template.id,
          audioBase64: base64,
          mimeType: mimeTypeRef.current,
        }),
      });

      if (!response.ok) throw new Error(`Transcription failed: ${response.status}`);

      const data = await response.json() as {
        values: Record<string, unknown>;
        transcript: string;
        message: string;
      };

      setTranscript(data.transcript);
      onTranscriptionComplete(data.values, data.transcript);
    } catch (e: any) {
      setError(e.message || 'Transcription failed.');
    } finally {
      setTranscribing(false);
    }
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-sm font-semibold text-gray-700">Voice-to-Text Handover</h3>
      <p className="mb-3 text-xs text-gray-500">
        Record a voice narration and Gemini 1.5 Pro will parse it into the form fields below.
      </p>

      {!recording && !transcribing && (
        <button
          onClick={startRecording}
          className="w-full rounded-md bg-secondary px-4 py-3 text-sm text-white hover:bg-teal-700 sm:w-auto"
        >
          🎙️ Start Recording
        </button>
      )}

      {recording && (
        <div className="flex items-center gap-3">
          <button
            onClick={stopRecording}
            className="rounded-md bg-red-600 px-4 py-3 text-sm text-white hover:bg-red-700"
          >
            ⏹ Stop & Transcribe
          </button>
          <span className="inline-flex items-center gap-1.5 text-sm text-red-600">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
            Recording {formatTime(recordTime)}
          </span>
        </div>
      )}

      {transcribing && (
        <div className="py-4 text-center">
          <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
          <p className="text-sm text-gray-600">Gemini 1.5 Pro is transcribing…</p>
        </div>
      )}

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {transcript && (
        <div className="mt-4 rounded-md bg-gray-50 p-3">
          <p className="mb-1 text-xs font-medium text-gray-600">Transcript:</p>
          <p className="break-words text-sm text-gray-800 whitespace-pre-wrap">{transcript}</p>
        </div>
      )}
    </div>
  );
}
