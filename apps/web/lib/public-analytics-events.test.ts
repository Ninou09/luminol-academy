import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  aiReferralEvents,
  analyticsChoiceKey,
  getAnalyticsChoice,
  identifyAiReferral,
  publicEvents,
  storeAnalyticsChoice,
  sanitizeAnalyticsEvent,
  trackPublicAction,
  trackPublicAiReferral,
  trackPublicEvent,
} from './public-analytics-events';

const origin = 'https://academy.example';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('coarse AI referral events', () => {
  it('recognizes only known AI provider hosts or exact standalone source tags', () => {
    const landing = `${origin}/en?private=someone@example.test`;
    expect(identifyAiReferral(landing, 'https://chatgpt.com/c/private')).toBe(
      aiReferralEvents.chatgpt,
    );
    expect(identifyAiReferral(landing, 'https://chat.openai.com/')).toBe(
      aiReferralEvents.chatgpt,
    );
    expect(identifyAiReferral(landing, 'https://gemini.google.com/app')).toBe(
      aiReferralEvents.gemini,
    );
    expect(
      identifyAiReferral(landing, 'https://www.perplexity.ai/search?q=private'),
    ).toBe(aiReferralEvents.perplexity);
    expect(identifyAiReferral(landing, 'https://copilot.microsoft.com/')).toBe(
      aiReferralEvents.copilot,
    );
    expect(identifyAiReferral(`${landing}&utm_source=chatgpt.com`, '')).toBe(
      aiReferralEvents.chatgpt,
    );
    expect(
      identifyAiReferral(
        `${landing}&utm_source=gemini`,
        'https://gemini.google.com/',
      ),
    ).toBe(aiReferralEvents.gemini);
  });

  it('does not classify spoofed hosts, unrelated search traffic or ambiguous tags', () => {
    const landing = `${origin}/en`;
    for (const referrer of [
      '',
      'chatgpt.com',
      'https://chatgpt.com.attacker.test/',
      'https://malicious.chatgpt.com/',
      'https://chatgpt.com@attacker.test/',
      'https://attacker.test/?source=chatgpt.com',
      'https://attacker.test@chatgpt.com/',
      'https://chatgpt.com:4444/',
      'http://chatgpt.com/',
      'https://www.google.com/search?q=gemini',
      'https://www.bing.com/',
      'https://openai.com/',
      `${origin}/en/programmes`,
    ])
      expect(identifyAiReferral(landing, referrer)).toBeNull();
    for (const search of [
      'utm_source=chatgpt.com.attacker.test',
      'utm_source=chatgpt%40example.test',
      'utm_source=chatgpt.com%2Fprivate',
      'utm_source=gemini&utm_source=gemini',
      'utm_source=gemini&utm_source=chatgpt',
      'utm_medium=chatgpt',
      'q=chatgpt.com',
    ])
      expect(identifyAiReferral(`${landing}?${search}`, '')).toBeNull();
    expect(
      identifyAiReferral(
        `${landing}?utm_source=gemini`,
        'https://chatgpt.com/',
      ),
    ).toBeNull();
    expect(
      identifyAiReferral(
        `${landing}?utm_source=gemini`,
        'https://unrelated.test/',
      ),
    ).toBeNull();
    expect(
      identifyAiReferral(`${landing}?utm_source=gemini`, landing),
    ).toBeNull();
    expect(
      identifyAiReferral(
        `${landing}?utm_source=unknown`,
        'https://gemini.google.com/',
      ),
    ).toBeNull();
  });

  function stubLanding(
    href: string,
    navigationName = href,
    type = 'navigate',
    source = 'https://chatgpt.com/',
  ) {
    const va = vi.fn();
    const referrer = vi.fn(() => source);
    const setItem = vi.fn();
    let choice: string | null = null;
    vi.stubGlobal('localStorage', {
      getItem: () => choice,
      setItem,
    });
    vi.stubGlobal('window', {
      va,
      location: { href, origin },
      performance: {
        getEntriesByType: () => [{ name: navigationName, type }],
      },
    });
    vi.stubGlobal('document', {
      get referrer() {
        return referrer();
      },
    });
    return {
      va,
      referrer,
      setItem,
      consent: (value: string) => {
        choice = value;
      },
    };
  }

  it('checks enabled/current consent before reading attribution and sends only a fixed name once', () => {
    const { va, referrer, consent, setItem } = stubLanding(
      `${origin}/ar/programmes/private?utm_source=chatgpt&email=private#token`,
    );
    vi.stubEnv('NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS', '1');
    expect(trackPublicAiReferral()).toBe(false);
    consent('declined');
    expect(trackPublicAiReferral()).toBe(false);
    consent('accepted');
    vi.stubEnv('NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS', '0');
    expect(trackPublicAiReferral()).toBe(false);
    expect(referrer).not.toHaveBeenCalled();
    expect(va).not.toHaveBeenCalled();
    vi.stubEnv('NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS', '1');
    expect(trackPublicAiReferral()).toBe(true);
    expect(trackPublicAiReferral()).toBe(false);
    expect(trackPublicAction(aiReferralEvents.chatgpt)).toBe(false);
    consent('declined');
    expect(trackPublicAiReferral()).toBe(false);
    consent('accepted');
    expect(trackPublicAiReferral()).toBe(false);
    expect(referrer).toHaveBeenCalledTimes(1);
    expect(setItem).not.toHaveBeenCalled();
    expect(va).toHaveBeenCalledExactlyOnceWith('event', {
      name: aiReferralEvents.chatgpt,
    });
    expect(
      sanitizeAnalyticsEvent(
        {
          type: 'event',
          url: `${origin}/ar/programmes/private?q=private#token`,
          name: aiReferralEvents.chatgpt,
          data: { referrer: 'private' },
        },
        origin,
      ),
    ).toEqual({
      type: 'event',
      url: `${origin}/ar/programmes`,
      name: aiReferralEvents.chatgpt,
    });
  });

  it('avoids attributing a later SPA route, reload, or nonpublic page', () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS', '1');
    for (const [href, navigationName, type] of [
      [`${origin}/en/contact`, `${origin}/en`, 'navigate'],
      [`${origin}/en`, `${origin}/en`, 'reload'],
      [`${origin}/en`, `${origin}/en`, 'back_forward'],
      [
        `${origin}/en/certificates/private`,
        `${origin}/en/certificates/private`,
        'navigate',
      ],
    ] as const) {
      const { va, referrer, consent } = stubLanding(href, navigationName, type);
      consent('accepted');
      expect(trackPublicAiReferral()).toBe(false);
      expect(referrer).not.toHaveBeenCalled();
      expect(va).not.toHaveBeenCalled();
    }
  });

  it('does not add an event when provider metadata could contain a full referring URL', () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS', '1');
    const href = `${origin}/en?utm_source=chatgpt`;
    const { va, consent } = stubLanding(
      href,
      href,
      'navigate',
      'https://chatgpt.com/c/private?email=someone@example.test#private',
    );
    consent('accepted');
    expect(trackPublicAiReferral()).toBe(false);
    expect(va).not.toHaveBeenCalled();
    const taggedOnly = stubLanding(href, href, 'navigate', '');
    taggedOnly.consent('accepted');
    expect(trackPublicAiReferral()).toBe(true);
    expect(taggedOnly.va).toHaveBeenCalledExactlyOnceWith('event', {
      name: aiReferralEvents.chatgpt,
    });
  });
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
      '/en/%70rivate',
      '/en/Private',
      '/en/123/private',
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
