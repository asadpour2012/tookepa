import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
  quiet: true,
});

const PROVIDERS = {
  avalai: {
    key: 'AVALAI_API_KEY',
    baseUrl: 'AVALAI_BASE_URL',
    model: 'AVALAI_MODEL',
    defaultBaseUrl: 'https://api.avalai.ir/v1',
  },
  gapgpt: {
    key: 'GAPGPT_API_KEY',
    baseUrl: 'GAPGPT_BASE_URL',
    model: 'GAPGPT_MODEL',
    defaultBaseUrl: 'https://api.gapgpt.ir/v1',
  },
};

const CASES = [
  { locale: 'fa', system: 'به فارسی طبیعی پاسخ بده. فقط یک جمله کوتاه بنویس.', user: 'فتوسنتز را در یک جمله توضیح بده.' },
  { locale: 'en', system: 'Reply naturally in English with one short sentence.', user: 'Explain photosynthesis in one sentence.' },
  { locale: 'ar', system: 'أجب بالعربية الطبيعية بجملة قصيرة واحدة.', user: 'اشرح البناء الضوئي في جملة واحدة.' },
  { locale: 'zh', system: '请用自然中文回答，只写一个简短句子。', user: '用一句话解释光合作用。' },
];

function resolveBaseUrl(raw, fallback, envName) {
  const value = (raw || fallback).trim().replace(/\/+$/, '');
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(envName + '_INVALID_URL');
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(envName + '_URL_CONTAINS_UNSUPPORTED_COMPONENTS');
  }
  if (
    parsed.protocol !== 'https:' &&
    !(parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))
  ) {
    throw new Error(envName + '_HTTPS_REQUIRED');
  }
  return value;
}

function selectedProviders() {
  const selected = process.env.AI_PROVIDER_PRIMARY || 'avalai';
  const secondary = process.env.AI_PROVIDER_SECONDARY || 'gapgpt';
  if (!Object.hasOwn(PROVIDERS, selected) || !Object.hasOwn(PROVIDERS, secondary) || selected === secondary) {
    throw new Error('AI_PROVIDER_PRIMARY/SECONDARY must be distinct avalai/gapgpt values');
  }
  return [selected, secondary];
}

async function runCase(providerId, testCase) {
  const config = PROVIDERS[providerId];
  const apiKey = process.env[config.key]?.trim();
  if (!apiKey) return { provider: providerId, locale: testCase.locale, ok: false, reason: 'MISSING_API_KEY' };

  let baseUrl;
  try {
    baseUrl = resolveBaseUrl(process.env[config.baseUrl], config.defaultBaseUrl, config.baseUrl);
  } catch (error) {
    return { provider: providerId, locale: testCase.locale, ok: false, reason: error.message };
  }

  const model = process.env[config.model]?.trim() || 'gpt-6.1-terra';
  const timeoutMs = Number(process.env.AI_PROVIDER_REQUEST_TIMEOUT_MS || 30000);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) {
    return { provider: providerId, locale: testCase.locale, ok: false, reason: 'INVALID_TIMEOUT_CONFIGURATION' };
  }

  const startedAt = performance.now();
  let response;
  try {
    response = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: testCase.system },
          { role: 'user', content: testCase.user },
        ],
        temperature: 0,
        max_tokens: 96,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const timedOut = error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name);
    return {
      provider: providerId,
      locale: testCase.locale,
      ok: false,
      reason: timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }

  if (!response.ok) {
    return {
      provider: providerId,
      locale: testCase.locale,
      ok: false,
      reason: 'HTTP_ERROR',
      httpStatus: response.status,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }

  let body;
  try {
    body = await response.json();
  } catch {
    return { provider: providerId, locale: testCase.locale, ok: false, reason: 'INVALID_JSON_RESPONSE' };
  }

  const content = body?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    return { provider: providerId, locale: testCase.locale, ok: false, reason: 'EMPTY_OR_INVALID_CONTENT' };
  }

  return {
    provider: providerId,
    locale: testCase.locale,
    ok: true,
    model: typeof body.model === 'string' ? body.model : model,
    latencyMs: Math.round(performance.now() - startedAt),
    usageReported: Number.isFinite(body?.usage?.prompt_tokens) && Number.isFinite(body?.usage?.completion_tokens),
  };
}

let failed = false;
for (const providerId of selectedProviders()) {
  for (const testCase of CASES) {
    const result = await runCase(providerId, testCase);
    if (!result.ok) failed = true;
    process.stdout.write(JSON.stringify(result) + '\n');
  }
}
process.exitCode = failed ? 1 : 0;
