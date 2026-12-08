export function privateReply(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function personalCredential(request: Request): string | Response {
  if (request.method !== 'POST') return privateReply({ error: 'POST 요청을 사용해 주세요.' }, 405);
  const url = new URL(request.url);
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return privateReply({ error: 'HTTPS 또는 localhost에서 키를 사용해 주세요.' }, 403);
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return privateReply({ error: '같은 DECO 앱에서 요청해 주세요.' }, 403);
  const auth = /^Bearer ([!-~]{1,1024})$/.exec(request.headers.get('Authorization') ?? '');
  return auth ? auth[1] : privateReply({ error: '연결 설정에서 내 API 키의 잠금을 풀어 주세요.' }, 401);
}
