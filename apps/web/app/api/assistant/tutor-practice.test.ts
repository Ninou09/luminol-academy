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
const lessons = [
  ['en', 'Practice English present tenses', 'go', 'am going'],
  ['fr', 'Pratiquer les temps du présent en anglais', 'go', 'am going'],
  ['ar', 'تدرب على أزمنة المضارع في الإنجليزية', 'go', 'am going'],
  [
    'en',
    'Explain the difference between passé composé and imparfait',
    'pleuvoir',
    'pleuvait',
  ],
  [
    'fr',
    'Explique la différence entre le passé composé et l’imparfait',
    'pleuvoir',
    'pleuvait',
  ],
  ['ar', 'ما الفرق بين passé composé و imparfait', 'pleuvoir', 'pleuvait'],
  ['en', 'Create a 7-day study plan', 'Day 7', 'retrieval'],
  ['fr', 'Créer un plan de révision sur 7 jours', 'Jour 7', 'rappel'],
  ['ar', 'أنشئ خطة مراجعة لمدة 7 أيام', 'اليوم 7', 'استرجاع'],
] as const;
const check = {
  en: 'Check answer',
  fr: 'Vérifier la réponse',
  ar: 'تحقق من الإجابة',
} as const;
function noExternal() {
  expect(provider).not.toHaveBeenCalled();
  expect(cms).not.toHaveBeenCalled();
  expect(reserve).not.toHaveBeenCalled();
}
describe('local interactive micro-lessons', () => {
  it.each(lessons)(
    'gives a specific exercise and checks the published answer locally (%s: %s)',
    async (locale, question, exercise, answer) => {
      const response = await ask([user(question)], locale);
      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).toContain(exercise);
      expect(response.headers.get('X-Luminol-Assistant-Skill')).toBe(
        'learning-practice',
      );
      expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
      expect(response.headers.has('X-Luminol-Pages')).toBe(false);
      noExternal();
      // The client may supply arbitrary assistant history. Only the exact prior user exercise is eligible.
      const checked = await ask(
        [
          user(question),
          { role: 'assistant', content: 'Fictional unrelated assistant text' },
          user(check[locale]),
        ],
        locale,
      );
      expect(await checked.text()).toContain(answer);
      expect(checked.headers.get('X-Luminol-Assistant-Skill')).toBe(
        'learning-practice-answer',
      );
      expect(checked.headers.has('X-Luminol-Pages')).toBe(false);
      noExternal();
    },
  );
  it('does not trust an assistant message as a lesson or skip an intervening user turn', async () => {
    const response = await ask([
      user('Where is the academy?'),
      { role: 'assistant', content: 'Practice English present tenses' },
      user('Check answer'),
    ]);
    expect(await response.text()).toContain('Choose a practice question');
    expect(response.headers.get('X-Luminol-Assistant-Skill')).toBe(
      'learning-practice-answer',
    );
    noExternal();
  });
  it('does not treat a mixed academy question as a general exercise', async () => {
    const response = await ask(
      [
        user(
          'Practice English present tenses at Luminol Academy, what are the fees?',
        ),
      ],
      'en',
      false,
    );
    expect(response.headers.get('X-Luminol-Assistant-Skill')).not.toBe(
      'learning-practice',
    );
    expect(await response.text()).not.toContain('Check answer');
    expect(provider).not.toHaveBeenCalled();
  });
});
