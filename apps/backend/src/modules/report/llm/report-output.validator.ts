import type { LlmReportOutput, ReportContentSection } from './llm.provider.js';

export const REQUIRED_REPORT_SECTION_IDS = [
  'summary',
  'score-pattern',
  'leading-interests',
  'exploration',
  'environment',
  '90-day-plan',
  'reflection',
  'limitations',
] as const;

export function assertValidReportOutput(value: unknown): asserts value is LlmReportOutput {
  if (!value || typeof value !== 'object') {
    throw new Error('Report provider returned no output object');
  }

  const output = value as Partial<LlmReportOutput>;
  if (
    typeof output.text !== 'string' ||
    output.text.trim().length < 100 ||
    output.text.length > 30_000 ||
    typeof output.model !== 'string' ||
    output.model.trim().length === 0 ||
    output.model.length > 128 ||
    typeof output.tokensUsed !== 'number' ||
    !Number.isInteger(output.tokensUsed) ||
    output.tokensUsed < 0
  ) {
    throw new Error('Report provider returned invalid text or usage metadata');
  }

  const reportText = output.text;

  if (!Array.isArray(output.sections) || output.sections.length !== REQUIRED_REPORT_SECTION_IDS.length) {
    throw new Error('Report provider returned an incomplete section set');
  }

  const sections = output.sections as ReportContentSection[];
  const ids = new Set<string>();
  for (const section of sections) {
    if (
      !section ||
      typeof section.id !== 'string' ||
      section.id.length > 64 ||
      typeof section.title !== 'string' ||
      section.title.trim().length === 0 ||
      section.title.length > 180 ||
      typeof section.body !== 'string' ||
      section.body.trim().length === 0 ||
      section.body.length > 8_000 ||
      ids.has(section.id) ||
      (section.bullets !== undefined &&
        (!Array.isArray(section.bullets) ||
          section.bullets.length > 20 ||
          section.bullets.some((item) =>
            typeof item !== 'string' || item.trim().length === 0 || item.length > 1_000)))
    ) {
      throw new Error('Report provider returned an invalid section');
    }
    ids.add(section.id);
  }

  if (REQUIRED_REPORT_SECTION_IDS.some((id) => !ids.has(id))) {
    throw new Error('Report provider omitted a required report section');
  }

  if (sections.some((section) =>
    !reportText.includes(section.title) || !reportText.includes(section.body),
  )) {
    throw new Error('Report text does not match its structured sections');
  }
}
