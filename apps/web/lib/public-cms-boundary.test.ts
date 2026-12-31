import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getProgrammesForSchool, getPublicProgrammes } from './sanity';
import { getPublicProgrammeBySlug } from './programme-detail';
import { getEventSchedule } from './public-events';

const programme = {
  _id: 'synthetic-published-programme',
  title: 'Synthetic published programme',
  summary:
    'A completely synthetic programme description for publication tests.',
  slug: { current: 'synthetic-programme' },
  school: 'psychology',
  languages: ['fr'],
};
const now = new Date('2027-01-03T10:00:00Z');

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'publiccmsfixture');
  vi.stubEnv('NEXT_PUBLIC_SANITY_DATASET', 'fixtures');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('public Sanity request boundary', () => {
  it.each([
    ['school programmes', () => getProgrammesForSchool('psychology'), []],
    ['public catalogue', () => getPublicProgrammes(), []],
    [
      'programme detail',
      () => getPublicProgrammeBySlug(programme.slug.current),
      null,
    ],
    ['public event schedule', () => getEventSchedule(now), []],
  ] as const)(
    'requests only published records for %s',
    async (_label, load, result) => {
      const fetch = vi.fn(async () => Response.json({ result }));
      vi.stubGlobal('fetch', fetch);
      await load();
      expect(fetch).toHaveBeenCalledOnce();
      const [url, options] = fetch.mock.calls[0] as unknown as [
        URL,
        RequestInit,
      ];
      const query = url.searchParams.get('query');
      expect(url.origin).toBe('https://publiccmsfixture.api.sanity.io');
      expect(url.searchParams.get('perspective')).toBe('published');
      expect(query).toContain('active == true');
      expect(query).toContain('!(_id in path("drafts.**"))');
      expect(query).toContain('!(_id in path("versions.**"))');
      expect(new Headers(options?.headers).get('authorization')).toBeNull();
    },
  );

  it.each([
    'drafts.synthetic-programme',
    'versions.synthetic-release.synthetic-programme',
  ])(
    'rejects a reserved unpublished document returned by a malformed or misconfigured CMS: %s',
    async (_id) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: URL) => {
          const record = { ...programme, _id };
          return Response.json({
            result: url.searchParams.has('$slug') ? record : [record],
          });
        }),
      );
      await expect(getProgrammesForSchool('psychology')).resolves.toBeNull();
      await expect(getPublicProgrammes()).resolves.toBeNull();
      await expect(
        getPublicProgrammeBySlug(programme.slug.current),
      ).resolves.toBeNull();
      await expect(
        getPublicProgrammeBySlug(programme.slug.current, true),
      ).rejects.toThrow('Invalid programme');
    },
  );

  it('still returns validated published programme content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: URL) =>
        Response.json({
          result: url.searchParams.has('$slug') ? programme : [programme],
        }),
      ),
    );
    await expect(getProgrammesForSchool('psychology')).resolves.toMatchObject([
      { _id: programme._id },
    ]);
    await expect(getPublicProgrammes()).resolves.toMatchObject([
      { _id: programme._id },
    ]);
    await expect(
      getPublicProgrammeBySlug(programme.slug.current, true),
    ).resolves.toMatchObject({ _id: programme._id });
  });
});
