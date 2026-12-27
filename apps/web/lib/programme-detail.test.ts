import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getPublicProgrammeBySlug,
  normalizePublicProgrammeSlug,
} from './programme-detail';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('getPublicProgrammeBySlug', () => {
  it('distinguishes upstream errors from genuinely missing programmes for public rendering', async () => {
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'abc123xy');
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response('', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      getPublicProgrammeBySlug('example', false, true),
    ).rejects.toThrow('CMS unavailable');
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ result: null }), { status: 200 }),
    );
    await expect(
      getPublicProgrammeBySlug('example', false, true),
    ).resolves.toBeNull();
  });

  it('rejects unsafe slugs without calling Sanity', async () => {
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'abc123xy');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(getPublicProgrammeBySlug('../draft')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns validated published detail content and approved media', async () => {
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'abc123xy');
    vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'production');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          result: {
            _id: 'programme-act',
            title: 'العلاج بالتقبل والالتزام ACT',
            summary:
              'دورة تدريبية متخصصة في العلاج بالتقبل والالتزام ACT، تقدم مدخلًا إلى مبادئ هذا التوجه وتطبيقاته العملية.',
            localizedCopy: {
              en: {
                title: 'Acceptance and Commitment Therapy (ACT)',
                summary:
                  'A reviewed English summary for the published ACT programme detail.',
                bodyText: 'A reviewed English detail body.',
                outcomes: ['A reviewed English outcome'],
                audience: ['A reviewed English audience'],
              },
            },
            slug: { current: 'acceptance-commitment-therapy-act' },
            school: 'psychology',
            languages: ['ar'],
            delivery: 'Hybrid',
            featured: false,
            bodyText:
              'تقدم هذه الدورة مدخلًا تطبيقيًا إلى العلاج بالتقبل والالتزام.\nتركز الدورة على تنمية المرونة النفسية.',
            outcomes: [
              'فهم المبادئ الأساسية للعلاج بالتقبل والالتزام ACT',
              'التعرف على مفهوم المرونة النفسية',
            ],
            audience: ['الأخصائيون والأخصائيات النفسيون'],
            image: {
              url: 'https://cdn.sanity.io/images/abc123xy/production/act-1060x1484.png',
              alt: 'ملصق دورة العلاج بالتقبل والالتزام ACT',
              crop: null,
              hotspot: null,
              dimensions: { width: 1060, height: 1484 },
            },
          },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await getPublicProgrammeBySlug(
      'acceptance-commitment-therapy-act',
    );

    expect(result).toMatchObject({
      _id: 'programme-act',
      school: 'psychology',
      localizedCopy: {
        en: {
          title: 'Acceptance and Commitment Therapy (ACT)',
          summary:
            'A reviewed English summary for the published ACT programme detail.',
          bodyText: 'A reviewed English detail body.',
          outcomes: ['A reviewed English outcome'],
          audience: ['A reviewed English audience'],
        },
      },
      languages: ['ar'],
      outcomes: [
        'فهم المبادئ الأساسية للعلاج بالتقبل والالتزام ACT',
        'التعرف على مفهوم المرونة النفسية',
      ],
      audience: ['الأخصائيون والأخصائيات النفسيون'],
      image: {
        url: 'https://cdn.sanity.io/images/abc123xy/production/act-1060x1484.png',
      },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestedUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(requestedUrl.hostname).toBe('abc123xy.api.sanity.io');
    expect(requestedUrl.pathname).toContain('/data/query/production');
    expect(requestedUrl.searchParams.get('$slug')).toBe(
      '"acceptance-commitment-therapy-act"',
    );

    const query = requestedUrl.searchParams.get('query') ?? '';
    expect(query).toContain('active == true');
    expect(query).toContain('!(_id in path("drafts.**"))');
    expect(query).toContain('image.publicationApproved');
    expect(query).toContain('pt::text(body)');
    expect(query).toContain('localizedCopy.fr.body');
    expect(query).toContain('localizedCopy.en.outcomes');
    expect(query).toContain('localizedCopy.en.audience');
  });

  it('fails closed when the CMS payload is malformed', async () => {
    vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'abc123xy');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            result: {
              _id: 'programme-bad',
              title: 'Bad programme',
              summary: 'This record has an invalid public school value.',
              slug: { current: 'bad-programme' },
              school: 'private-school',
            },
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(getPublicProgrammeBySlug('bad-programme')).resolves.toBeNull();
  });
});

describe('programme route slug normalization', () => {
  it.each([
    ['SCHEMA-THERAPY-COURSE', 'schema-therapy-course'],
    ['  ACT-THERAPY-TECHNIQUES-COURSE  ', 'act-therapy-techniques-course'],
    ['learning-difficulties-course', 'learning-difficulties-course'],
  ])(
    'normalizes a valid public slug for the same lookup',
    (input, canonical) => {
      expect(normalizePublicProgrammeSlug(input)).toBe(canonical);
    },
  );

  it.each([
    '../draft',
    'example/course',
    'example?draft=true',
    '',
    'x'.repeat(97),
  ])('rejects non-addressable programme routes', (input) => {
    expect(normalizePublicProgrammeSlug(input)).toBeNull();
  });
});
