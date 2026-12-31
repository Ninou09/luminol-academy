import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const { provider, cms, schedule, limit, reserve } = vi.hoisted(() => ({
  provider: vi.fn(),
  cms: vi.fn(),
  schedule: vi.fn(),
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
vi.mock('../../../lib/public-events', () => ({
  getVerifiedEventSchedule: schedule,
}));
import { POST } from './route';
const fixture = {
  id: 'synthetic-event',
  title: {
    en: 'Synthetic published workshop',
    fr: 'Atelier public synthétique',
    ar: 'ورشة منشورة تجريبية',
  },
  date: '2027-01-03',
  nextDate: '2027-01-03',
  startsAt: '2027-01-03T10:30:00+01:00',
  venue: 'blida',
  presenters: [],
};
const ask = (content: string, locale: 'en' | 'fr' | 'ar' = 'en') =>
  POST(
    new Request('https://luminol.example/api/assistant', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        locale,
        allowExternalProvider: true,
        messages: [{ role: 'user', content }],
      }),
    }),
  );
beforeEach(() => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'synthetic-only-not-real');
  vi.stubEnv('LUMINOL_ASSISTANT_DISABLED', '');
  vi.stubEnv('LUMINOL_ASSISTANT_PROVIDER_ENABLED', '1');
  vi.stubEnv('LUMINOL_ASSISTANT_PROVIDER_DAILY_CALL_LIMIT', '10');
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  provider.mockReset().mockResolvedValue({
    stop_reason: 'end_turn',
    content: [{ type: 'text', text: 'Synthetic provider guidance' }],
  });
  cms.mockReset().mockResolvedValue(null);
  schedule.mockReset().mockResolvedValue({ confirmed: [fixture], next: null });
  limit.mockReset().mockResolvedValue(null);
  reserve.mockReset().mockResolvedValue({ allowed: true });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
describe('public upcoming events navigation', () => {
  it.each([
    ['en', 'What is the next workshop?', fixture.title.en],
    ['fr', 'Quel est le prochain atelier ?', fixture.title.fr],
    ['ar', 'ما هي الورشة القادمة؟', fixture.title.ar],
  ] as const)(
    'uses the verified public schedule in %s without provider or programme lookups',
    async (locale, question, title) => {
      const response = await ask(question, locale);
      expect(response.status).toBe(200);
      expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
      expect(response.headers.get('X-Luminol-Assistant-Skill')).toBe(
        'event-schedule',
      );
      expect(response.headers.get('X-Luminol-Pages')).toBe('/events,/contact');
      const text = await response.text();
      expect(text).toContain(title);
      expect(text).toMatch(/2027|٢٠٢٧/);
      expect(text).not.toContain('Synthetic provider guidance');
      expect(schedule).toHaveBeenCalledOnce();
      expect(schedule.mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal);
      expect(provider).not.toHaveBeenCalled();
      expect(cms).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
    },
  );
  it('does not call schedule or provider when the shared limiter is unavailable', async () => {
    limit.mockResolvedValue({ unavailable: true });
    const response = await ask('What is the next workshop?');
    expect(response.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
    expect(response.headers.get('X-Luminol-Pages')).toBe('/events,/contact');
    expect(await response.text()).toContain('cannot verify the current');
    expect(schedule).not.toHaveBeenCalled();
    expect(cms).not.toHaveBeenCalled();
    expect(provider).not.toHaveBeenCalled();
  });
  it('does not present a proposed workshop as a confirmed event', async () => {
    schedule.mockResolvedValue({
      confirmed: [],
      next: {
        id: null,
        date: '2027-01-04',
        title: fixture.title,
        venue: 'zoom',
      },
    });
    const response = await ask('What is the next workshop?');
    const text = await response.text();
    expect(text).toContain('proposed');
    expect(text).toContain('not confirmed');
    expect(text).toContain(fixture.title.en);
    expect(provider).not.toHaveBeenCalled();
  });
  it('does not invent dates when the public schedule is unavailable', async () => {
    schedule.mockResolvedValue(null);
    const response = await ask('What is the next workshop?');
    expect(await response.text()).toContain('cannot verify the current');
    expect(response.headers.has('X-Luminol-Assistant-Skill')).toBe(false);
    expect(provider).not.toHaveBeenCalled();
  });
  it('preserves rate-limiting and sensitive disclosure gates', async () => {
    limit.mockResolvedValue({ retryAfter: 60 });
    expect((await ask('What is the next workshop?')).status).toBe(429);
    limit.mockResolvedValue(null);
    const r = await ask(
      'What is the next workshop?\nPassword: synthetic-private-value',
    );
    expect(await r.text()).not.toContain('synthetic-private-value');
    expect(schedule).not.toHaveBeenCalled();
    expect(provider).not.toHaveBeenCalled();
  });
});
