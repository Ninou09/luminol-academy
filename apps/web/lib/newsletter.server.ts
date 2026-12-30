import 'server-only';

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createResendEmailProvider } from '@luminol/notifications/resend';
import { localizeHref, type Locale } from '@luminol/localization';
import { z } from 'zod';
import { publicLegal } from './public-legal';
import { resolvePublicSiteUrl } from './site-url';

function sign(value: string) {
  const secret =
    process.env.NEWSLETTER_UNSUBSCRIBE_SECRET || process.env.RESEND_API_KEY;
  return secret
    ? createHmac('sha256', secret).update(value).digest('hex')
    : null;
}

function signature(id: string) {
  return sign(`luminol-newsletter:v1:${id}`);
}

const unsubscribeReceiptTtlMs = 15 * 60 * 1000;

function receiptSignature(value: string) {
  return sign(`luminol-newsletter-unsubscribed:v1:${value}`);
}

/** Short-lived confirmation only: no subscription identifier or unsubscribe capability. */
export function createNewsletterUnsubscribeReceipt(now = Date.now()) {
  const value = `${now + unsubscribeReceiptTtlMs}.${randomBytes(16).toString('hex')}`;
  const hash = receiptSignature(value);
  return hash ? `${value}.${hash}` : null;
}

export function verifyNewsletterUnsubscribeReceipt(
  receipt: string,
  now = Date.now(),
) {
  const match = /^(\d{13}\.[0-9a-f]{32})\.([0-9a-f]{64})$/.exec(receipt);
  const value = match?.[1];
  const supplied = match?.[2];
  if (!value || !supplied) return false;
  const expiresAt = Number(value.split('.')[0]);
  if (expiresAt <= now || expiresAt > now + unsubscribeReceiptTtlMs)
    return false;
  const expected = receiptSignature(value);
  return (
    !!expected && timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
  );
}

export function subscriptionFromToken(token: string) {
  const match = /^([a-z0-9]{20,40})\.([0-9a-f]{64})$/.exec(token);
  const id = match?.[1];
  const supplied = match?.[2];
  if (!id || !supplied) return null;
  const expected = signature(id);
  return expected &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
    ? id
    : null;
}

export async function sendNewsletterReceipt(
  id: string,
  email: string,
  locale: Locale,
) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = z
    .string()
    .email()
    .safeParse(process.env.NOTIFICATION_FROM_EMAIL);
  const hash = signature(id);
  if (!apiKey?.startsWith('re_') || !from.success || !hash) return;
  const url = new URL(
    localizeHref(locale, '/newsletter/unsubscribe'),
    resolvePublicSiteUrl(),
  );
  url.searchParams.set('token', `${id}.${hash}`);
  const subject = {
    en: 'Luminol Academy newsletter',
    fr: 'Actualités de Luminol Academy',
    ar: 'نشرة أكاديمية لومينول',
  }[locale];
  const label = {
    en: 'Unsubscribe',
    fr: 'Se désinscrire',
    ar: 'إلغاء الاشتراك',
  }[locale];
  await createResendEmailProvider({
    apiKey,
    from: from.data,
    timeoutMs: 8_000,
  }).send({
    to: email,
    subject,
    text: `${subject}\n\n${label}: ${url.href}\n\n${publicLegal[locale].unsubscribe}`,
    idempotencyKey: `newsletter-receipt-${id}`,
  });
}
