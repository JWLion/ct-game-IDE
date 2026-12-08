'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { openApiKey, sealApiKey, VAULT_STORAGE } from '../lib/key-vault';
import './personal-key.css';

type Props = {
  unlocked: boolean;
  onChange: (key: string | null) => void;
};

export default function PersonalKey({ unlocked, onChange }: Props) {
  const [stored, setStored] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(false);
  const generation = useRef(0);
  useEffect(() => {
    active.current = true;
    function refresh() {
      generation.current++;
      try { setStored(localStorage.getItem(VAULT_STORAGE) !== null); }
      catch { setMessage('이 브라우저에서 로컬 저장소를 사용할 수 없어요.'); }
    }
    function onStorage(e: StorageEvent) {
      if (!e.key || e.key === VAULT_STORAGE) refresh();
    }
    refresh();
    window.addEventListener('storage', onStorage);
    window.addEventListener('pagehide', refresh);
    return () => {
      active.current = false;
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pagehide', refresh);
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const password = (form.elements.namedItem('password') as HTMLInputElement).value;
    const input = form.elements.namedItem('credential') as HTMLInputElement | null;
    const revision = generation.current;
    setPending(true);
    setMessage('');
    try {
      if (!window.isSecureContext || !crypto.subtle) throw Error('HTTPS 또는 localhost에서 열어 주세요.');
      const record = localStorage.getItem(VAULT_STORAGE);
      let key: string;
      if (input) {
        key = input.value.trim();
        const sealed = await sealApiKey(key, password);
        if (!active.current || generation.current !== revision) return;
        localStorage.setItem(VAULT_STORAGE, sealed);
      } else {
        key = await openApiKey(record ?? '', password);
        if (!active.current || generation.current !== revision) return;
      }
      form.reset();
      setStored(true);
      onChange(key);
    } catch (error) {
      if (active.current) setMessage(error instanceof Error ? error.message : '키를 저장할 수 없어요.');
    } finally {
      if (active.current) setPending(false);
    }
  }

  function forget() {
    try {
      localStorage.removeItem(VAULT_STORAGE);
      onChange(null);
      setStored(false);
      setMessage('이 브라우저에서 키를 삭제했어요.');
    } catch { setMessage('브라우저에서 키를 삭제하지 못했어요.'); }
  }

  return <section className="connection-option personal-key">
    <b>내 OpenAI API 키 <span className="tag">{unlocked ? '사용 중' : stored ? '잠김' : '미등록'}</span></b>
    <p>이 브라우저에 암호화해 저장해요. 잠금을 풀면 DECO 서버가 내 키로 OpenAI에 요청하며, 사용료는 내 OpenAI 계정에 청구돼요.</p>
    {!unlocked && <form onSubmit={submit}>
      {!stored && <label>OpenAI API 키<input name="credential" type="password" autoComplete="off" required maxLength={1024} spellCheck={false}/></label>}
      <label>{stored ? '잠금 암호' : '새 잠금 암호 (12자 이상)'}<input name="password" type="password" required minLength={stored ? 1 : 12} autoComplete={stored ? 'current-password' : 'new-password'}/></label>
      <button className="primary" disabled={pending}>{stored ? '잠금 풀고 GPT 사용' : '암호화해 저장하고 GPT 사용'}</button>
    </form>}
    {unlocked && <button className="outlined" onClick={() => onChange(null)}>키 잠그기</button>}
    {stored && <button className="quiet" disabled={pending} onClick={forget}>저장한 키 삭제</button>}
    <p role="status">{message}</p>
  </section>;
}
