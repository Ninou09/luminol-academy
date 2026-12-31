'use client';

import {
  PublicFormFallback,
  usePublicFormReady,
} from './public-form-readiness';
import { useSubmissionRetry } from '../lib/use-submission-retry';
import {
  PUBLIC_SUBMISSION_TIMEOUT_MS,
  publicSubmissionUnconfirmed,
  readPublicSubmissionReceipt,
} from '../lib/public-submission-feedback';
import type { Locale } from '@luminol/localization';
import { useRef, useState, type FormEvent } from 'react';

import styles from './newsletter-signup.module.css';
import { TurnstileField } from './turnstile-field';

const copy: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    body: string;
    email: string;
    consent: string;
    privacy: string;
    submit: string;
    sending: string;
    success: string;
    error: string;
  }
> = {
  en: {
    eyebrow: 'Newsletter',
    title: 'New sessions, straight to your inbox.',
    body: 'Free awareness sessions, programme openings and academy news. Unsubscribe any time.',
    email: 'Email address',
    consent: 'I agree to receive Luminol news by email.',
    privacy: 'Privacy policy',
    submit: 'Subscribe',
    sending: 'Subscribing…',
    success: 'Thank you — you are on the list.',
    error: 'Something went wrong. Please try again.',
  },
  fr: {
    eyebrow: 'Newsletter',
    title: 'Les nouvelles séances, directement dans votre boîte.',
    body: 'Séances de sensibilisation gratuites, ouvertures de programmes et actualités de l’académie. Désinscription à tout moment.',
    email: 'Adresse e-mail',
    consent: 'J’accepte de recevoir les actualités de Luminol par e-mail.',
    privacy: 'Politique de confidentialité',
    submit: 'S’abonner',
    sending: 'Inscription…',
    success: 'Merci — vous êtes inscrit(e).',
    error: 'Une erreur est survenue. Veuillez réessayer.',
  },
  ar: {
    eyebrow: 'النشرة البريدية',
    title: 'اللقاءات الجديدة تصلك مباشرة.',
    body: 'لقاءات توعوية مجانية، وافتتاح البرامج، وأخبار الأكاديمية. يمكنك إلغاء الاشتراك في أي وقت.',
    email: 'البريد الإلكتروني',
    consent: 'أوافق على تلقي أخبار لومينول عبر البريد الإلكتروني.',
    privacy: 'سياسة الخصوصية',
    submit: 'اشترك',
    sending: 'جارٍ الاشتراك…',
    success: 'شكرًا، تم تسجيلك في القائمة.',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
  },
};

/** A compact, consent-first newsletter sign-up. */
export function NewsletterSignup({
  locale,
  privacyHref,
}: {
  locale: Locale;
  privacyHref: string;
}) {
  const text = copy[locale];
  const [state, setState] = useState<
    'idle' | 'sending' | 'success' | 'error' | 'unconfirmed'
  >('idle');

  const submissionLock = useRef(false);
  const retry = useSubmissionRetry();
  const formReady = usePublicFormReady();
  const [challenge, setChallenge] = useState(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    submissionLock.current = true;
    const form = event.currentTarget;
    const data = new FormData(form);
    setState('sending');
    try {
      const token = data.get('cf-turnstile-response');
      const body = JSON.stringify({
        email: data.get('email'),
        locale,
        consent: data.get('consent') === 'on',
        website: data.get('website') ?? '',
      });
      const key = retry.keyFor(body);
      const timeout = AbortSignal.timeout(PUBLIC_SUBMISSION_TIMEOUT_MS);
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(key ? { 'Idempotency-Key': key } : {}),
          ...(typeof token === 'string' && token
            ? { 'x-turnstile-token': token }
            : {}),
        },
        body,
        signal: timeout,
      });
      const receipt = await readPublicSubmissionReceipt(response, 'subscribed');
      if (!receipt.confirmed) {
        setState(response.ok ? 'unconfirmed' : 'error');
        return;
      }
      retry.complete();
      form.reset();
      setState('success');
    } catch {
      setState('unconfirmed');
    } finally {
      submissionLock.current = false;
      setChallenge((value) => value + 1);
    }
  }

  return (
    <section className={styles.band} aria-labelledby="newsletter-title">
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{text.eyebrow}</p>
        <h2 id="newsletter-title" data-no-split>
          {text.title}
        </h2>
        <p>{text.body}</p>
      </div>
      <form
        method="post"
        action="/api/newsletter"
        className={styles.form}
        onSubmit={submit}
        aria-busy={state === 'sending'}
      >
        <label>
          <span>{text.email}</span>
          <input
            name="email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            inputMode="email"
            dir="ltr"
          />
        </label>
        <label className={styles.honeypot} aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <label className={styles.consent}>
          <input name="consent" type="checkbox" required />
          <span>
            {text.consent}{' '}
            <a href={privacyHref} target="_blank" rel="noopener">
              {text.privacy}
            </a>
          </span>
        </label>
        <TurnstileField key={challenge} locale={locale} />
        {!formReady && <PublicFormFallback locale={locale} />}
        <button type="submit" disabled={!formReady || state === 'sending'}>
          {state === 'sending' ? text.sending : text.submit}
        </button>
        <p
          className={styles.status}
          role="status"
          aria-live="polite"
          data-state={state === 'unconfirmed' ? 'error' : state}
        >
          {state === 'success'
            ? text.success
            : state === 'error'
              ? text.error
              : state === 'unconfirmed'
                ? publicSubmissionUnconfirmed[locale]
                : ''}
        </p>
      </form>
    </section>
  );
}
