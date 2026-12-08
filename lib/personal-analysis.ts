import { analyze } from './analyze.ts';
import { personalCredential, privateReply } from './personal-credential.ts';

export function handlePersonalAnalysis(request: Request, model?: string) {
  if (request.method === 'GET') {
    return privateReply({ mode: 'personal-key' });
  }
  const key = personalCredential(request);
  if (typeof key !== 'string') return key;
  return analyze(request, { OPENAI_API_KEY: key, OPENAI_MODEL: model });
}
