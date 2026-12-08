import { analyze } from './analyze.ts';

export function handlePersonalAnalysis(request: Request, model?: string) {
  const url = new URL(request.url);
  const reply = (error: string, status: number) =>
    Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });

  if (request.method === 'GET') {
    return Response.json({ mode: 'personal-key' }, { headers: { 'Cache-Control': 'no-store' } });
  }
  if (request.method !== 'POST') return reply('POST 요청을 사용해 주세요.', 405);
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return reply('HTTPS 또는 localhost에서 키를 사용해 주세요.', 403);
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return reply('같은 DECO 앱에서 요청해 주세요.', 403);
  const auth = /^Bearer ([!-~]{1,1024})$/.exec(request.headers.get('Authorization') ?? '');
  if (!auth) return reply('연결 설정에서 내 API 키의 잠금을 풀어 주세요.', 401);
  return analyze(request, { OPENAI_API_KEY: auth[1], OPENAI_MODEL: model });
}
