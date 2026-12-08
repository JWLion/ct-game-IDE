import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendDictation, listenInBrowser, recordForTranscription, MAX_AUDIO_BYTES } from '../lib/voice-input.ts';
import { transcribePrompt } from '../lib/transcribe.ts';

class FakeRecognition {
  static latest: FakeRecognition;
  constructor() { FakeRecognition.latest = this; }
  lang = ''; interimResults = false; continuous = false;
  onend: (() => void) | null = null;
  onerror: ((value: { error: string }) => void) | null = null;
  onresult: ((value: { results: ArrayLike<ArrayLike<{transcript: string}>> }) => void) | null = null;
  start() {}
  stop() { this.onend?.(); }
  abort() { this.onend?.(); }
}
test('interim revisions replace their previous words, append once and preserve the typed draft', () => {
  let draft = '차를 움직여.';
  const preview: string[] = [];
  const actions = listenInBrowser(FakeRecognition, {
    preview: t => preview.push(t), phase() {}, finish: t => { draft = appendDictation(draft, t); }
  });
  const r = FakeRecognition.latest;
  assert.equal(r.lang, 'ko-KR');
  r.onresult?.({results:[[{transcript:'별'}]]});
  r.onresult?.({results:[[{transcript:'별을 먹으면'}],[{transcript:'십 점'}]]});
  assert.equal(draft, '차를 움직여.');
  assert.deepEqual(preview,['별','별을 먹으면 십 점']);
  actions.stop();
  r.onend?.();
  assert.equal(draft, '차를 움직여. 별을 먹으면 십 점');
});

test('cancel suppresses late speech callbacks', () => {
  let count = 0;
  const s = listenInBrowser(FakeRecognition,{preview(){count++;},phase(){},finish(){count++;}});
  s.cancel();
  FakeRecognition.latest.onresult?.({results:[[{transcript:'취소한 말'}]]});
  FakeRecognition.latest.onerror?.({error:'aborted'});
  assert.equal(count, 0);
});

test('cancelling while microphone permission is pending releases the arriving stream without upload', async t => {
  let resolve!: (stream: unknown) => void;
  let stopped = 0;
  t.mock.getter(globalThis, 'navigator', () => ({mediaDevices:{getUserMedia:() => new Promise(ok => { resolve = ok; })}}) as unknown as Navigator);
  const s = recordForTranscription({preview(){},phase(){},finish(){assert.fail();}}, async () => { throw Error('unexpected upload'); });
  s.cancel();
  resolve({getTracks:()=>[{stop(){stopped++;}}]});
  await new Promise(ok => setImmediate(ok));
  assert.equal(stopped, 1);
});

function audio(body: BodyInit = new Uint8Array([1,2,3]), headers: Record<string,string> = {}) {
  return new Request('https://deco.test/api/transcribe',{method:'POST',body,
    headers:{authorization:'Bearer test-private',origin:'https://deco.test','content-type':'audio/webm;codecs=opus',...headers}});
}
test('recording completion releases the microphone before transcribing and returns editable text', async t => {
  let released = false;
  class Recorder {
    static isTypeSupported(type: string) { return type === 'audio/mp4'; }
    state = 'inactive';
    ondataavailable?: (event: { data: Blob }) => void;
    onstop?: () => void;
    start() { this.state = 'recording'; }
    stop() {
      this.state = 'inactive';
      this.ondataavailable?.({data:new Blob(['test-audio'])});
      this.onstop?.();
    }
  }
  t.mock.getter(globalThis, 'navigator', () => ({mediaDevices:{getUserMedia:async () =>
    ({getTracks:()=>[{stop(){released = true;}}]})}}) as unknown as Navigator);
  const original = Object.getOwnPropertyDescriptor(globalThis,'MediaRecorder');
  Object.defineProperty(globalThis,'MediaRecorder',{configurable:true,value:Recorder});
  t.after(()=>{ if (original) Object.defineProperty(globalThis,'MediaRecorder',original); else Reflect.deleteProperty(globalThis,'MediaRecorder'); });
  const phases: string[] = [];
  let finish!: (text: string) => void;
  const result = new Promise<string>(resolve => { finish = resolve; });
  const s = recordForTranscription({preview(){},phase:p=>phases.push(p),finish}, async (file, signal) => {
    assert.ok(released);
    assert.equal(signal.aborted,false);
    assert.equal(file.type,'audio/mp4');
    assert.equal(await file.text(),'test-audio');
    return '오른쪽으로 이동해.';
  });
  await new Promise(ok=>setImmediate(ok));
  s.stop();
  assert.equal(await result,'오른쪽으로 이동해.');
  assert.deepEqual(phases,['listening','transcribing']);
});
test('cloud transcription uses the requesting key and only posts a Korean audio file to the transcription endpoint', async t => {
  t.mock.method(globalThis,'fetch',async(url: string, init: RequestInit) => {
    assert.equal(url,'https://api.openai.com/v1/audio/transcriptions');
    assert.equal(new Headers(init.headers).get('authorization'),'Bearer test-private');
    const form = init.body as FormData;
    assert.equal(form.get('language'),'ko');
    assert.equal(form.get('model'),'gpt-transcribe');
    assert.equal((form.get('file') as File).size,3);
    return Response.json({text:'  자동차가 멈춰요.  '});
  });
  const result = await transcribePrompt(audio());
  assert.equal(result.headers.get('cache-control'),'no-store');
  assert.deepEqual(await result.json(),{text:'자동차가 멈춰요.'});
});
test('blocked or empty recordings never reach the provider', async t => {
  const spy = t.mock.method(globalThis,'fetch', () => {throw Error('unexpected');});
  assert.equal((await transcribePrompt(audio('',{authorization:''}))).status,401);
  assert.equal((await transcribePrompt(audio('',{origin:'https://other.test'}))).status,403);
  assert.equal((await transcribePrompt(audio('',{'content-type':'text/html'}))).status,415);
  assert.equal((await transcribePrompt(audio(new Uint8Array(MAX_AUDIO_BYTES+1)))).status,413);
  assert.equal((await transcribePrompt(audio(''))).status,400);
  assert.equal(spy.mock.callCount(),0);
});
test('provider errors are not copied to the learner',async t => {
  t.mock.method(globalThis,'fetch',async()=>new Response('private diagnostic',{status:401}));
  const result = await transcribePrompt(audio());
  assert.equal(result.status,502);
  assert.ok(!(await result.text()).includes('private diagnostic'));
});
