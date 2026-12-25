import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  analyticsChoiceKey,
  getAnalyticsChoice,
  publicEvents,
  storeAnalyticsChoice,
  sanitizeAnalyticsEvent,
  trackPublicAction,
  trackPublicEvent,
} from './public-analytics-events';

const origin = 'https://academy.example';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('public conversion analytics', () => {
  it('retains anonymous recognized event names and strips all other fields', () => {
    expect(
      sanitizeAnalyticsEvent(
        {
          type: 'event',
          url: `${origin}/ar/programmes/private-token?q=private#email`,
          name: publicEvents.enquirySubmitted,
          data: { email: 'private' },
        },
        origin,
      ),
    ).toEqual({
      type: 'event',
      url: `${origin}/ar/programmes`,
      name: publicEvents.enquirySubmitted,
    });
  });
  it('accepts the documented minimal custom-event beforeSend shape', () => {
    expect(
      sanitizeAnalyticsEvent(
        { type: 'event', url: `${origin}/en/contact?private=1` },
        origin,
      ),
    ).toEqual({ type: 'event', url: `${origin}/en/contact` });
  });
  it('aggregates public routes and refuses external, verification and unknown events', () => {
    expect(
      sanitizeAnalyticsEvent(
        { type: 'pageview', url: `${origin}/fr/search?q=private` },
        origin,
      ),
    ).toEqual({ type: 'pageview', url: `${origin}/fr/search` });
    for (const path of [
      '/en/certificates/private',
      '/en/newsletter/unsubscribe/private',
      '/en/admin',
      'https://other.example/en',
    ])
      expect(
        sanitizeAnalyticsEvent({ type: 'pageview', url: path }, origin),
      ).toBeNull();
    expect(
      sanitizeAnalyticsEvent(
        { type: 'event', name: 'private text', url: `${origin}/en/contact` },
        origin,
      ),
    ).toBeNull();
  });
  it('withdraws a stale grant in memory even if storage writes fail', () => {
    const removeItem = vi.fn();
    const setItem = vi.fn().mockImplementationOnce(() => {
      throw new Error('Storage quota');
    });
    vi.stubGlobal('localStorage', {
      getItem: () => 'accepted',
      setItem,
      removeItem,
    });
    vi.stubGlobal('window', new EventTarget());
    storeAnalyticsChoice('declined');
    expect(getAnalyticsChoice()).toBe('declined');
    expect(removeItem).toHaveBeenCalledWith(analyticsChoiceKey);
    // A subsequent successful write restores normal cross-tab reads.
    storeAnalyticsChoice('accepted');
    expect(getAnalyticsChoice()).toBe('accepted');
  });
  it('requires the feature flag and current consent on every event', () => {
    const va = vi.fn();
    let choice: string | null = null;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === analyticsChoiceKey ? choice : null),
    });
    vi.stubGlobal('window', { va });
    vi.stubEnv('NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS', '1');
    expect(trackPublicEvent(publicEvents.enquiryStarted)).toBe(false);
    choice = 'accepted';
    expect(trackPublicAction('not a public event')).toBe(false);
    expect(trackPublicEvent(publicEvents.enquiryStarted)).toBe(true);
    expect(va).toHaveBeenCalledExactlyOnceWith('event', {
      name: publicEvents.enquiryStarted,
    });
    choice = 'declined';
    expect(trackPublicEvent(publicEvents.enquirySubmitted)).toBe(false);
    choice = 'accepted';
    vi.stubEnv('NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS', '0');
    expect(trackPublicEvent(publicEvents.enquirySubmitted)).toBe(false);
    expect(va).toHaveBeenCalledTimes(1);
  });
});
