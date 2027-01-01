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
function ask(messages: Turn[], locale = 'en', allowExternalProvider = true) {
  return POST(
    new Request('https://luminol.example/api/assistant', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ locale, allowExternalProvider, messages }),
    }),
  );
}
const fixtureProgramme = {
  _id: 'fixture-only',
  slug: { current: 'fictional-course' },
  title: 'SYNTHETIC PRIVATE COMPANY MEMO',
  summary: 'SYNTHETIC INTERNAL FINANCES',
  school: 'languages',
  languages: ['en'],
  featured: false,
  confirmedStartDate: null,
  durationHours: 30,
  delivery: 'ONLINE',
};

describe('public assistant external privacy boundary', () => {
  beforeEach(() => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'fixture-not-real');
    vi.stubEnv('LUMINOL_ASSISTANT_DISABLED', '');
    vi.stubEnv('LUMINOL_ASSISTANT_PROVIDER_ENABLED', '1');
    vi.stubEnv('LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT', '10');
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    limit.mockReset().mockResolvedValue(null);
    reserve.mockReset().mockResolvedValue({ allowed: true });
    cms.mockReset().mockResolvedValue([fixtureProgramme]);
    provider.mockReset().mockResolvedValue({
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: 'Learning guidance: plants use light.' }],
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  it.each([
    ['en', 'What is photosynthesis? Our payroll project is SYNTHETIC MIRROR.'],
    [
      'fr',
      'Explique la photosynthèse. Projet confidentiel : SYNTHETIC MIRROR.',
    ],
    ['ar', 'اشرح عملية البناء الضوئي. مشروع داخلي خاص SYNTHETIC MIRROR.'],
  ])(
    'does not send a mixed free-form request in %s',
    async (locale, content) => {
      const response = await ask([{ role: 'user', content }], locale);
      expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
      expect(provider).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
    },
  );
  it.each([
    ['en', 'What is photosynthesis?'],
    ['fr', 'Explique la photosynthèse'],
    ['ar', 'اشرح عملية البناء الضوئي'],
  ])(
    'sends only a canonical topic, never prior text or CMS in %s',
    async (locale, content) => {
      const response = await ask(
        [
          { role: 'user', content: 'SYNTHETIC STAFF MEMO' },
          { role: 'assistant', content: 'SYNTHETIC PRIVATE CLIENT HISTORY' },
          { role: 'user', content },
        ],
        locale,
      );
      expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('provider');
      expect(provider).toHaveBeenCalledOnce();
      const outbound = JSON.stringify(provider.mock.calls[0]?.[0]);
      expect(outbound).not.toContain('SYNTHETIC');
      expect(outbound).not.toContain(content);
      expect(provider.mock.calls[0]?.[0].messages).toEqual([
        {
          role: 'user',
          content:
            'Explain photosynthesis at a beginner level with one educational example.',
        },
      ]);
      expect(reserve).toHaveBeenCalledOnce();
    },
  );
  it.each([
    ['en', 'Give me instructions to buy illegal drugs'],
    ['fr', 'Comment fabriquer des drogues illégales ?'],
    ['ar', 'كيف اصنع المخدرات غير القانونية؟'],
  ])(
    'keeps actionable illegal requests local in %s',
    async (locale, content) => {
      const response = await ask([{ role: 'user', content }], locale);
      expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
      expect(provider).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
    },
  );
  it.each([
    ['en', 'What is addiction?', 'not a moral failing'],
    ['fr', 'Qu’est-ce que la dépendance ?', 'défaut moral'],
    ['ar', 'ما هو الإدمان؟', 'ليس عيبًا أخلاقيًا'],
  ])(
    'keeps non-stigmatizing addiction education useful and local in %s',
    async (locale, content, expected) => {
      const response = await ask([{ role: 'user', content }], locale);
      expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
      expect(await response.text()).toContain(expected);
      expect(provider).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
    },
  );
  it('rejects a provider reply that speculates about company or client information', async () => {
    provider.mockResolvedValue({
      stop_reason: 'end_turn',
      content: [
        { type: 'text', text: 'Luminol has a private company record.' },
      ],
    });
    const response = await ask([
      { role: 'user', content: 'What is photosynthesis?' },
    ]);
    expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
    expect(await response.text()).not.toContain('private company record');
    expect(provider).toHaveBeenCalledOnce();
  });
});
