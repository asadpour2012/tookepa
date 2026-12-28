import { Injectable, Logger } from '@nestjs/common';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';
import { LlmProviderError, classifyProviderHttpError } from './llm-provider.error.js';
import { assertValidReportOutput } from './report-output.validator.js';

@Injectable()
export class OllamaReportProvider implements LlmProvider {
  private readonly logger = new Logger(OllamaReportProvider.name);
  private readonly baseUrl = (process.env.REPORT_OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434').replace(/\/$/, '');
  private readonly model = process.env.REPORT_OLLAMA_MODEL ?? 'qwen2.5:7b';
  private readonly timeoutMs: number;

  constructor() {
    const configured = Number(process.env.REPORT_PROVIDER_REQUEST_TIMEOUT_MS ?? 90_000);
    this.timeoutMs = Number.isInteger(configured) && configured >= 1_000 && configured <= 180_000
      ? configured
      : 90_000;
  }

  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    const language = { fa: 'Persian', en: 'English', ar: 'Arabic', zh: 'Simplified Chinese' }[input.locale];
    const system = [
      'You write an educational RIASEC career-interest exploration report.',
      'Return only valid JSON with one property named sections.',
      'The sections array must contain exactly these eight ids, each once: summary, score-pattern, leading-interests, exploration, environment, 90-day-plan, reflection, limitations.',
      'Each section must have id, title, body, and optional bullets array of strings.',
      'Write all user-facing content in ' + language + '.',
      'Use only the supplied six scores, ranking, Holland code, and age band.',
      'Do not invent abilities, personality traits, diagnoses, percentiles, population norms, job guarantees, or claims that a career is suitable.',
      'Scores are means on a 1-to-5 response scale, not ability scores.',
      'The limitations section must explain that this is educational self-exploration, not a diagnosis or definitive career decision.',
      'The 90-day plan must contain age-appropriate, low-risk exploration activities.',
      'Do not include names, identifiers, conversation context, or external facts.',
    ].join(' ');

    let response: Response;
    try {
      response = await fetch(this.baseUrl + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: system },
            {
              role: 'user',
              content: JSON.stringify({
                scores: input.scores,
                ranking: input.ranking,
                hollandCode: input.hollandCode,
                algorithmVersion: input.algorithmVersion,
                scoreScale: input.scoreScale,
                ageBand: input.ageBand,
                locale: input.locale,
              }),
            },
          ],
          options: { temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const timedOut = error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError');
      throw new LlmProviderError(
        timedOut ? 'Ollama report request timed out' : 'Ollama is unavailable',
        'ollama',
        timedOut ? 'timeout' : 'network',
      );
    }

    if (!response.ok) {
      const error = classifyProviderHttpError('ollama', response.status);
      this.logger.warn('Ollama request failed: status=' + response.status + ' kind=' + error.kind);
      throw error;
    }

    let body: { model?: string; message?: { content?: string }; prompt_eval_count?: number; eval_count?: number };
    try {
      body = await response.json() as typeof body;
    } catch {
      throw new LlmProviderError('Ollama returned unreadable JSON', 'ollama', 'invalid_response', response.status);
    }

    let parsed: { sections?: unknown };
    try {
      parsed = JSON.parse(body.message?.content ?? '') as typeof parsed;
    } catch {
      throw new LlmProviderError('Ollama returned invalid report JSON', 'ollama', 'invalid_response', response.status);
    }

    const sections = parsed.sections;
    if (!Array.isArray(sections)) {
      throw new LlmProviderError('Ollama omitted report sections', 'ollama', 'invalid_response', response.status);
    }

    const text = sections.map((section: any) => {
      const bullets = Array.isArray(section.bullets)
        ? '\n' + section.bullets.map((item: string) => '- ' + item).join('\n')
        : '';
      return '## ' + section.title + '\n' + section.body + bullets;
    }).join('\n\n');

    const output: LlmReportOutput = {
      text: text.length > 30_000 ? text.slice(0, 30_000) : text,
      model: body.model ?? this.model,
      tokensUsed: (body.prompt_eval_count ?? 0) + (body.eval_count ?? 0),
      sections: sections as LlmReportOutput['sections'],
    };
    try {
      assertValidReportOutput(output);
    } catch {
      throw new LlmProviderError('Ollama report failed quality validation', 'ollama', 'invalid_response', response.status);
    }
    return output;
  }
}
