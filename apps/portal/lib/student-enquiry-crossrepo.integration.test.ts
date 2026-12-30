import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { createInterface } from 'node:readline';
import {
  db,
  crmIntakeConfig,
  dispatchCrmIntakeBatch,
  fetchStudentCrmStatus,
  refreshStudentCrmStatuses,
  storeCrmQueuedEnquiry,
} from '@luminol/database';
import { describe, expect, it, vi } from 'vitest';
import {
  saveStudentEnquiry,
  getStudentEnquiries,
} from './student-enquiry.server';
import { studentEnquiryId, consultationRequestSlug } from './student-enquiry';
import { getStudentRequestPresentation } from './student-request-presentation';

// Only the provider identity is mocked. The sender, outbox, projection, receiver,
// staff review action and both databases run their actual application code.
const provider = vi.hoisted(() => ({ getUser: vi.fn() }));
vi.mock('@clerk/nextjs/server', () => ({
  clerkClient: async () => ({ users: provider }),
}));
const suite =
  process.env.SYNTHETIC_ENQUIRY_CROSSREPO === '1' ? describe : describe.skip;

suite('synthetic public and student enquiry to CRM round trip', () => {
  it('recovers a lost receipt, keeps the guest unowned and returns only the student’s exact review status', async () => {
    const url = new URL(process.env.DATABASE_URL ?? '');
    const root = process.env.SYNTHETIC_OWNER_CRM_CHECKOUT;
    if (
      !root ||
      url.hostname !== '127.0.0.1' ||
      url.pathname !== '/luminol_enquiry_test' ||
      Number(process.versions.node.split('.')[0]) < 24
    )
      throw new Error(
        'Dedicated loopback synthetic databases and Node 24 required',
      );
    const intakeToken = randomBytes(32).toString('hex');
    const statusToken = randomBytes(32).toString('hex');
    const password = randomBytes(24).toString('base64url');
    const ownerEmail = 'enquiry-owner@example.test';
    const intakePath = '/api/integrations/n8n/inquiries';
    const statusPath = '/api/integrations/portal/enquiry-status';
    const trusted = 'https://crm.example.com';
    for (const [key, value] of Object.entries({
      LUMINOL_CRM_INTAKE_CAPTURE_ENABLED: '1',
      LUMINOL_CRM_INTAKE_DELIVERY_ENABLED: '1',
      LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED: '1',
      LUMINOL_CRM_INTAKE_ENDPOINT: trusted + intakePath,
      LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN: trusted,
      LUMINOL_CRM_INTAKE_TOKEN: intakeToken,
      LUMINOL_PORTAL_ENQUIRIES_ENABLED: '1',
      LUMINOL_CRM_WORKER_VERIFIED: '1',
      LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED: '1',
    }))
      vi.stubEnv(key, value);
    const child = spawn(process.execPath, ['server/index.mjs'], {
      cwd: realpathSync(root),
      env: {
        PATH: process.env.PATH || '',
        NODE_ENV: 'test',
        CRM_DB: ':memory:',
        VERCEL: '0',
        SEED_SAMPLE_DATA: '0',
        ADMIN_EMAIL: ownerEmail,
        ADMIN_PASSWORD: password,
        PORT: '0',
        CRM_OWNER_USER_ID: '1',
        N8N_INTAKE_OWNER_ID: '1',
        N8N_INTAKE_TOKEN: intakeToken,
        PORTAL_ENQUIRY_STATUS_TOKEN: statusToken,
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
      const transport: typeof fetch = async (target, init) => {
        const requested = new URL(String(target));
        expect(requested.origin).toBe(trusted);
        expect([intakePath, statusPath]).toContain(requested.pathname);
        return fetch(origin + requested.pathname, init);
      };
      const login = await fetch(origin + '/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: ownerEmail, password }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      expect(login.status).toBe(200);
      const cookie = login.headers.get('set-cookie')?.split(';')[0];
      if (!cookie) throw new Error('Missing fixture owner session');
      const state = async () => {
        const res = await fetch(origin + '/api/state', {
          headers: { cookie },
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        expect(res.status).toBe(200);
        return await res.json();
      };
      const a = { id: 'synthetic-intake-a', clerkId: 'synthetic-clerk-a' };
      const b = { id: 'synthetic-intake-b', clerkId: 'synthetic-clerk-b' };
      const email = 'learner-a@example.test';
      const guestId = randomUUID();
      const input = {
        slug: consultationRequestSlug,
        consent: true as const,
        operationId: randomUUID(),
      };
      const studentId = studentEnquiryId(a.id, input);
      await db.user.createMany({
        data: [
          { ...a, email },
          { ...b, email: 'learner-b@example.test' },
        ],
      });
      provider.getUser.mockResolvedValue({
        id: a.clerkId,
        primaryEmailAddressId: 'primary',
        emailAddresses: [
          {
            id: 'primary',
            emailAddress: email,
            verification: { status: 'verified' },
          },
        ],
        firstName: 'Synthetic',
        lastName: 'Learner',
      });
      const guest = {
        name: 'Synthetic Guest',
        email,
        preferredContact: 'EMAIL' as const,
        school: 'PSYCHOLOGY' as const,
        consent: true,
        source: 'website',
        message: '',
        locale: 'en',
        programmeSlug: 'cbt-techniques-course',
        programmeTitleSnapshot: 'Cognitive behavioural therapy techniques',
      };
      expect((await storeCrmQueuedEnquiry(db, guestId, guest)).created).toBe(
        true,
      );
      expect((await storeCrmQueuedEnquiry(db, guestId, guest)).created).toBe(
        false,
      );
      expect(await saveStudentEnquiry(a, input, 'fr')).toBe('saved');
      expect(await saveStudentEnquiry(a, input, 'fr')).toBe('saved');
      expect(await db.enquiry.count()).toBe(2);
      expect(await db.crmIntakeOutbox.count()).toBe(2);
      expect(await db.studentEnquiryRequest.count()).toBe(1);
      expect(await getStudentEnquiries(b.id)).toEqual([]);
      const before = await getStudentEnquiries(a.id);
      expect(before.map((r) => r.id)).toEqual([studentId]);
      expect(getStudentRequestPresentation(before[0]!)).toBe('queued');
      expect((await state()).incoming).toEqual([]);
      const clock = new Date(Date.now() + 1000);
      // Receiver stores both requests, but neither acknowledgement reaches the sender.
      expect(
        (
          await dispatchCrmIntakeBatch(db, crmIntakeConfig(), {
            now: clock,
            transport: async (...args) => {
              const received = await transport(...args);
              expect(received.status).toBe(200);
              await received.arrayBuffer();
              throw new Error('Synthetic lost acknowledgement');
            },
          })
        ).processed,
      ).toBe(2);
      const uncertain = await getStudentEnquiries(a.id);
      expect(getStudentRequestPresentation(uncertain[0]!)).toBe('queued');
      const firstState = await state();
      expect(firstState.incoming).toHaveLength(2);
      const reviewTasks = firstState.incoming
        .map((r: { task_id: number }) => r.task_id)
        .sort();
      const retryTime = new Date(clock.getTime() + 61_000);
      expect(
        (
          await dispatchCrmIntakeBatch(db, crmIntakeConfig(), {
            now: retryTime,
            transport,
          })
        ).processed,
      ).toBe(2);
      expect(
        (
          await dispatchCrmIntakeBatch(db, crmIntakeConfig(), {
            now: retryTime,
            transport,
          })
        ).processed,
      ).toBe(0);
      const after = await state();
      expect(after.incoming).toHaveLength(2);
      expect(
        after.incoming.map((r: { task_id: number }) => r.task_id).sort(),
      ).toEqual(reviewTasks);
      expect(after.contacts).toEqual([]);
      expect(after.enrollments).toEqual([]);
      const projection = await getStudentEnquiries(a.id);
      expect(getStudentRequestPresentation(projection[0]!)).toBe('received');
      const receipt = await db.crmIntakeOutbox.findUniqueOrThrow({
        where: { enquiryId: studentId },
      });
      const guestReceipt = await db.crmIntakeOutbox.findUniqueOrThrow({
        where: { enquiryId: guestId },
      });
      expect(receipt.status).toBe('DELIVERED');
      expect(guestReceipt.status).toBe('DELIVERED');
      expect(receipt.receiptId).not.toBe(guestReceipt.receiptId);
      const config = { endpoint: trusted + statusPath, token: statusToken };
      expect(
        await fetchStudentCrmStatus(
          config,
          'website:enquiry:' + studentId,
          guestReceipt.receiptId!,
          transport,
        ),
      ).toBeNull();
      expect(
        await fetchStudentCrmStatus(
          config,
          'website:enquiry:' + guestId,
          guestReceipt.receiptId!,
          transport,
        ),
      ).toBeNull();
      expect(
        (
          await refreshStudentCrmStatuses(db, config, {
            now: retryTime,
            transport,
          })
        ).updated,
      ).toBe(1);
      const close = await fetch(
        origin + intakePath + '/' + receipt.receiptId + '/dismiss',
        {
          method: 'POST',
          headers: {
            cookie,
            'content-type': 'application/json',
            'idempotency-key': randomUUID(),
          },
          body: '{}',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        },
      );
      expect(close.status).toBe(200);
      const later = new Date(retryTime.getTime() + 16 * 60_000);
      expect(
        (await refreshStudentCrmStatuses(db, config, { now: later, transport }))
          .updated,
      ).toBe(1);
      expect(
        getStudentRequestPresentation((await getStudentEnquiries(a.id))[0]!),
      ).toBe('closed');
      expect(await getStudentEnquiries(b.id)).toEqual([]);
      expect(
        (await state()).incoming.map((r: { id: number }) => String(r.id)),
      ).toEqual([guestReceipt.receiptId]);
      expect(await db.enrollment.count()).toBe(0);
      // A stale caller carrying a previously authenticated identity must not
      // recreate ownership or read history after the local subject is deleted.
      await db.user.update({
        where: { id: a.id },
        data: { deletedAt: new Date() },
      });
      expect(await getStudentEnquiries(a.id)).toEqual([]);
      expect(await saveStudentEnquiry(a, input, 'fr')).toBe('unavailable');
      expect(
        await saveStudentEnquiry(
          a,
          { ...input, operationId: randomUUID() },
          'fr',
        ),
      ).toBe('unavailable');
      expect(await db.enquiry.count()).toBe(2);
      expect(await db.studentEnquiryRequest.count()).toBe(1);
      expect(await db.crmIntakeOutbox.count()).toBe(2);
      expect(await getStudentEnquiries(b.id)).toEqual([]);
    } finally {
      lines.close();
      if (child.exitCode === null && child.signalCode === null)
        child.kill('SIGTERM');
      const kill = setTimeout(() => child.kill('SIGKILL'), 2000);
      try {
        await exited;
      } finally {
        clearTimeout(kill);
        vi.unstubAllEnvs();
        await db.$disconnect();
      }
    }
  }, 60000);
});
