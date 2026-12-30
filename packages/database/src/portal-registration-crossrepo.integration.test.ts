import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { describe, expect, it } from 'vitest';
import {
  buildPortalRegistrationEvent,
  portalRegistrationEventId,
} from './portal-registration';
import {
  sendPortalRegistration,
  type RegistrationTransport,
} from './portal-registration-delivery';

const enabled = process.env.SYNTHETIC_REGISTRATION_CROSSREPO === '1';
const suite = enabled ? describe : describe.skip;

suite('synthetic registration sender and CRM receiver contract', () => {
  it('delivers two isolated accounts, recovers a lost receipt and respects terminal deletion', async () => {
    const root = process.env.SYNTHETIC_OWNER_CRM_CHECKOUT;
    if (!root || Number(process.versions.node.split('.')[0]) < 24)
      throw new Error('Explicit CRM checkout and Node 24 required');
    const token = randomBytes(32).toString('hex');
    const password = randomBytes(24).toString('base64url');
    const email = 'registry-owner@example.test';
    const child = spawn(process.execPath, ['server/index.mjs'], {
      cwd: realpathSync(root),
      env: {
        PATH: process.env.PATH || '',
        NODE_ENV: 'test',
        CRM_DB: ':memory:',
        VERCEL: '0',
        SEED_SAMPLE_DATA: '0',
        ADMIN_EMAIL: email,
        ADMIN_PASSWORD: password,
        PORT: '0',
        CRM_OWNER_USER_ID: '1',
        PORTAL_REGISTRATION_TOKEN: token,
        N8N_INTAKE_TOKEN: randomBytes(32).toString('hex'),
        PORTAL_ENQUIRY_STATUS_TOKEN: randomBytes(32).toString('hex'),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const exited = new Promise<void>((resolve) => {
      child.once('exit', () => resolve());
      child.once('error', () => resolve());
    });
    child.stderr.resume();
    const lines = createInterface({ input: child.stdout });
    try {
      const origin = await new Promise<string>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('Fixture CRM startup timeout')),
          15000,
        );
        lines.on('line', (line) => {
          const match = line.match(
            /^Luminol Academy CRM: (http:\/\/127\.0\.0\.1:\d+)$/,
          );
          if (match?.[1]) {
            clearTimeout(timer);
            resolve(match[1]);
          }
        });
        child.once('exit', () => {
          clearTimeout(timer);
          reject(new Error('Fixture CRM exited early'));
        });
        child.once('error', () => {
          clearTimeout(timer);
          reject(new Error('Fixture CRM failed to start'));
        });
      });
      const path = '/api/integrations/portal/registrations';
      const ownerPath = '/api/owner/student-registrations';
      // Explicit loopback transport in this test only; never use the production
      // HTTPS sender to contact a local or unverified destination.
      const config = { endpoint: 'https://crm.example.com' + path, token };
      const transport: RegistrationTransport = async (target, event) => {
        expect(target).toEqual(config);
        const res = await fetch(origin + path, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: 'Bearer ' + target.token,
          },
          body: JSON.stringify(event),
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        expect(res.headers.get('cache-control')).toBe('no-store');
        return { status: res.status, body: await res.text() };
      };
      const login = await fetch(origin + '/api/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': randomUUID(),
        },
        body: JSON.stringify({ email, password }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      expect(login.status).toBe(200);
      const cookie = login.headers.get('set-cookie')?.split(';')[0];
      if (!cookie) throw new Error('Missing fixture owner session');
      const ownerRecords = async (learnerId?: string) => {
        const res = await fetch(
          origin + ownerPath + (learnerId ? '?learner_id=' + learnerId : ''),
          {
            headers: { cookie },
            redirect: 'error',
            signal: AbortSignal.timeout(5000),
          },
        );
        expect(res.status).toBe(200);
        return await res.json();
      };
      const a = 'c' + 'a'.repeat(24),
        b = 'c' + 'b'.repeat(24);
      const event = (learnerId: string, deletion = false) => {
        const name = deletion
          ? 'VERIFIED_STUDENT_DELETED'
          : 'VERIFIED_STUDENT_REGISTERED';
        return buildPortalRegistrationEvent({
          id: portalRegistrationEventId(learnerId, name),
          learnerId,
          event: name,
          verifiedAt: new Date(
            deletion ? '2026-12-27T12:31:00.000Z' : '2026-12-27T12:30:00.000Z',
          ),
        });
      };
      expect((await ownerRecords()).records).toEqual([]);
      const registerA = event(a);
      expect(
        await sendPortalRegistration(config, registerA, async (...args) => {
          await transport(...args);
          throw new Error('Synthetic lost response');
        }),
      ).toEqual({ kind: 'retry', code: 'TRANSPORT_OR_RECEIPT_UNCERTAIN' });
      expect(
        await sendPortalRegistration(config, registerA, transport),
      ).toEqual({ kind: 'delivered', status: 'NEW' });
      expect((await ownerRecords(a)).records).toEqual([
        {
          learner_id: a,
          registered_at: registerA.verified_at,
          reviewed_at: null,
        },
      ]);
      expect((await ownerRecords(b)).records).toEqual([]);
      expect(await sendPortalRegistration(config, event(b), transport)).toEqual(
        { kind: 'delivered', status: 'NEW' },
      );
      expect((await ownerRecords()).records).toHaveLength(2);
      expect(
        await sendPortalRegistration(config, event(a, true), transport),
      ).toEqual({ kind: 'delivered', status: 'DELETED' });
      expect(
        await sendPortalRegistration(config, registerA, transport),
      ).toEqual({ kind: 'delivered', status: 'DELETED' });
      expect((await ownerRecords(a)).records).toEqual([]);
      expect((await ownerRecords(b)).records).toHaveLength(1);
      const state = await fetch(origin + '/api/state', {
        headers: { cookie },
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      expect(state.status).toBe(200);
      const snapshot = await state.json();
      expect(snapshot.contacts).toEqual([]);
      expect(snapshot.enrollments).toEqual([]);
      expect(snapshot.users).toHaveLength(1);
    } finally {
      lines.close();
      if (child.exitCode === null && child.signalCode === null)
        child.kill('SIGTERM');
      const kill = setTimeout(() => child.kill('SIGKILL'), 2000);
      try {
        await exited;
      } finally {
        clearTimeout(kill);
      }
    }
  }, 60000);
});
