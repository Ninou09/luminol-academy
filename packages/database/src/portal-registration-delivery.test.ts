import { describe, expect, it, vi } from 'vitest';
import {
  isPublicRegistrationAddress,
  registrationDeliveryConfig,
  sendPortalRegistration,
  type RegistrationTransport,
} from './portal-registration-delivery';
import {
  buildPortalRegistrationEvent,
  portalRegistrationEventId,
} from './portal-registration';

const endpoint =
  'https://crm.example.com/api/integrations/portal/registrations';
const token = 'r'.repeat(64);
const env = {
  LUMINOL_PORTAL_REGISTRATION_DELIVERY_ENABLED: '1',
  LUMINOL_PORTAL_REGISTRATION_CONTRACT_VERIFIED: '1',
  LUMINOL_PORTAL_REGISTRATION_NOTICE_VERIFIED: '1',
  LUMINOL_PORTAL_REGISTRATION_ENDPOINT: endpoint,
  LUMINOL_PORTAL_REGISTRATION_VERIFIED_ORIGIN: 'https://crm.example.com',
  LUMINOL_PORTAL_REGISTRATION_TOKEN: token,
};
const config = registrationDeliveryConfig(env)!;
const learnerId = 'c' + 'a'.repeat(24);
function event(deletion = false) {
  const name = deletion
    ? 'VERIFIED_STUDENT_DELETED'
    : 'VERIFIED_STUDENT_REGISTERED';
  return buildPortalRegistrationEvent({
    id: portalRegistrationEventId(learnerId, name),
    learnerId,
    event: name,
    verifiedAt: new Date('2026-12-27T00:00:00.000Z'),
  });
}
function receipt(eventValue = event(), status = 'NEW') {
  return {
    contract_version: 1,
    external_id: eventValue.external_id,
    learner_id: eventValue.learner_id,
    status,
    replayed: false,
  };
}

describe('registration delivery gates', () => {
  it('requires independently approved exact origin, path, notice and unique token; capture may be off', () => {
    expect(config).toEqual({ endpoint, token });
    for (const key of Object.keys(env))
      expect(
        registrationDeliveryConfig({ ...env, [key]: undefined }),
      ).toBeNull();
    for (const value of [
      'http://crm.example.com/api/integrations/portal/registrations',
      'https://crm.example.com/api/portal/registrations',
      'https://crm.example.com/api/integrations/portal/registrations?x=1',
      'https://crm.example.com/api/integrations/portal/registrations#x',
      'https://user:pass@crm.example.com/api/integrations/portal/registrations',
      'https://crm.other.com/api/integrations/portal/registrations',
      'https://127.0.0.1/api/integrations/portal/registrations',
      'https://x.internal/api/integrations/portal/registrations',
      'https://crm.example.com:8443/api/integrations/portal/registrations',
    ]) {
      expect(
        registrationDeliveryConfig({
          ...env,
          LUMINOL_PORTAL_REGISTRATION_ENDPOINT: value,
          // A wrong external origin must not be accepted unless separately configured.
          ...(value.includes('crm.other.com')
            ? {}
            : {
                LUMINOL_PORTAL_REGISTRATION_VERIFIED_ORIGIN: new URL(value)
                  .origin,
              }),
        }),
      ).toBeNull();
    }
    for (const key of [
      'LUMINOL_CRM_INTAKE_TOKEN',
      'LUMINOL_CRM_STUDENT_STATUS_TOKEN',
      'CRON_SECRET',
      'CLERK_SECRET_KEY',
      'CLERK_WEBHOOK_SECRET',
    ])
      expect(registrationDeliveryConfig({ ...env, [key]: token })).toBeNull();
    expect(
      registrationDeliveryConfig({
        ...env,
        LUMINOL_PORTAL_REGISTRATION_SYNC_ENABLED: '0',
      }),
    ).toEqual(config);
  });

  it.each([
    '0.1.2.3',
    '10.1.2.3',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.0.1',
    '192.168.10.1',
    '192.0.0.1',
    '192.0.2.1',
    '192.88.99.1',
    '198.18.0.1',
    '198.51.100.1',
    '203.0.113.1',
    '100.64.0.1',
    '224.1.1.1',
    '255.255.255.255',
    '::1',
    '::ffff:127.0.0.1',
    'not-an-ip',
  ])('does not connect to unsafe or non-IPv4 address %s', (value) => {
    expect(isPublicRegistrationAddress(value)).toBe(false);
  });

  it('accepts public IPv4 address classes', () => {
    expect(isPublicRegistrationAddress('1.1.1.1')).toBe(true);
    expect(isPublicRegistrationAddress('8.8.8.8')).toBe(true);
  });

  it('never sends malformed or excessive payload and requires exact receipt correlation', async () => {
    const good = event();
    const transport = vi.fn<RegistrationTransport>().mockResolvedValue({
      status: 200,
      body: JSON.stringify(receipt(good)),
    });
    expect(await sendPortalRegistration(config, good, transport)).toEqual({
      kind: 'delivered',
      status: 'NEW',
    });
    expect(transport).toHaveBeenCalledWith(config, good);
    expect(Object.keys(good).sort()).toEqual([
      'contract_version',
      'event',
      'external_id',
      'learner_id',
      'scope',
      'verified_at',
    ]);
    expect(
      await sendPortalRegistration(
        config,
        { ...good, learner_id: 'bad' },
        transport,
      ),
    ).toMatchObject({ kind: 'review' });
    expect(transport).toHaveBeenCalledTimes(1);
    for (const body of [
      JSON.stringify({ ...receipt(good), email: 'private@example.test' }),
      JSON.stringify({ ...receipt(good), learner_id: 'c' + 'b'.repeat(24) }),
      JSON.stringify({ ...receipt(good), external_id: 'bad' }),
      JSON.stringify({ ...receipt(good), replayed: 0 }),
      JSON.stringify({ ...receipt(good), contract_version: 2 }),
      '{}',
      '{',
      'x'.repeat(2049),
    ]) {
      transport.mockResolvedValueOnce({ status: 200, body });
      expect(
        await sendPortalRegistration(config, good, transport),
      ).toMatchObject({ kind: 'review' });
    }
  });

  it('accepts terminal DELETED receipt for late registration, but rejects nondeleted deletion receipt', async () => {
    const registration = event(),
      deletion = event(true);
    const transport = vi.fn<RegistrationTransport>();
    for (const value of [registration, deletion]) {
      transport.mockResolvedValueOnce({
        status: 200,
        body: JSON.stringify(receipt(value, 'DELETED')),
      });
      expect(await sendPortalRegistration(config, value, transport)).toEqual({
        kind: 'delivered',
        status: 'DELETED',
      });
    }
    for (const status of ['NEW', 'REVIEWED']) {
      transport.mockResolvedValueOnce({
        status: 200,
        body: JSON.stringify(receipt(deletion, status)),
      });
      expect(await sendPortalRegistration(config, deletion, transport)).toEqual(
        { kind: 'review', code: 'INVALID_RECEIPT' },
      );
    }
  });

  it('classifies transient and terminal errors without exposing response or credentials', async () => {
    const transport = vi.fn<RegistrationTransport>();
    for (const status of [409, 429, 500, 503]) {
      transport.mockResolvedValueOnce({ status, body: 'private' });
      expect(
        await sendPortalRegistration(config, event(), transport),
      ).toMatchObject({ kind: 'retry' });
    }
    for (const status of [301, 302, 307, 308, 400, 401, 403, 404]) {
      transport.mockResolvedValueOnce({ status, body: 'private' });
      expect(
        await sendPortalRegistration(config, event(), transport),
      ).toMatchObject({ kind: 'review' });
    }
    transport.mockRejectedValueOnce(new Error('offline private secret'));
    expect(await sendPortalRegistration(config, event(), transport)).toEqual({
      kind: 'retry',
      code: 'TRANSPORT_OR_RECEIPT_UNCERTAIN',
    });
  });

  it('direct transport blocks local literal before opening HTTPS connection', async () => {
    expect(
      await sendPortalRegistration(
        {
          endpoint: 'https://127.0.0.1/api/integrations/portal/registrations',
          token,
        },
        event(),
      ),
    ).toEqual({ kind: 'review', code: 'UNSAFE_ADDRESS' });
  });
});
