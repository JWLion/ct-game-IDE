import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sealApiKey, openApiKey } from '../lib/key-vault.ts';
import { handlePersonalAnalysis } from '../lib/personal-analysis.ts';
import { learnerSpec } from '../lib/stages.ts';

test('the saved key needs the correct password and rejects modified ciphertext', async () => {
  const key = 'unit-test-credential', pass = 'a long test phrase';
  const record = await sealApiKey(key, pass);
  assert.equal(record.includes(key), false);
  assert.equal(record.includes(pass), false);
  assert.notEqual(await sealApiKey(key, pass), record);
  assert.equal(await openApiKey(record, pass), key);
  await assert.rejects(openApiKey(record, 'a different phrase'));
  const modified = JSON.parse(record);
  modified.data = (modified.data[0] === 'A' ? 'B' : 'A') + modified.data.slice(1);
  await assert.rejects(openApiKey(JSON.stringify(modified), pass));
});

function request(origin: string, key?: string, level: 1 | 3 = 1, task = 'analyze') {
  return new Request(origin + '/api/analyze', {
    method: 'POST', headers: {
      Origin: origin, 'Content-Type': 'application/json',
      ...(key && { Authorization: 'Bearer ' + key })
    },
    body: JSON.stringify({ text: '게임을 수정해줘', previous: learnerSpec(level), task })
  });
}

test('each GPT operation uses only the current request credential', async t => {
  const seen: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const auth = new Headers(init.headers).get('authorization')!;
    seen.push(auth);
    assert.ok(!String(init.body).includes(auth.slice(7)));
    return new Response(null, { status: 401 });
  });
  await Promise.all([
    handlePersonalAnalysis(request('https://deco.test', 'researcher-a')),
    handlePersonalAnalysis(request('https://deco.test', 'researcher-b', 3, 'code')),
    handlePersonalAnalysis(request('https://deco.test', 'researcher-c', 1, 'scaffold'))
  ]);
  assert.deepEqual(seen.sort(), ['Bearer researcher-a', 'Bearer researcher-b', 'Bearer researcher-c']);
  const noKey = await handlePersonalAnalysis(request('https://deco.test'));
  assert.equal(noKey.status, 401);
  const insecure = await handlePersonalAnalysis(request('http://deco.test', 'another'));
  assert.equal(insecure.status, 403);
  const cross = request('https://deco.test', 'another');
  cross.headers.set('origin', 'https://other.test');
  assert.equal((await handlePersonalAnalysis(cross)).status, 403);
  assert.equal(seen.length, 3);
});
