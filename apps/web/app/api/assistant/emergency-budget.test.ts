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
const emergency = vi.hoisted(() => vi.fn());
vi.mock('../../../lib/assistant-emergency-budget.server', () => ({
  consumeEmergencyAssistantBudget: emergency,
}));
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
  emergency.mockReset().mockReturnValue(null);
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

describe('durable rate limiter degradation', () => {
  it('enforces the local fallback budget when the durable guard is unavailable', async () => {
    limit.mockResolvedValue({ unavailable: true });
    emergency.mockReturnValue({ retryAfter: 45 });
    const result = await ask([user('What is spaced repetition?')]);
    expect(result.status).toBe(429);
    expect(result.headers.get('Retry-After')).toBe('45');
    expect(emergency).toHaveBeenCalledOnce();
    expect(provider).not.toHaveBeenCalled();
    expect(cms).not.toHaveBeenCalled();
  });
  it('preserves local guidance when allowed, without paid model or CMS', async () => {
    limit.mockResolvedValue({ unavailable: true });
    const result = await ask([user('What is spaced repetition?')]);
    expect(result.status).toBe(200);
    expect(result.headers.get('X-Luminol-Assistant-Mode')).toBe('local');
    expect(emergency).toHaveBeenCalledOnce();
    expect(provider).not.toHaveBeenCalled();
    expect(cms).not.toHaveBeenCalled();
  });
  it('does not consume emergency capacity when the durable budget is healthy or crisis safety returns first', async () => {
    await ask([user('What is spaced repetition?')], 'en', false);
    expect(emergency).not.toHaveBeenCalled();
    limit.mockResolvedValue({ unavailable: true });
    emergency.mockReturnValue({ retryAfter: 45 });
    const crisis = await ask([user('I want to kill myself')]);
    expect(crisis.status).toBe(200);
    expect(emergency).not.toHaveBeenCalled();
  });
});
