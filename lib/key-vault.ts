export const VAULT_STORAGE = 'deco-personal-key-v1';
const iterations = 600_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const encode = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))));
const decode = (text: string) => Uint8Array.from(atob(text), ch => ch.charCodeAt(0));

async function wrappingKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations, salt }, material,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

export async function sealApiKey(apiKey: string, password: string) {
  if (!apiKey || apiKey.length > 1024 || /[^!-~]/.test(apiKey)) throw Error('API 키를 확인하세요.');
  if (password.length < 12) throw Error('잠금 암호를 12자 이상 입력하세요.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await wrappingKey(password, salt);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(apiKey));
  return JSON.stringify({ version: 1, salt: encode(salt), iv: encode(iv), data: encode(data) });
}

export async function openApiKey(record: string, password: string) {
  try {
    if (!record || record.length > 4096) throw Error();
    const { version, salt, iv, data } = JSON.parse(record);
    if (version !== 1 || decode(salt).length !== 16 || decode(iv).length !== 12) throw Error();
    const key = await wrappingKey(password, decode(salt));
    return decoder.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(iv) }, key, decode(data)));
  } catch {
    throw Error('키를 열 수 없습니다. 암호를 확인하거나 저장한 키를 지우고 다시 등록하세요.');
  }
}
