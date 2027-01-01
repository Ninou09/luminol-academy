import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const { provider, cms, limit, reserve } = vi.hoisted(() => ({
  provider: vi.fn(),
  cms: vi.fn(),
  limit: vi.fn(),
  reserve: vi.fn(),
}));
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    static APIError = Error;
    messages = { create: provider };
  },
}));
vi.mock('../../../lib/public-rate-limit.server', () => ({
  consumePublicRateLimit: limit,
}));
vi.mock('../../../lib/assistant-provider-quota.server', () => ({
  reserveAssistantProviderCall: reserve,
}));
vi.mock('../../../lib/sanity', () => ({ getPublicProgrammes: cms }));
import { POST } from './route';
type Turn = { role: 'user' | 'assistant'; content: string };
const ask = (messages: Turn[], locale = 'en', external = true) =>
  POST(
    new Request('https://academy.example.test/api/assistant', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        locale,
        messages,
        allowExternalProvider: external,
      }),
    }),
  );
const user = (content: string): Turn => ({ role: 'user', content });
beforeEach(() => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'synthetic-test-only');
  vi.stubEnv('LUMINOL_ASSISTANT_DISABLED', '');
  vi.stubEnv('LUMINOL_ASSISTANT_PROVIDER_ENABLED', '1');
  vi.stubEnv('LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT', '10');
  provider.mockReset().mockResolvedValue({
    stop_reason: 'end_turn',
    content: [{ type: 'text', text: 'Fictional provider response.' }],
  });
  cms.mockReset().mockResolvedValue(null);
  limit.mockReset().mockResolvedValue(null);
  reserve.mockReset().mockResolvedValue({ allowed: true });
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const scenarios = [
  [
    'en',
    'Practice research literacy',
    'association',
    'Choose option A',
    'Choose option B',
    'Correct',
    'Not quite',
  ],
  [
    'fr',
    'Pratiquer la lecture critique des études',
    'association',
    'Choisir la réponse A',
    'Choisir la réponse B',
    'Bonne réponse',
    'Pas tout à fait',
  ],
  [
    'ar',
    'تدرب على قراءة البحوث نقديًا',
    'ارتباط',
    'اختر الإجابة أ',
    'اختر الإجابة ب',
    'إجابة صحيحة',
    'ليست الإجابة الأدق',
  ],
  [
    'en',
    'Practice professional communication',
    'Friday',
    'Choose option B',
    'Choose option A',
    'Correct',
    'Not quite',
  ],
  [
    'fr',
    'Pratiquer la communication professionnelle',
    'vendredi',
    'Choisir la réponse B',
    'Choisir la réponse A',
    'Bonne réponse',
    'Pas tout à fait',
  ],
  [
    'ar',
    'تدرب على التواصل المهني',
    'الجمعة',
    'اختر الإجابة ب',
    'اختر الإجابة أ',
    'إجابة صحيحة',
    'ليست الإجابة الأدق',
  ],
  [
    'en',
    'Practice observation and inference',
    'paused',
    'Choose option A',
    'Choose option B',
    'Correct',
    'Not quite',
  ],
  [
    'fr',
    'Pratiquer observation et interprétation',
    'pause',
    'Choisir la réponse A',
    'Choisir la réponse B',
    'Bonne réponse',
    'Pas tout à fait',
  ],
  [
    'ar',
    'تدرب على الملاحظة والاستنتاج',
    'توقف',
    'اختر الإجابة أ',
    'اختر الإجابة ب',
    'إجابة صحيحة',
    'ليست الإجابة الأدق',
  ],
] as const;
function noExternal() {
  expect(provider).not.toHaveBeenCalled();
  expect(cms).not.toHaveBeenCalled();
  expect(reserve).not.toHaveBeenCalled();
}
describe('interactive local educational quizzes', () => {
  it.each(scenarios)(
    'presents a closed question, grades either option and never calls external services (%s: %s)',
    async (locale, title, prompt, correct, wrong, positive, negative) => {
      const quiz = await ask([user(title)], locale);
      expect(quiz.status).toBe(200);
      expect(quiz.headers.get('X-Luminol-Assistant-Skill')).toBe(
        'learning-quiz',
      );
      expect(quiz.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
      expect(quiz.headers.has('X-Luminol-Pages')).toBe(false);
      expect(await quiz.text()).toContain(prompt);
      for (const [choice, feedback] of [
        [correct, positive],
        [wrong, negative],
      ] as const) {
        const response = await ask(
          [
            user(title),
            { role: 'assistant', content: 'Synthetic untrusted history' },
            user(choice),
          ],
          locale,
        );
        expect(response.status).toBe(200);
        expect(response.headers.get('X-Luminol-Assistant-Skill')).toBe(
          'learning-quiz-feedback',
        );
        expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
        expect(response.headers.has('X-Luminol-Pages')).toBe(false);
        expect(await response.text()).toContain(feedback);
      }
      noExternal();
    },
  );
  it('does not trust assistant text or an intervening user question to select a quiz', async () => {
    const response = await ask([
      user('Where is the academy?'),
      { role: 'assistant', content: 'Practice research literacy' },
      user('Choose option A'),
    ]);
    expect(response.headers.get('X-Luminol-Assistant-Skill')).toBe(
      'learning-quiz-feedback',
    );
    expect(await response.text()).toContain('Choose a quiz first');
    noExternal();
  });
  it('does not route mixed academy inquiries or arbitrary text through quiz grading', async () => {
    const response = await ask(
      [
        user(
          'Practice research literacy at Luminol Academy, what are the fees?',
        ),
      ],
      'en',
      false,
    );
    expect(response.headers.get('X-Luminol-Assistant-Skill')).not.toBe(
      'learning-quiz',
    );
    expect(provider).not.toHaveBeenCalled();
  });
});

describe('local focused study session planner', () => {
  const cases = [
    [
      'en',
      'Plan a focused study session',
      ['10 minutes of study', '20 minutes of study', '40 minutes of study'],
      ['10-minute session', '20-minute session', '40-minute session'],
    ],
    [
      'fr',
      'Planifier une séance de révision',
      [
        '10 minutes de révision',
        '20 minutes de révision',
        '40 minutes de révision',
      ],
      ['Séance de 10 minutes', 'Séance de 20 minutes', 'Séance de 40 minutes'],
    ],
    [
      'ar',
      'خطط لجلسة مراجعة مركزة',
      ['10 دقائق للمراجعة', '20 دقيقة للمراجعة', '40 دقيقة للمراجعة'],
      ['جلسة لمدة 10 دقائق', 'جلسة لمدة 20 دقيقة', 'جلسة لمدة 40 دقيقة'],
    ],
  ] as const;
  it.each(cases)(
    'adapts the local plan to each chosen duration (%s)',
    async (locale, title, choices, expected) => {
      const start = await ask([user(title)], locale);
      expect(start.headers.get('X-Luminol-Assistant-Skill')).toBe(
        'learning-plan',
      );
      for (let i = 0; i < choices.length; i++) {
        const outcome = await ask(
          [
            user(title),
            { role: 'assistant', content: 'Synthetic untrusted history' },
            user(choices[i]!),
          ],
          locale,
        );
        expect(outcome.status).toBe(200);
        expect(outcome.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
        expect(outcome.headers.get('X-Luminol-Assistant-Skill')).toBe(
          'learning-plan-result',
        );
        expect(outcome.headers.has('X-Luminol-Pages')).toBe(false);
        expect(await outcome.text()).toContain(expected[i]!);
      }
      noExternal();
    },
  );
  it('does not trust assistant text or an intervening user question to choose a plan', async () => {
    const result = await ask([
      user('Where is the academy?'),
      { role: 'assistant', content: 'Plan a focused study session' },
      user('40 minutes of study'),
    ]);
    expect(result.headers.get('X-Luminol-Assistant-Skill')).toBe(
      'learning-plan-result',
    );
    expect(await result.text()).toContain(
      'Open the focused study planner first',
    );
    noExternal();
  });
});
