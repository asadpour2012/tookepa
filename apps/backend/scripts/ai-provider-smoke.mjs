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

const DEFAULT_MODEL = 'gpt-6.1-terra';
const DEFAULT_TIMEOUT_MS = 30_000;
const SYSTEM_MESSAGE = 'You are performing a connectivity smoke test. Reply briefly in Persian.';
const USER_MESSAGE = 'برای آزمون اتصال، فقط عبارت «آزمون اتصال موفق» را برگردان.';

function selectedProviders() {
  const index = process.argv.indexOf('--provider');
  const selected = index >= 0 ? process.argv[index + 1] : 'both';
  if (selected === 'both') return Object.keys(PROVIDERS);
  if (Object.hasOwn(PROVIDERS, selected)) return [selected];
  throw new Error('Usage: npm run ai:smoke -- [--provider avalai|gapgpt|both]');
}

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

async function smokeTest(providerId) {
  const config = PROVIDERS[providerId];
  const apiKey = process.env[config.key]?.trim();
  if (!apiKey) {
    return { provider: providerId, ok: false, reason: 'MISSING_API_KEY' };
  }

  let baseUrl;
  try {
    baseUrl = resolveBaseUrl(process.env[config.baseUrl], config.defaultBaseUrl, config.baseUrl);
  } catch (error) {
    return {
      provider: providerId,
      ok: false,
      reason: error instanceof Error ? error.message : 'INVALID_CONFIGURATION',
    };
  }

  const model = process.env[config.model]?.trim() || DEFAULT_MODEL;
  const startedAt = performance.now();
  const timeoutMs = Number(process.env.AI_PROVIDER_REQUEST_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120_000) {
    return { provider: providerId, ok: false, reason: 'INVALID_TIMEOUT_CONFIGURATION' };
  }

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
          { role: 'system', content: SYSTEM_MESSAGE },
          { role: 'user', content: USER_MESSAGE },
        ],
        temperature: 0,
        max_tokens: 48,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const timedOut = error instanceof Error &&
      ['TimeoutError', 'AbortError'].includes(error.name);
    return {
      provider: providerId,
      ok: false,
      reason: timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }

  if (!response.ok) {
    return {
      provider: providerId,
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
    return {
      provider: providerId,
      ok: false,
      reason: 'INVALID_JSON_RESPONSE',
      httpStatus: response.status,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }

  const content = body?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    return {
      provider: providerId,
      ok: false,
      reason: 'EMPTY_OR_INVALID_CONTENT',
      httpStatus: response.status,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }

  const usage = body?.usage;
  const usageReported =
    Number.isFinite(usage?.prompt_tokens) &&
    Number.isFinite(usage?.completion_tokens);

  return {
    provider: providerId,
    ok: true,
    model: typeof body.model === 'string' ? body.model : model,
    latencyMs: Math.round(performance.now() - startedAt),
    usageReported,
    ...(usageReported
      ? {
          inputTokens: usage.prompt_tokens,
          outputTokens: usage.completion_tokens,
          totalTokens: Number.isFinite(usage.total_tokens)
            ? usage.total_tokens
            : usage.prompt_tokens + usage.completion_tokens,
        }
      : {}),
  };
}

let failed = false;
for (const providerId of selectedProviders()) {
  const result = await smokeTest(providerId);
  if (!result.ok) failed = true;
  process.stdout.write(JSON.stringify(result) + '\n');
}

process.exitCode = failed ? 1 : 0;
