import type {
  AiGatewayConfiguration,
  AiProviderId,
} from './ai-gateway.contracts.js';

function positiveInteger(name: string, fallback: number, max: number): number {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new Error(`${name} must be an integer between 1 and ${max}`);
  }
  return value;
}

function optionalNonNegativeNumber(name: string): number | undefined {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative number`);
  }
  return value;
}

function enabled(name: string, fallback = false): boolean {
  const value = (process.env[name] ?? String(fallback)).trim().toLowerCase();
  if (value !== 'true' && value !== 'false') {
    throw new Error(`${name} must be true or false`);
  }
  return value === 'true';
}

function providerId(name: string, fallback: AiProviderId): AiProviderId {
  const value = (process.env[name] ?? fallback).trim().toLowerCase();
  if (value !== 'avalai' && value !== 'gapgpt') {
    throw new Error(`${name} must be avalai or gapgpt`);
  }
  return value;
}

function locales(name: string): string[] {
  const raw = (process.env[name] ?? '').trim();
  if (!raw) return [];
  const values = [...new Set(raw.split(',').map((value) => value.trim().toLowerCase()).filter(Boolean))];
  if (values.some((value) => !['fa', 'en', 'ar', 'zh'].includes(value))) {
    throw new Error(`${name} may contain only fa,en,ar,zh`);
  }
  return values;
}

function baseUrl(name: string, fallback: string): string {
  const value = (process.env[name] ?? fallback).trim();
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL`);
  }
  if (
    parsed.protocol !== 'https:' &&
    !(parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))
  ) {
    throw new Error(`${name} must use HTTPS (HTTP is allowed only for localhost)`);
  }
  return value.replace(/\/$/, '');
}

export function loadAiGatewayConfiguration(): AiGatewayConfiguration {
  const primary = providerId('AI_PROVIDER_PRIMARY', 'avalai');
  const secondary = providerId(
    'AI_PROVIDER_SECONDARY',
    primary === 'avalai' ? 'gapgpt' : 'avalai',
  );
  if (primary === secondary) {
    throw new Error('AI_PROVIDER_PRIMARY and AI_PROVIDER_SECONDARY must differ');
  }

  const gatewayEnabled = enabled('AI_GATEWAY_ENABLED');
  const avalaiApproved = enabled('AI_PROVIDER_AVALAI_TEXT_APPROVED');
  const gapgptApproved = enabled('AI_PROVIDER_GAPGPT_TEXT_APPROVED');
  const avalaiAssistantApproved = enabled('AI_PROVIDER_AVALAI_ASSISTANT_APPROVED');
  const gapgptAssistantApproved = enabled('AI_PROVIDER_GAPGPT_ASSISTANT_APPROVED');
  const avalaiDiscoveryApproved = enabled('AI_PROVIDER_AVALAI_DISCOVERY_APPROVED');
  const gapgptDiscoveryApproved = enabled('AI_PROVIDER_GAPGPT_DISCOVERY_APPROVED');
  const avalaiConversationLocales = locales('AI_PROVIDER_AVALAI_CONVERSATION_LOCALES');
  const gapgptConversationLocales = locales('AI_PROVIDER_GAPGPT_CONVERSATION_LOCALES');
  const avalaiApiKey = process.env.AVALAI_API_KEY ?? '';
  const gapgptApiKey = process.env.GAPGPT_API_KEY ?? '';

  if (avalaiApproved && !avalaiApiKey) {
    throw new Error('AVALAI_API_KEY is required when AvalAI text capability is approved');
  }
  if (gapgptApproved && !gapgptApiKey) {
    throw new Error('GAPGPT_API_KEY is required when GapGPT text capability is approved');
  }
  if ((avalaiAssistantApproved || avalaiDiscoveryApproved) && (!avalaiApiKey || avalaiConversationLocales.length === 0)) {
    throw new Error('AvalAI conversation approval requires AVALAI_API_KEY and AI_PROVIDER_AVALAI_CONVERSATION_LOCALES');
  }
  if ((gapgptAssistantApproved || gapgptDiscoveryApproved) && (!gapgptApiKey || gapgptConversationLocales.length === 0)) {
    throw new Error('GapGPT conversation approval requires GAPGPT_API_KEY and AI_PROVIDER_GAPGPT_CONVERSATION_LOCALES');
  }
  const hasApprovedProvider =
    (avalaiApproved && avalaiApiKey) ||
    (gapgptApproved && gapgptApiKey) ||
    (avalaiAssistantApproved && avalaiApiKey && avalaiConversationLocales.length > 0) ||
    (gapgptAssistantApproved && gapgptApiKey && gapgptConversationLocales.length > 0) ||
    (avalaiDiscoveryApproved && avalaiApiKey && avalaiConversationLocales.length > 0) ||
    (gapgptDiscoveryApproved && gapgptApiKey && gapgptConversationLocales.length > 0);
  if (gatewayEnabled && !hasApprovedProvider) {
    throw new Error('AI_GATEWAY_ENABLED requires at least one credentialed, task-approved text provider');
  }

  const maxAttempts = positiveInteger('AI_PROVIDER_MAX_ATTEMPTS', 2, 2) as 1 | 2;
  const timeout = positiveInteger('AI_PROVIDER_REQUEST_TIMEOUT_MS', 30_000, 120_000);

  return {
    enabled: gatewayEnabled,
    primary,
    secondary,
    failoverEnabled: enabled('AI_PROVIDER_FAILOVER_ENABLED', true),
    maxAttempts,
    requestTimeoutMs: timeout,
    circuitFailureThreshold: positiveInteger('AI_PROVIDER_CIRCUIT_FAILURE_THRESHOLD', 3, 20),
    circuitResetMs: positiveInteger('AI_PROVIDER_CIRCUIT_RESET_MS', 30_000, 600_000),
    maxConcurrentRequests: positiveInteger('AI_PROVIDER_MAX_CONCURRENT_REQUESTS', 5, 100),
    maxRequestsPerMinute: positiveInteger('AI_PROVIDER_MAX_REQUESTS_PER_MINUTE', 60, 10_000),
    providers: {
      avalai: {
        baseUrl: baseUrl('AVALAI_BASE_URL', 'https://api.avalai.ir/v1'),
        apiKey: avalaiApiKey,
        model: process.env.AVALAI_MODEL ?? 'gpt-6.1-terra',
        inputCostUsdPer1k: optionalNonNegativeNumber('AVALAI_INPUT_COST_USD_PER_1K'),
        outputCostUsdPer1k: optionalNonNegativeNumber('AVALAI_OUTPUT_COST_USD_PER_1K'),
        textCapabilityApproved: avalaiApproved,
        assistantCapabilityApproved: avalaiAssistantApproved,
        discoveryCapabilityApproved: avalaiDiscoveryApproved,
        conversationLocales: avalaiConversationLocales,
      },
      gapgpt: {
        baseUrl: baseUrl('GAPGPT_BASE_URL', 'https://api.gapgpt.ir/v1'),
        apiKey: gapgptApiKey,
        model: process.env.GAPGPT_MODEL ?? 'gpt-6.1-terra',
        inputCostUsdPer1k: optionalNonNegativeNumber('GAPGPT_INPUT_COST_USD_PER_1K'),
        outputCostUsdPer1k: optionalNonNegativeNumber('GAPGPT_OUTPUT_COST_USD_PER_1K'),
        textCapabilityApproved: gapgptApproved,
        assistantCapabilityApproved: gapgptAssistantApproved,
        discoveryCapabilityApproved: gapgptDiscoveryApproved,
        conversationLocales: gapgptConversationLocales,
      },
    },
  };
}
