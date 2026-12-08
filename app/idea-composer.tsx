'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Mic, Send, Square } from 'lucide-react';
import { appendDictation, browserRecognizer, listenInBrowser, recordForTranscription, type Transcribe, type VoiceSession } from '../lib/voice-input';
import './idea-composer.css';

type Props = {
  prompt: string;
  setPrompt: Dispatch<SetStateAction<string>>;
  scaffolding: boolean;
  busy: boolean;
  unlocked: boolean;
  connect(): void;
  submit(): void;
  transcribe: Transcribe;
};

export default function IdeaComposer({ prompt, setPrompt, scaffolding, busy, unlocked, connect, submit, transcribe }: Props) {
  const [native, setNative] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [wantCloud, setWantCloud] = useState(false);
  const [showAlternative, setShowAlternative] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'permission' | 'listening' | 'transcribing'>('idle');
  const [preview, setPreview] = useState('');
  const [notice, setNotice] = useState('');
  const session = useRef<VoiceSession | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const cloud = wantCloud || !native;
  const active = phase !== 'idle';
  const overLimit = prompt.length > 2000;
  const sendable = !busy && !active && !overLimit && Boolean(prompt.trim());

  function cancel() {
    session.current?.cancel();
    session.current = null;
    setPreview('');
    setPhase('idle');
  }

  useEffect(() => {
    setNative(Boolean(browserRecognizer()));
    setCanRecord(typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined');
    function leave() { if (document.hidden) cancel(); }
    document.addEventListener('visibilitychange', leave);
    window.addEventListener('pagehide', cancel);
    return () => {
      document.removeEventListener('visibilitychange', leave);
      window.removeEventListener('pagehide', cancel);
      session.current?.cancel();
      session.current = null;
    };
  }, []);

  useEffect(() => {
    if (busy || (!unlocked && cloud)) cancel();
  }, [busy, unlocked, cloud]);

  function start() {
    if (session.current || busy) return;
    const Recognition = browserRecognizer();
    if (cloud && !unlocked) { connect(); return; }
    setNotice('');
    setPreview('');
    setPhase(cloud ? 'permission' : 'listening');
    const listener = {
      preview: setPreview,
      phase: setPhase,
      finish(text: string, error?: string) {
        session.current = null;
        setPhase('idle');
        setPreview('');
        if (text.trim()) {
          setPrompt(draft => appendDictation(draft, text));
          input.current?.focus();
        }
        setNotice(error ?? (text.trim() ? '전사한 내용을 확인하고 보내세요.' : '목소리를 듣지 못했어요. 다시 말해 주세요.'));
        if (!cloud && (error || !text.trim())) setShowAlternative(true);
      },
    };
    try {
      if (!cloud && Recognition) session.current = listenInBrowser(Recognition, listener);
      else session.current = recordForTranscription(listener, transcribe);
    } catch {
      listener.finish('', '음성 입력을 시작할 수 없어요. 마이크 권한을 확인해 주세요.');
    }
  }

  return <>
    <div className="composer">
      <textarea ref={input} aria-label="게임 요구사항 입력" value={prompt} maxLength={2000}
        placeholder={scaffolding ? 'DECO의 질문에 내 생각을 답해보세요.' : '어떤 자동차 게임을 만들고 싶나요?'}
        onChange={e => setPrompt(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (sendable) submit();
          }
        }} />
      <div>
        <div className="voice-actions">
          {active ? <>
            {phase === 'listening' && <button type="button" className="voice-toggle recording" onClick={() => session.current?.stop()}>
              <Square size={14}/>말하기 완료
            </button>}
            <button type="button" className="voice-cancel" onClick={() => { cancel(); setNotice('음성 입력을 취소했어요.'); }}>취소</button>
          </> : (native || canRecord) && <button type="button" className="voice-toggle" disabled={busy} onClick={start}>
            <Mic size={16}/>{cloud ? (unlocked ? '녹음 후 전사' : '음성 전사 연결') : '말로 입력'}
          </button>}
        </div>
        <button className="send" aria-label="요구사항 보내기" disabled={!sendable} onClick={submit}><Send size={17}/></button>
      </div>
    </div>
    {phase === 'listening' && preview && <p className="voice-preview"><b>전사 중</b> {preview}</p>}
    <p role="status" className="voice-status">{overLimit ? '입력 한도는 2,000자예요. 전사 내용을 줄인 뒤 보내세요.'
      : phase === 'permission' ? '마이크 사용을 허용해 주세요.'
      : phase === 'listening' ? '듣고 있어요. 다 말하면 말하기 완료를 누르세요. (최대 1분)'
      : phase === 'transcribing' ? '녹음한 말을 글로 옮기고 있어요…' : notice}</p>
    {!active && <div className="voice-help">
      {cloud && canRecord ? '녹음한 음성을 OpenAI에 보내 전사해요. 개인 API 키 사용료가 적용돼요.'
        : native ? '한국어로 말하면 브라우저의 음성 인식 서비스가 글로 옮겨요.'
        : '이 브라우저에서는 기기의 키보드 받아쓰기 또는 직접 입력을 이용해 주세요.'}
      {native && canRecord && (showAlternative || wantCloud) &&
        <button type="button" onClick={() => { setWantCloud(!wantCloud); setNotice(''); }}>
          {cloud ? '브라우저 음성 인식 사용' : 'OpenAI 전사로 변경'}
        </button>}
    </div>}
    {scaffolding && <p className="voice-help">게임을 바꾸려면 ‘게임 만들기 · 수정’을 선택하세요.</p>}
  </>;
}
