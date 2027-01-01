import { describe, expect, it } from 'vitest';
import { createEmergencyAssistantBudget } from './assistant-emergency-budget.server';

describe('bounded local assistant emergency budget', () => {
  it('limits known peers without letting unknown peers escape the global window', () => {
    let time = 0;
    const take = createEmergencyAssistantBudget({
      globalMax: 5,
      globalWindowMs: 60_000,
      peerMax: 2,
      peerWindowMs: 600_000,
      now: () => time,
    });
    expect(take('synthetic-a')).toBeNull();
    expect(take('synthetic-a')).toBeNull();
    expect(take('synthetic-a')).toEqual({ retryAfter: 600 });
    expect(take('synthetic-b')).toBeNull();
    expect(take(null)).toBeNull();
    expect(take('synthetic-new')).toEqual({ retryAfter: 60 });
    time = 60_000;
    expect(take('synthetic-a')).toEqual({ retryAfter: 540 });
    time = 600_000;
    expect(take('synthetic-a')).toBeNull();
  });
  it('keeps bounded peer capacity without evicting active counters', () => {
    let time = 0;
    const take = createEmergencyAssistantBudget({
      globalMax: 100,
      globalWindowMs: 60_000,
      peerMax: 1,
      peerWindowMs: 10_000,
      maxPeers: 1,
      now: () => time,
    });
    expect(take('a')).toBeNull();
    for (let i = 0; i < 10; i++) expect(take('new-' + i)).toBeNull();
    expect(take('a')).toEqual({ retryAfter: 10 });
    time = 10_000;
    expect(take('b')).toBeNull();
    expect(take('b')).toEqual({ retryAfter: 10 });
  });
});
