import { personalCredential, privateReply } from './personal-credential.ts';
import { MAX_AUDIO_BYTES } from './voice-input.ts';

const formats = new Map([['audio/webm', 'webm'], ['audio/mp4', 'mp4'], ['audio/ogg', 'ogg']]);

export async function transcribePrompt(request: Request) {
  const key = personalCredential(request);
  if (typeof key !== 'string') return key;
  const type = request.headers.get('content-type')?.split(';')[0].trim() ?? '';
  const ext = formats.get(type);
  if (!ext) return privateReply({ error: '지원하지 않는 녹음 형식이에요.' }, 415);
  const tooLarge = () => privateReply({ error: '녹음이 너무 커요. 짧게 나누어 말해 주세요.' }, 413);
  if (Number(request.headers.get('content-length')) > MAX_AUDIO_BYTES) return tooLarge();
  if (!request.body) return privateReply({ error: '녹음된 음성이 없어요.' }, 400);
  try {
    const reader = request.body.getReader();
    const chunks: ArrayBuffer[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_AUDIO_BYTES) { await reader.cancel(); return tooLarge(); }
        chunks.push(value.slice().buffer as ArrayBuffer);
      }
    } finally { reader.releaseLock(); }
    if (!size) return privateReply({ error: '녹음된 음성이 없어요.' }, 400);
    const form = new FormData();
    form.set('model', 'gpt-transcribe');
    form.set('language', 'ko');
    form.set('file', new Blob(chunks, { type }), 'voice.' + ext);
    const reply = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: form,
      redirect: 'error', signal: AbortSignal.any([request.signal, AbortSignal.timeout(45_000)]),
    });
    if (!reply.ok) {
      const message = reply.status === 429 ? 'OpenAI 사용 한도를 확인한 뒤 다시 시도해 주세요.'
        : [401, 403, 404].includes(reply.status) ? '내 API 키와 전사 모델 접근 권한을 확인해 주세요.'
        : '음성을 전사하지 못했어요. 다시 녹음해 주세요.';
      return privateReply({ error: message }, 502);
    }
    const result = await reply.json() as { text?: unknown };
    if (typeof result.text !== 'string' || !result.text.trim()) return privateReply({ error: '인식된 말이 없어요. 다시 말해 주세요.' }, 422);
    return privateReply({ text: result.text.trim() });
  } catch {
    return privateReply({ error: '전사 연결이 끊겼어요. 다시 시도해 주세요.' }, 502);
  }
}
