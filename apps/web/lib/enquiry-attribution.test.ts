import { describe, expect, it } from 'vitest';

import {
  getCurrentEnquiryAttribution,
  getSameOriginReferrerPath,
} from './enquiry-attribution';

describe('public enquiry campaign attribution', () => {
  it('captures only supported current-page UTM values and pathname', () => {
    expect(
      getCurrentEnquiryAttribution({
        pathname: '/fr/contact',
        search:
          '?utm_source=instagram&utm_medium=paid_social&utm_campaign=august-psychology&utm_content=reel-03&email=private%40example.com',
      }),
    ).toEqual({
      landingPath: '/fr/contact',
      utmSource: 'instagram',
      utmMedium: 'paid_social',
      utmCampaign: 'august-psychology',
      utmContent: 'reel-03',
    });
  });

  it('uses a safe same-origin source pathname when a generic contact page receives the enquiry', () => {
    const referrerPathname = getSameOriginReferrerPath(
      'https://academy.example.com/ar/programmes/acceptance-commitment-therapy-act?private=value',
      'https://academy.example.com',
    );

    expect(
      getCurrentEnquiryAttribution({
        pathname: '/ar/contact',
        search: '',
        referrerPathname,
      }),
    ).toEqual({
      landingPath: '/ar/programmes/acceptance-commitment-therapy-act',
      utmSource: undefined,
      utmMedium: undefined,
      utmCampaign: undefined,
      utmContent: undefined,
    });
  });

  it('rejects cross-origin referrers and malformed referrer values', () => {
    expect(
      getSameOriginReferrerPath(
        'https://external.example/path',
        'https://academy.example.com',
      ),
    ).toBeUndefined();
    expect(
      getSameOriginReferrerPath('not a url', 'https://academy.example.com'),
    ).toBeUndefined();
  });

  it('omits blank attribution and never stores the query string as landing context', () => {
    expect(
      getCurrentEnquiryAttribution({
        pathname: '/ar/contact',
        search: '?utm_source=%20%20&utm_campaign=',
      }),
    ).toEqual({
      landingPath: '/ar/contact',
      utmSource: undefined,
      utmMedium: undefined,
      utmCampaign: undefined,
      utmContent: undefined,
    });
  });

  it.each([
    '/en/certificates/SYNTHETIC-only-verification-id',
    '/fr/requests/synthetic-private-request',
    '/ar/newsletter/unsubscribe',
    '/en/sign-in',
    '/en/unknown/synthetic-opaque-id',
    '/en/programmes/hidden%2Fopaque-id',
    '/en/about/synthetic-private-detail',
  ])('does not forward non-marketing referrer path %s', (privatePath) => {
    const origin = 'https://academy.example.test';
    expect(
      getSameOriginReferrerPath(origin + privatePath, origin),
    ).toBeUndefined();
    expect(
      getCurrentEnquiryAttribution({
        pathname: '/fr/contact',
        search: '',
        referrerPathname: privatePath,
      }).landingPath,
    ).toBe('/fr/contact');
  });

  it('drops unsafe or ambiguous marketing values without dropping valid multilingual labels', () => {
    const data = getCurrentEnquiryAttribution({
      pathname: '/ar/contact',
      search:
        '?utm_source=first&utm_source=second&utm_medium=paid_social&utm_campaign=%D8%B4%D8%AA%D8%A7%D8%A1%202026&utm_content=fixture%40example.test',
    });
    expect(data).toMatchObject({
      landingPath: '/ar/contact',
      utmSource: undefined,
      utmMedium: 'paid_social',
      utmCampaign: 'شتاء 2026',
      utmContent: undefined,
    });
    expect(
      getCurrentEnquiryAttribution({
        pathname: '/en/contact',
        search:
          '?utm_campaign=https%3A%2F%2Fexample.test%2Fprivate%3Ftoken%3Dfixture',
      }).utmCampaign,
    ).toBeUndefined();
    expect(
      getCurrentEnquiryAttribution({
        pathname: '/en/contact',
        search: '?utm_source=Archive&utm_content=120260634590040059',
        referrerPathname: '/en/programmes/cbt-techniques-course',
      }),
    ).toMatchObject({
      landingPath: '/en/programmes/cbt-techniques-course',
      utmSource: 'Archive',
      utmContent: '120260634590040059',
    });
  });

  it('rejects unknown oversized paths and bounds valid campaign labels before submission', () => {
    const attribution = getCurrentEnquiryAttribution({
      pathname: `/pppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppp`,
      search: `?utm_campaign=cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc`,
    });

    expect(attribution.landingPath).toBeUndefined();
    expect(attribution.utmCampaign).toHaveLength(160);
  });
});
