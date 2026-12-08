export const MAX_VOICE_MS = 60_000;
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

export function appendDictation(draft: string, transcript: string) {
  const speech = transcript.trim();
  return speech ? draft + (draft && !/\s$/u.test(draft) ? ' ' : '') + speech : draft;
}

type Results = ArrayLike<ArrayLike<{ transcript: string }>>;
type Recognizer = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((event: { results: Results }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionClass = new () => Recognizer;
export function browserRecognizer() {
  const browser = window as Window & { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export type VoiceSession = { stop(): void; cancel(): void };
type Listener = {
  preview(text: string): void;
  finish(text: string, notice?: string): void;
  phase(phase: 'listening' | 'transcribing'): void;
};

export function listenInBrowser(Recognition: RecognitionClass, listener: Listener): VoiceSession {
  const recognition = new Recognition();
  recognition.lang = 'ko-KR';
  recognition.interimResults = true;
  recognition.continuous = true;
  let latest = '';
  let ended = false;
  function finish(notice?: string) {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    clearTimeout(stopTimer);
    listener.finish(latest, notice);
  }
  let stopTimer: ReturnType<typeof setTimeout> | undefined;
  function stop() {
    if (ended || stopTimer) return;
    stopTimer = setTimeout(() => { finish(); recognition.abort(); }, 2500);
    recognition.stop();
  }
  const timer = setTimeout(stop, MAX_VOICE_MS);
  recognition.onresult = ({ results }) => {
    if (ended) return;
    // Results contain the whole session, including revisions to the interim phrase.
    latest = Array.from(results, result => result[0]?.transcript?.trim() ?? '').filter(Boolean).join(' ');
    listener.preview(latest);
  };
  recognition.onerror = ({ error }) => {
    if (ended) return;
    const messages: Record<string, string> = {
      'not-allowed': '브라우저의 마이크 권한을 확인해 주세요.',
      'audio-capture': '사용할 마이크를 찾지 못했어요.',
      'no-speech': '목소리를 듣지 못했어요. 다시 말해 주세요.',
    };
    finish(messages[error] ?? '브라우저 음성 인식을 사용할 수 없어요. 다시 시도하거나 OpenAI 전사를 선택해 주세요.');
    recognition.abort();
  };
  recognition.onend = () => finish();
  try { recognition.start(); } catch (error) { clearTimeout(timer); throw error; }
  return { stop, cancel() { ended = true; clearTimeout(timer); clearTimeout(stopTimer); recognition.abort(); } };
}

export type Transcribe = (audio: Blob, signal: AbortSignal) => Promise<string>;

export function recordForTranscription(listener: Listener, transcribe: Transcribe): VoiceSession {
  const controller = new AbortController();
  let stream: MediaStream | undefined;
  let recorder: MediaRecorder | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const chunks: Blob[] = [];
  function release() {
    clearTimeout(timer);
    stream?.getTracks().forEach(track => track.stop());
  }
  function cancel() {
    controller.abort();
    if (recorder?.state === 'recording') recorder.stop();
    release();
    chunks.length = 0;
  }
  function stop() {
    if (recorder?.state === 'recording') recorder.stop();
  }
  async function capture() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (controller.signal.aborted) { release(); return; }
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
        .find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw Error('이 브라우저의 녹음 형식을 사용할 수 없어요.');
      recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64000 });
      recorder.ondataavailable = e => { if (e.data.size && !controller.signal.aborted) chunks.push(e.data); };
      recorder.onerror = () => { if (!controller.signal.aborted) { cancel(); listener.finish('', '녹음을 마치지 못했어요. 마이크를 확인해 주세요.'); } };
      recorder.onstop = async () => {
        release();
        if (controller.signal.aborted) return;
        const audio = new Blob(chunks, { type: mimeType });
        chunks.length = 0;
        if (!audio.size || audio.size > MAX_AUDIO_BYTES) {
          listener.finish('', '음성을 확인할 수 없어요. 짧게 다시 녹음해 주세요.');
          return;
        }
        listener.phase('transcribing');
        try {
          const text = await transcribe(audio, controller.signal);
          if (!controller.signal.aborted) listener.finish(text);
        } catch (error) {
          if (!controller.signal.aborted) listener.finish('', error instanceof Error ? error.message : '전사에 실패했어요.');
        }
      };
      recorder.start();
      listener.phase('listening');
      timer = setTimeout(stop, MAX_VOICE_MS);
    } catch (error) {
      release();
      if (!controller.signal.aborted) listener.finish('', error instanceof Error && error.name === 'NotAllowedError'
        ? '브라우저의 마이크 권한을 허용해 주세요.' : '마이크를 시작할 수 없어요. 연결 상태를 확인해 주세요.');
    }
  }
  void capture();
  return { stop, cancel };
}
