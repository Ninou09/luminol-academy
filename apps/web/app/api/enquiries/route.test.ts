import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  afterTasks,
  createEnquiry,
  createKeyedEnquiry,
  findEnquiry,
  dispatchEnquiryCommunications,
  getPublicProgrammeBySlug,
  getCurrentPublicEvents,
  scheduleAfter,
  queryRaw,
  storeCrmQueuedEnquiry,
} = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  storeCrmQueuedEnquiry: vi.fn(),
  afterTasks: [] as Array<() => Promise<unknown> | unknown>,
  createEnquiry: vi.fn(),
  createKeyedEnquiry: vi.fn(),
  findEnquiry: vi.fn(),
  dispatchEnquiryCommunications: vi.fn(),
  getPublicProgrammeBySlug: vi.fn(),
  getCurrentPublicEvents: vi.fn(),
  scheduleAfter: vi.fn((task: () => Promise<unknown> | unknown) => {
    afterTasks.push(task);
  }),
}));

vi.mock('@luminol/database', () => ({
  crmIntakeConfig: () => ({
    enabled:
      process.env.LUMINOL_CRM_INTAKE_CAPTURE_ENABLED === '1' &&
      process.env.LUMINOL_CRM_INTAKE_DELIVERY_ENABLED === '1' &&
      process.env.LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED === '1',
    waitlistVerified:
      process.env.LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED === '1',
  }),
  crmIntakeCaptureEnabled: () =>
    process.env.LUMINOL_CRM_INTAKE_CAPTURE_ENABLED === '1',
  storeCrmQueuedEnquiry,
  db: {
    enquiry: {
      create: createEnquiry,
      createMany: createKeyedEnquiry,
      findUnique: findEnquiry,
    },
    $transaction: (
      task: (transaction: { $queryRaw: typeof queryRaw }) => unknown,
    ) => task({ $queryRaw: queryRaw }),
  },
}));

vi.mock('../../../lib/public-events', () => ({
  getPublicEvents: async () => [
    { id: 'short-term-therapies', status: 'waitlist' },
  ],
  getCurrentPublicEvents,
}));

vi.mock('../../../lib/programme-detail', () => ({
  getPublicProgrammeBySlug,
}));

vi.mock('../../../lib/enquiry-communications.server', () => ({
  dispatchEnquiryCommunications,
}));

vi.mock('next/server', () => ({ after: scheduleAfter }));

import { POST } from './route';
import { readSubmissionId } from '../../../lib/public-form-submission.server';

const validEnquiry = {
  name: 'Luminol Learner',
  email: 'learner@example.com',
  phone: '',
  city: 'Blida',
  preferredContact: 'EMAIL',
  deliveryPreference: 'FLEXIBLE',
  timingPreference: 'WITHIN_MONTH',
  school: 'PSYCHOLOGY',
  message: 'I would like help choosing the most suitable program.',
  locale: 'en',
  consent: true,
  website: '',
};

function createRequest(
  body: unknown,
  address = '203.0.113.10',
  headers: Record<string, string> = {},
) {
  return new Request('https://luminol.example/api/enquiries', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': address,
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe('POST /api/enquiries', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('LUMINOL_CRM_INTAKE_CAPTURE_ENABLED', '0');
    vi.stubEnv('LUMINOL_NATIVE_WAITLIST_ENABLED', '0');
    vi.stubEnv('LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED', '0');
    storeCrmQueuedEnquiry
      .mockReset()
      .mockResolvedValue({ id: 'queued_1', created: true });
    vi.stubEnv(
      'DATABASE_URL',
      'postgresql://fixture:fixture@localhost:5432/fixture',
    );
    vi.stubEnv('PUBLIC_API_RATE_LIMIT_SECRET', 'test-only-rate-limit-secret');
    const counts = new Map<string, number>();
    queryRaw.mockReset();
    queryRaw.mockImplementation((sql: TemplateStringsArray, key?: string) => {
      if (!key || !sql[0]?.includes('INSERT')) return [];
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return [{ count, retryAfter: 900 }];
    });
    afterTasks.length = 0;
    createEnquiry.mockReset();
    createKeyedEnquiry.mockReset().mockResolvedValue({ count: 1 });
    findEnquiry.mockReset().mockResolvedValue(null);
    createEnquiry.mockResolvedValue({ id: 'enquiry_1' });
    dispatchEnquiryCommunications.mockReset();
    dispatchEnquiryCommunications.mockResolvedValue({
      staffNotificationsQueued: 1,
      visitorAcknowledgement: 'sent',
      failures: 0,
    });
    getPublicProgrammeBySlug.mockReset();
    getPublicProgrammeBySlug.mockResolvedValue(null);
    scheduleAfter.mockClear();
    getCurrentPublicEvents
      .mockReset()
      .mockResolvedValue([{ id: 'short-term-therapies', status: 'waitlist' }]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects the native waitlist until the approved delivery contract is ready', async () => {
    const response = await POST(
      createRequest({
        ...validEnquiry,
        preferredContact: 'PHONE',
        phone: '+213555123456',
        deliveryPreference: 'ONLINE',
        waitlistSlug: 'short-term-therapies',
        waitlistRole: 'PRACTITIONER',
      }),
    );
    expect(response.status).toBe(503);
    expect(createEnquiry).not.toHaveBeenCalled();
    expect(storeCrmQueuedEnquiry).not.toHaveBeenCalled();
    expect(getCurrentPublicEvents).not.toHaveBeenCalled();
  });

  it.each([
    { events: null },
    {
      events: [
        {
          id: 'short-term-therapies',
          status: 'waitlist',
          scheduleStatus: 'cancelled',
        },
      ],
    },
    {
      events: [
        {
          id: 'short-term-therapies',
          status: 'waitlist',
          scheduleStatus: 'postponed',
        },
      ],
    },
  ])(
    'refuses a new waitlist submission on an unavailable or closed current schedule (%j)',
    async ({ events }) => {
      for (const flag of [
        'LUMINOL_NATIVE_WAITLIST_ENABLED',
        'LUMINOL_CRM_INTAKE_CAPTURE_ENABLED',
        'LUMINOL_CRM_INTAKE_DELIVERY_ENABLED',
        'LUMINOL_CRM_WORKER_VERIFIED',
        'LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED',
        'LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED',
      ])
        vi.stubEnv(flag, '1');
      vi.stubEnv(
        'LUMINOL_CRM_INTAKE_TOKEN',
        'synthetic-only-token-012345678901234',
      );
      getCurrentPublicEvents.mockResolvedValue(events);
      const response = await POST(
        createRequest({
          ...validEnquiry,
          preferredContact: 'PHONE',
          phone: '+213555123456',
          deliveryPreference: 'ONLINE',
          waitlistSlug: 'short-term-therapies',
          waitlistRole: 'PRACTITIONER',
        }),
      );
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        code: 'waitlist_unavailable',
      });
      expect(getCurrentPublicEvents).toHaveBeenCalledWith(
        expect.any(AbortSignal),
      );
      expect(response.headers.get('Retry-After')).toBe(
        events === null ? '30' : null,
      );
      expect(storeCrmQueuedEnquiry).not.toHaveBeenCalled();
      expect(createKeyedEnquiry).not.toHaveBeenCalled();
      expect(createEnquiry).not.toHaveBeenCalled();
      expect(scheduleAfter).not.toHaveBeenCalled();
    },
  );

  it('queues an approved waitlist with verified server context and no parallel staff notification', async () => {
    for (const flag of [
      'LUMINOL_NATIVE_WAITLIST_ENABLED',
      'LUMINOL_CRM_INTAKE_CAPTURE_ENABLED',
      'LUMINOL_CRM_INTAKE_DELIVERY_ENABLED',
      'LUMINOL_CRM_WORKER_VERIFIED',
      'LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED',
      'LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED',
    ])
      vi.stubEnv(flag, '1');
    vi.stubEnv(
      'LUMINOL_CRM_INTAKE_TOKEN',
      'synthetic-only-token-012345678901234',
    );
    const response = await POST(
      createRequest({
        ...validEnquiry,
        preferredContact: 'PHONE',
        phone: '+213555123456',
        deliveryPreference: 'ONLINE',
        waitlistSlug: 'short-term-therapies',
        waitlistRole: 'PRACTITIONER',
      }),
    );
    expect(response.status).toBe(201);
    expect(storeCrmQueuedEnquiry).toHaveBeenCalledWith(
      expect.anything(),
      undefined,
      expect.objectContaining({
        source: 'website-waitlist',
        school: 'TRAINING',
        programmeSlug: 'short-term-therapies',
        deliveryPreference: 'ONLINE',
      }),
      { waitlistRole: 'PRACTITIONER' },
    );
    expect(scheduleAfter).not.toHaveBeenCalled();
    expect(createEnquiry).not.toHaveBeenCalled();
  });

  const programmeModeFlags = [
    'LUMINOL_NATIVE_WAITLIST_ENABLED',
    'LUMINOL_CRM_INTAKE_CAPTURE_ENABLED',
    'LUMINOL_CRM_INTAKE_DELIVERY_ENABLED',
    'LUMINOL_CRM_WORKER_VERIFIED',
    'LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED',
    'LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED',
  ] as const;
  const outlineInterest = {
    ...validEnquiry,
    locale: 'fr',
    programmeSlug: 'cbt-techniques-course',
    programmeInterest: 'reviewed-outline',
    school: 'GENERAL',
    city: '',
    message: '',
    timingPreference: undefined,
  };

  it.each(programmeModeFlags)(
    'fails closed until general programme gate %s is enabled',
    async (missingFlag) => {
      programmeModeFlags.forEach((flag) =>
        vi.stubEnv(flag, flag === missingFlag ? '0' : '1'),
      );
      const response = await POST(createRequest(outlineInterest));
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        code: 'programme_intake_unavailable',
      });
      expect(storeCrmQueuedEnquiry).not.toHaveBeenCalled();
      expect(createEnquiry).not.toHaveBeenCalled();
    },
  );

  it('queues a historical outline only as ordinary programme information, using exact source title', async () => {
    programmeModeFlags.forEach((flag) => vi.stubEnv(flag, '1'));
    const response = await POST(createRequest(outlineInterest));
    expect(response.status).toBe(201);
    expect(storeCrmQueuedEnquiry).toHaveBeenCalledWith(
      expect.anything(),
      undefined,
      expect.objectContaining({
        programmeSlug: 'cbt-techniques-course',
        programmeTitleSnapshot:
          'Techniques de thérapie cognitivo-comportementale',
        school: 'PSYCHOLOGY',
        message: '',
      }),
      {},
    );
    expect(getPublicProgrammeBySlug).not.toHaveBeenCalled();
    expect(scheduleAfter).not.toHaveBeenCalled();
    expect(createEnquiry).not.toHaveBeenCalled();
  });

  it('accepts short-term training as an information request and routes it to TRAINING', async () => {
    programmeModeFlags.forEach((flag) => vi.stubEnv(flag, '1'));
    const response = await POST(
      createRequest({
        ...outlineInterest,
        programmeSlug: 'short-term-therapies',
        school: 'PSYCHOLOGY',
      }),
    );
    expect(response.status).toBe(201);
    expect(storeCrmQueuedEnquiry).toHaveBeenCalledWith(
      expect.anything(),
      undefined,
      expect.objectContaining({
        programmeSlug: 'short-term-therapies',
        school: 'TRAINING',
      }),
      {},
    );
    expect(getPublicProgrammeBySlug).not.toHaveBeenCalled();
  });

  it.each([
    'unknown-programme',
    'acceptance-commitment-therapy-act',
    'act-therapy-techniques-course',
  ])(
    'rejects unreviewed or CMS-only slug %s as outline interest',
    async (programmeSlug) => {
      programmeModeFlags.forEach((flag) => vi.stubEnv(flag, '1'));
      const response = await POST(
        createRequest({ ...outlineInterest, programmeSlug }),
      );
      expect(response.status).toBe(410);
      expect(createEnquiry).not.toHaveBeenCalled();
      expect(storeCrmQueuedEnquiry).not.toHaveBeenCalled();
    },
  );

  it('does not use the historical outline to bypass CMS verification', async () => {
    programmeModeFlags.forEach((flag) => vi.stubEnv(flag, '1'));
    const response = await POST(
      createRequest({
        ...outlineInterest,
        programmeInterest: 'published-programme',
      }),
    );
    expect(response.status).toBe(410);
    expect(getPublicProgrammeBySlug).toHaveBeenCalledWith(
      'cbt-techniques-course',
      true,
    );
    expect(storeCrmQueuedEnquiry).not.toHaveBeenCalled();
  });

  it.each([
    { programmeSlug: undefined },
    { waitlistSlug: 'short-term-therapies' },
    { waitlistRole: 'PRACTITIONER' },
    { city: 'Blida' },
    { message: 'Unexpected free text' },
    { timingPreference: 'SOON' },
    { preferredContact: 'PHONE', email: '', phone: '123456' },
    { phone: '+213555123456' },
    { preferredContact: 'PHONE', phone: '+213555123456' },
  ])('rejects invalid compact programme intake %j', async (fields) => {
    programmeModeFlags.forEach((flag) => vi.stubEnv(flag, '1'));
    const response = await POST(
      createRequest({ ...outlineInterest, ...fields }),
    );
    expect(response.status).toBe(400);
    expect(storeCrmQueuedEnquiry).not.toHaveBeenCalled();
  });

  it('keeps newsletter and ordinary enquiries separate until independently verified', async () => {
    const { shouldCapturePublicEnquiry } =
      await import('../../../lib/public-form-submission.server');
    for (const flag of [
      'LUMINOL_CRM_INTAKE_CAPTURE_ENABLED',
      'LUMINOL_CRM_INTAKE_DELIVERY_ENABLED',
      'LUMINOL_CRM_WORKER_VERIFIED',
      'LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED',
      'LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED',
    ])
      vi.stubEnv(flag, '1');
    expect(shouldCapturePublicEnquiry('newsletter')).toBe(false);
    expect(shouldCapturePublicEnquiry(undefined)).toBe(false);
    expect(shouldCapturePublicEnquiry('website-waitlist')).toBe(true);
    vi.stubEnv('LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED', '1');
    expect(shouldCapturePublicEnquiry('newsletter')).toBe(false);
    expect(shouldCapturePublicEnquiry(undefined)).toBe(true);
  });

  it('stores a qualified same-origin enquiry without retaining request metadata', async () => {
    const response = await POST(
      createRequest(validEnquiry, '203.0.113.10', {
        'content-type': 'application/json; charset=utf-8',
        'sec-fetch-site': 'same-origin',
      }),
    );

    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('retry-after')).toBeNull();
    expect(createEnquiry).toHaveBeenCalledWith({
      data: {
        name: validEnquiry.name,
        email: validEnquiry.email,
        phone: null,
        city: validEnquiry.city,
        preferredContact: validEnquiry.preferredContact,
        deliveryPreference: validEnquiry.deliveryPreference,
        timingPreference: validEnquiry.timingPreference,
        school: validEnquiry.school,
        programmeSlug: null,
        programmeTitleSnapshot: null,
        landingPath: null,
        utmSource: null,
        utmMedium: null,
        utmCampaign: null,
        utmContent: null,
        message: validEnquiry.message,
        locale: validEnquiry.locale,
        consent: true,
      },
    });
    expect(scheduleAfter).toHaveBeenCalledOnce();
    await afterTasks[0]?.();
    expect(dispatchEnquiryCommunications).toHaveBeenCalledWith({
      id: 'enquiry_1',
      name: validEnquiry.name,
      email: validEnquiry.email,
      phone: null,
      preferredContact: validEnquiry.preferredContact,
      school: validEnquiry.school,
      programmeTitleSnapshot: null,
      locale: validEnquiry.locale,
      message: validEnquiry.message,
    });
  });

  it('persists phone-first enquiries without forcing an email address', async () => {
    const enquiry = {
      ...validEnquiry,
      email: '',
      preferredContact: 'WHATSAPP',
      phone: '+213 555 12 34 56',
    };

    const response = await POST(createRequest(enquiry, '203.0.113.24'));

    expect(response.status).toBe(201);
    expect(createEnquiry).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: '',
        phone: enquiry.phone,
        preferredContact: 'WHATSAPP',
      }),
    });
  });

  it('rejects unusable contact numbers before storage and accepts Arabic-Indic digits', async () => {
    const draft = { ...validEnquiry, email: '', preferredContact: 'PHONE' };
    const invalid = await POST(
      createRequest({ ...draft, phone: 'not-a-number' }),
    );
    expect(invalid.status).toBe(400);
    expect(createEnquiry).not.toHaveBeenCalled();
    const valid = await POST(
      createRequest({ ...draft, phone: '٠٥٥٥ ١٢ ٣٤ ٥٦' }),
    );
    expect(valid.status).toBe(201);
    expect(createEnquiry).toHaveBeenCalledWith({
      data: expect.objectContaining({ phone: '0555 12 34 56' }),
    });
  });

  it('finds an existing pre-normalization submission when the visitor retries across a release', async () => {
    const draft = {
      ...validEnquiry,
      email: '',
      preferredContact: 'PHONE',
      phone: '٠٥٥٥ ١٢ ٣٤ ٥٦',
    };
    const request = createRequest(draft, '203.0.113.99', {
      'idempotency-key': '01a4b03b-48ce-4ac7-a16c-ef579842178e',
    });
    // Existing releases hashed this original validated draft without changing
    // its digits. A new storage normalization must not change the lookup ID.
    const oldId = readSubmissionId(request, 'enquiry', draft).id!;
    findEnquiry.mockImplementation(({ where }: { where: { id: string } }) =>
      Promise.resolve(where.id === oldId ? { id: oldId } : null),
    );
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(findEnquiry).toHaveBeenCalledWith({
      where: { id: oldId },
      select: { id: true },
    });
    expect(createKeyedEnquiry).not.toHaveBeenCalled();
  });

  it('accepts a valid enquiry but strips private path and raw contact-like campaign data before storage', async () => {
    const response = await POST(
      createRequest({
        ...validEnquiry,
        landingPath: '/en/certificates/SYNTHETIC-only-verification-id',
        utmSource: 'instagram',
        utmMedium: 'paid_social',
        utmCampaign: 'Hiver 2026 – psychologie',
        utmContent: 'fixture@example.test',
      }),
    );
    expect(response.status).toBe(201);
    expect(createEnquiry).toHaveBeenCalledWith({
      data: expect.objectContaining({
        landingPath: null,
        utmSource: 'instagram',
        utmMedium: 'paid_social',
        utmCampaign: 'Hiver 2026 – psychologie',
        utmContent: null,
      }),
    });
  });

  it('persists only submitted bounded campaign attribution fields', async () => {
    const campaignEnquiry = {
      ...validEnquiry,
      landingPath: '/fr/contact',
      utmSource: 'instagram',
      utmMedium: 'paid_social',
      utmCampaign: 'august-psychology',
      utmContent: 'reel-03',
    };

    const response = await POST(
      createRequest(campaignEnquiry, '203.0.113.23', {
        'sec-fetch-site': 'same-origin',
        referer:
          'https://example.invalid/private?email=private%40example.com&utm_term=ignored',
      }),
    );

    expect(response.status).toBe(201);
    expect(createEnquiry).toHaveBeenCalledWith({
      data: expect.objectContaining({
        landingPath: '/fr/contact',
        utmSource: 'instagram',
        utmMedium: 'paid_social',
        utmCampaign: 'august-psychology',
        utmContent: 'reel-03',
      }),
    });
    expect(createEnquiry).not.toHaveBeenCalledWith({
      data: expect.objectContaining({
        referer: expect.anything(),
        utmTerm: expect.anything(),
      }),
    });
  });

  it('keeps non-browser clients compatible when Fetch Metadata is absent', async () => {
    const response = await POST(createRequest(validEnquiry, '203.0.113.15'));

    expect(response.status).toBe(201);
    expect(createEnquiry).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported media types before persistence', async () => {
    const response = await POST(
      createRequest(validEnquiry, '203.0.113.16', {
        'content-type': 'text/plain',
      }),
    );

    expect(response.status).toBe(415);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(createEnquiry).not.toHaveBeenCalled();
  });

  it('rejects explicit cross-site browser submissions before persistence', async () => {
    const response = await POST(
      createRequest(validEnquiry, '203.0.113.17', {
        'sec-fetch-site': 'cross-site',
      }),
    );

    expect(response.status).toBe(403);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(createEnquiry).not.toHaveBeenCalled();
  });

  it('rejects invalid and honeypot submissions', async () => {
    const invalid = await POST(
      createRequest({ ...validEnquiry, consent: false }, '203.0.113.11'),
    );
    const honeypot = await POST(
      createRequest(
        { ...validEnquiry, website: 'https://spam.example' },
        '203.0.113.12',
      ),
    );

    expect(invalid.status).toBe(400);
    expect(honeypot.status).toBe(400);
    expect(invalid.headers.get('cache-control')).toBe('no-store');
    expect(honeypot.headers.get('cache-control')).toBe('no-store');
    expect(createEnquiry).not.toHaveBeenCalled();
  });

  it('rejects contact preferences without the required contact details', async () => {
    const missingPhone = await POST(
      createRequest(
        { ...validEnquiry, preferredContact: 'WHATSAPP', phone: '' },
        '203.0.113.19',
      ),
    );

    expect(missingPhone.status).toBe(400);
    expect(createEnquiry).not.toHaveBeenCalled();
  });

  it('stores a minimal enquiry with absent qualification fields as null', async () => {
    const response = await POST(
      createRequest(
        {
          name: 'Luminol Learner',
          phone: '0555 12 34 56',
          preferredContact: 'WHATSAPP',
          school: 'PSYCHOLOGY',
          locale: 'ar',
          consent: true,
        },
        '203.0.113.18',
      ),
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ submitted: true });
    expect(createEnquiry).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: '',
        message: '',
        city: null,
        deliveryPreference: null,
        timingPreference: null,
        preferredContact: 'WHATSAPP',
        phone: '0555 12 34 56',
      }),
    });
  });

  it('persists a phone number when WhatsApp follow-up is requested', async () => {
    const enquiry = {
      ...validEnquiry,
      preferredContact: 'WHATSAPP',
      phone: '+213 555 12 34 56',
    };

    const response = await POST(createRequest(enquiry, '203.0.113.20'));

    expect(response.status).toBe(201);
    expect(createEnquiry).toHaveBeenCalledWith({
      data: expect.objectContaining({
        phone: enquiry.phone,
        preferredContact: 'WHATSAPP',
      }),
    });
  });

  it('persists only server-verified public programme context', async () => {
    getPublicProgrammeBySlug.mockResolvedValueOnce({
      school: 'psychology',
      title: 'Acceptance and Commitment Therapy',
      slug: { current: 'acceptance-commitment-therapy' },
    });

    const response = await POST(
      createRequest(
        {
          ...validEnquiry,
          school: 'TRAINING',
          programmeSlug: 'acceptance-commitment-therapy',
        },
        '203.0.113.21',
      ),
    );

    expect(response.status).toBe(201);
    expect(getPublicProgrammeBySlug).toHaveBeenCalledWith(
      'acceptance-commitment-therapy',
      true,
    );
    expect(createEnquiry).toHaveBeenCalledWith({
      data: expect.objectContaining({
        programmeSlug: 'acceptance-commitment-therapy',
        programmeTitleSnapshot: 'Acceptance and Commitment Therapy',
        school: 'PSYCHOLOGY',
      }),
    });
  });

  it.each([
    ['retired', 410],
    ['unavailable', 503],
  ] as const)('preserves course intent when %s', async (state, status) => {
    if (state === 'retired')
      getPublicProgrammeBySlug.mockResolvedValueOnce(null);
    else getPublicProgrammeBySlug.mockRejectedValueOnce(new Error('offline'));
    const response = await POST(
      createRequest(
        { ...validEnquiry, programmeSlug: 'retired-programme' },
        '203.0.113.22',
      ),
    );
    expect(response.status).toBe(status);
    expect(createEnquiry).not.toHaveBeenCalled();
  });

  it('returns a safe error when persistence fails', async () => {
    createEnquiry.mockRejectedValueOnce(new Error('database unavailable'));

    const response = await POST(createRequest(validEnquiry, '203.0.113.13'));

    expect(response.status).toBe(500);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({
      error: 'We could not save your enquiry. Please try again.',
    });
  });

  it('keeps the saved lead successful when background scheduling is unavailable', async () => {
    scheduleAfter.mockImplementationOnce(() => {
      throw new Error('after unavailable');
    });
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    const response = await POST(createRequest(validEnquiry, '203.0.113.25'));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ submitted: true });
    expect(createEnquiry).toHaveBeenCalledOnce();
    expect(consoleError).toHaveBeenCalledWith(
      'Enquiry communication scheduling failed',
      { enquiryId: 'enquiry_1' },
    );
    consoleError.mockRestore();
  });

  it('returns a retryable service error without writing data if the limiter fails', async () => {
    queryRaw.mockRejectedValueOnce(
      Object.assign(new Error('database connection unavailable'), {
        code: 'ECONNREFUSED',
      }),
    );
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const response = await POST(createRequest(validEnquiry));
      expect(response.status).toBe(503);
      expect(response.headers.get('x-request-id')).toMatch(/^[a-f0-9-]{36}$/);
      expect(createEnquiry).not.toHaveBeenCalled();
      expect(log).toHaveBeenCalledWith(
        JSON.stringify({
          event: 'public_rate_limit_unavailable',
          route: 'enquiries',
          requestId: response.headers.get('x-request-id'),
          reason: 'database_connection',
        }),
      );
    } finally {
      log.mockRestore();
    }
  });

  it('limits repeated submissions from one trusted edge address and returns retry timing', async () => {
    const address = '203.0.113.14';
    const responses = [];
    for (let index = 0; index < 6; index += 1) {
      responses.push(await POST(createRequest(validEnquiry, address)));
    }

    const rateLimited = responses.at(-1);
    expect(rateLimited?.status).toBe(429);
    expect(rateLimited?.headers.get('cache-control')).toBe('no-store');

    const retryAfter = Number(rateLimited?.headers.get('retry-after'));
    expect(Number.isInteger(retryAfter)).toBe(true);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(15 * 60);
    expect(createEnquiry).toHaveBeenCalledTimes(5);
  });

  it('confirms the saved operation after a lost response without dispatching it twice', async () => {
    vi.stubEnv('VERCEL', '');
    createKeyedEnquiry.mockResolvedValueOnce({ count: 1 });
    const headers = {
      'idempotency-key': 'ae520964-afdc-4b1f-ad04-1a29ab828f5b',
    };
    const submit = () => POST(createRequest(validEnquiry, undefined, headers));

    const first = await submit();
    expect(first.status).toBe(201);
    expect(findEnquiry).toHaveBeenCalledOnce();
    const id = createKeyedEnquiry.mock.calls[0]?.[0].data.id as string;
    expect(id).toMatch(/^c[0-9a-f]{24}$/);
    findEnquiry.mockResolvedValueOnce({ id });
    await expect(submit()).resolves.toHaveProperty('status', 200);
    expect(createKeyedEnquiry).toHaveBeenCalledOnce();
    expect(scheduleAfter).toHaveBeenCalledOnce();
    expect(createEnquiry).not.toHaveBeenCalled();
  });
});
