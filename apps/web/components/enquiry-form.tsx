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
import { TurnstileField } from './turnstile-field';
import { localizeHref, type Locale } from '@luminol/localization';
import { Button } from '@luminol/ui';
import {
  enquiryNameSchema,
  enquiryPhoneSchema,
  waitlistPhoneSchema,
} from '@luminol/validation';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import {
  getCurrentEnquiryAttribution,
  getSameOriginReferrerPath,
} from '../lib/enquiry-attribution';
import { getEnquiryQualificationCopy } from '../lib/enquiry-qualification-localization';
import { publicEvents, trackPublicEvent } from '../lib/public-analytics-events';
import { type PublicEnquirySchool } from '../lib/programme-enquiry';
import { getPortalHref, getPortalRequestHref } from '../lib/portal-link';
import accountStyles from './enquiry-account.module.css';
import { publicLegal } from '../lib/public-legal';
import {
  waitlistCopy,
  nativeWaitlistSlug,
  programmeInterestCopy,
  type ProgrammeInterestSource,
  type ProgrammeInterestIntent,
} from '../lib/native-waitlist';
import { privacyPolicy } from '../lib/privacy-policy';
import type { getPublicCopy } from '../lib/public-localization';

type FormCopy = ReturnType<typeof getPublicCopy>['form'];
type ContactPreference = 'EMAIL' | 'PHONE' | 'WHATSAPP';

type SubmissionState =
  | { status: 'idle'; message: '' }
  | { status: 'submitting'; message: string }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string };

type EnquiryFormProps = {
  locale: Locale;
  copy: FormCopy;
  initialSchool?: PublicEnquirySchool | undefined;
  initialMessage?: string | undefined;
  showInitialMessage?: boolean;
  /** The surrounding section already has its own heading. */
  embedded?: boolean;
  initialProgrammeSlug?: string | undefined;
  headingId?: string;
  nativeWaitlist?: boolean;
  programmeInterest?: ProgrammeInterestSource | undefined;
  programmeIntent?: ProgrammeInterestIntent;
  readOnlyPreview?: boolean;
  confirmInPlace?: boolean;
  consultationRequest?: boolean;
};

export function EnquiryForm({
  locale,
  copy,
  initialSchool = 'GENERAL',
  initialMessage = '',
  showInitialMessage = true,
  embedded = false,
  initialProgrammeSlug,
  headingId = 'enquiry-form-title',
  nativeWaitlist = false,
  programmeInterest,
  programmeIntent = 'interest',
  readOnlyPreview = false,
  confirmInPlace = false,
  consultationRequest = false,
}: EnquiryFormProps) {
  const qualification = getEnquiryQualificationCopy(locale);
  const waitlist = waitlistCopy[locale];
  const interest = programmeInterestCopy[locale];
  const compactProgramme = Boolean(programmeInterest);
  const compactWaitlist =
    programmeIntent === 'waitlist' &&
    programmeInterest === 'published-programme';
  const phoneHint =
    nativeWaitlist || compactProgramme
      ? waitlist.phoneHint
      : qualification.phoneHint;
  const [preferredContact, setPreferredContact] =
    useState<ContactPreference>('WHATSAPP');
  const [submission, setSubmission] = useState<SubmissionState>({
    status: 'idle',
    message: '',
  });
  const [contacts, setContacts] = useState({ email: '', phone: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fieldHints: Record<string, string> = {
    name: {
      ar: 'أدخل اسمًا من حرفين على الأقل.',
      fr: 'Saisissez un nom d’au moins deux caractères.',
      en: 'Enter a name of at least two characters.',
    }[locale],
    phone: phoneHint,
    email: {
      ar: 'أدخل عنوان بريد إلكتروني صالحًا.',
      fr: 'Saisissez une adresse e-mail valide.',
      en: 'Enter a valid email address.',
    }[locale],
    consent: copy.consent,
  };
  function errorId(name: string) {
    return headingId === 'enquiry-form-title'
      ? 'error-' + name
      : headingId + '-error-' + name;
  }
  function fieldError(name: string) {
    return errors[name] ? (
      <small id={errorId(name)} role="alert">
        {errors[name]}
      </small>
    ) : null;
  }
  const submissionLock = useRef(false);
  const analyticsStarted = useRef(false);
  const retry = useSubmissionRetry();
  const formReady = usePublicFormReady();

  const [challenge, setChallenge] = useState(0);
  const isSubmitting = submission.status === 'submitting';
  const confirmationShown = confirmInPlace && submission.status === 'success';
  const successStatus = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (confirmationShown) successStatus.current?.focus();
  }, [confirmationShown]);
  const requiresEmail = preferredContact === 'EMAIL';
  const requestHistoryHref = getPortalRequestHref(locale);
  const accountRequestHref =
    !nativeWaitlist && programmeIntent !== 'waitlist'
      ? getPortalRequestHref(locale, initialProgrammeSlug, consultationRequest)
      : requestHistoryHref;
  const canStartAccountRequest = accountRequestHref !== requestHistoryHref;
  const signUpHref =
    getPortalHref(locale) +
    '/sign-up?redirect_url=' +
    encodeURIComponent(accountRequestHref);
  const accountCopy = {
    en: {
      title: 'Send from your account',
      body: 'Sign in or create an account before sending to keep this request in My requests. You can also continue as a guest.',
      general:
        'Sign in or create an account to see requests sent from your account. You can also send this form as a guest.',
      action: 'Sign in',
      create: 'Create account',
      savedTitle: 'Your next step',
      savedBody:
        'Open your account to see requests submitted there. This guest request has been saved separately; please do not submit it again. Contact the academy if you need to verify this earlier request. It will not be linked automatically.',
      history: 'Open My requests',
    },
    fr: {
      title: 'Envoyer depuis votre compte',
      body: 'Connectez-vous ou créez un compte avant l’envoi pour retrouver cette demande dans Mes demandes. Vous pouvez aussi continuer sans compte.',
      general:
        'Connectez-vous ou créez un compte pour retrouver les demandes envoyées depuis votre compte. Vous pouvez aussi envoyer ce formulaire sans compte.',
      action: 'Se connecter',
      create: 'Créer un compte',
      savedTitle: 'La prochaine étape',
      savedBody:
        'Ouvrez votre espace pour voir les demandes envoyées depuis votre compte. Cette demande sans compte a été enregistrée séparément ; ne la renvoyez pas. Contactez l’académie pour vérifier cette demande antérieure. Elle ne sera pas rattachée automatiquement.',
      history: 'Ouvrir Mes demandes',
    },
    ar: {
      title: 'أرسل من حسابك',
      body: 'سجّل الدخول أو أنشئ حسابًا قبل الإرسال لتجد هذا الطلب في طلباتي. ويمكنك أيضًا المتابعة دون حساب.',
      general:
        'سجّل الدخول أو أنشئ حسابًا للاطلاع على الطلبات المرسلة من حسابك. ويمكنك أيضًا إرسال هذا النموذج دون حساب.',
      action: 'تسجيل الدخول',
      create: 'إنشاء حساب',
      savedTitle: 'الخطوة التالية',
      savedBody:
        'افتح حسابك للاطلاع على الطلبات المرسلة منه. تم حفظ هذا الطلب دون حساب بشكل منفصل؛ لا ترسله مرة أخرى. تواصل مع الأكاديمية للتحقق من هذا الطلب السابق. لن يتم ربطه بحسابك تلقائيًا.',
      history: 'افتح طلباتي',
    },
  }[locale];

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnlyPreview || confirmationShown || submissionLock.current) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    if (!enquiryNameSchema.safeParse(formData.get('name')).success) {
      setErrors((previous) => ({
        ...previous,
        name: fieldHints.name!,
      }));
      const nameField = form.elements.namedItem('name');
      if (nameField instanceof HTMLInputElement) nameField.focus();
      return;
    }
    if (
      !requiresEmail &&
      !(
        nativeWaitlist || compactProgramme
          ? waitlistPhoneSchema
          : enquiryPhoneSchema
      ).safeParse(formData.get('phone')).success
    ) {
      setErrors((previous) => ({
        ...previous,
        phone: phoneHint,
      }));
      const phoneField = form.elements.namedItem('phone');
      if (phoneField instanceof HTMLInputElement) phoneField.focus();
      return;
    }
    submissionLock.current = true;
    const referrerPathname = getSameOriginReferrerPath(
      document.referrer,
      window.location.origin,
    );
    const attribution = getCurrentEnquiryAttribution({
      pathname: window.location.pathname,
      search: window.location.search,
      referrerPathname,
    });
    setSubmission({ status: 'submitting', message: copy.sending });
    const turnstileToken = formData.get('cf-turnstile-response');

    try {
      const body = JSON.stringify({
        name: formData.get('name'),
        email: formData.get('email') ?? '',
        phone: formData.get('phone') ?? '',
        city: formData.get('city') ?? undefined,
        preferredContact: formData.get('preferredContact'),
        deliveryPreference: formData.get('deliveryPreference') || undefined,
        timingPreference: formData.get('timingPreference') || undefined,
        school:
          initialProgrammeSlug || nativeWaitlist
            ? initialSchool
            : formData.get('school'),
        ...(nativeWaitlist
          ? {
              waitlistSlug: nativeWaitlistSlug,
              waitlistRole: formData.get('waitlistRole'),
            }
          : {}),
        programmeSlug: initialProgrammeSlug,
        programmeInterest,
        ...attribution,
        message: formData.get('message') ?? '',
        locale,
        consent: formData.get('consent') === 'on',
        website: formData.get('website'),
      });
      const key = retry.keyFor(body);
      const timeout = AbortSignal.timeout(PUBLIC_SUBMISSION_TIMEOUT_MS);
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(key ? { 'Idempotency-Key': key } : {}),
          ...(typeof turnstileToken === 'string' && turnstileToken
            ? { 'x-turnstile-token': turnstileToken }
            : {}),
        },
        body,
        signal: timeout,
      });

      const payload = await readPublicSubmissionReceipt(response, 'submitted');
      if (payload.code === 'programme_intake_unavailable') {
        setSubmission({ status: 'error', message: interest.unavailable });
        return;
      }
      if (payload.code === 'waitlist_unavailable') {
        setSubmission({ status: 'error', message: waitlist.unavailable });
        return;
      }
      if (
        payload.code === 'programme_unavailable' ||
        payload.code === 'programme_retired'
      ) {
        const message =
          payload.code === 'programme_retired'
            ? {
                en: 'This course is no longer published. Choose another programme in the catalogue.',
                fr: 'Cette formation n’est plus publiée. Choisissez une autre formation dans le catalogue.',
                ar: 'لم يعد هذا البرنامج منشورًا. اختر برنامجًا آخر من الدليل.',
              }
            : {
                en: 'We could not verify the course. Please submit again.',
                fr: 'Impossible de vérifier la formation. Veuillez réessayer.',
                ar: 'تعذّر التحقق من البرنامج. أعد إرسال الطلب.',
              };
        setSubmission({ status: 'error', message: message[locale] });
        return;
      }
      if (!payload.confirmed) {
        setSubmission({
          status: 'error',
          message: response.ok
            ? publicSubmissionUnconfirmed[locale]
            : copy.error,
        });
        return;
      }

      const destination = requiresEmail ? contacts.email : contacts.phone;
      retry.complete();
      form.reset();
      setErrors({});
      setContacts({ email: '', phone: '' });
      trackPublicEvent(publicEvents.enquirySubmitted);
      if (initialProgrammeSlug || nativeWaitlist)
        trackPublicEvent(publicEvents.programmeEnquirySubmitted);
      analyticsStarted.current = false;
      setPreferredContact('WHATSAPP');
      setSubmission({
        status: 'success',
        message:
          (nativeWaitlist
            ? waitlist.success
            : compactProgramme
              ? compactWaitlist
                ? interest.waitlistSuccess
                : interest.success
              : copy.success) +
          ' ' +
          {
            en: 'We will reply via',
            fr: 'Nous vous répondrons via',
            ar: 'سنرد عليك عبر',
          }[locale] +
          ' ' +
          {
            EMAIL: qualification.contactEmail,
            PHONE: qualification.contactPhone,
            WHATSAPP: qualification.contactWhatsapp,
          }[preferredContact] +
          ' · ' +
          destination +
          ' ' +
          (compactProgramme && !compactWaitlist
            ? {
                en: 'No place or payment has been arranged.',
                fr: 'Aucune place ni aucun paiement n’a été confirmé.',
                ar: 'لم يتم تأكيد أي مقعد أو دفع.',
              }
            : initialProgrammeSlug || nativeWaitlist
              ? {
                  en: 'Your place is confirmed after the academy confirms your registration in writing.',
                  fr: 'Votre place est confirmée après validation écrite de votre inscription par l’académie.',
                  ar: 'يتأكد مقعدك بعد أن تؤكد الأكاديمية تسجيلك كتابيًا.',
                }
              : {
                  en: 'If you requested a consultation, your appointment is confirmed when the team confirms the agreed time.',
                  fr: 'Si vous avez demandé une consultation, le rendez-vous est confirmé quand l’équipe valide l’horaire convenu.',
                  ar: 'إذا طلبت استشارة، يتأكد الموعد بعد أن يؤكد الفريق الوقت المتفق عليه.',
                })[locale],
      });
    } catch {
      setSubmission({
        status: 'error',
        message: publicSubmissionUnconfirmed[locale],
      });
    } finally {
      setChallenge((value) => value + 1);
      submissionLock.current = false;
    }
  }

  return (
    <form
      method="post"
      action="/api/enquiries"
      className={
        embedded ? 'enquiry-form enquiry-form--embedded' : 'enquiry-form'
      }
      aria-busy={isSubmitting}
      aria-labelledby={headingId}
      data-native-programme={compactProgramme || undefined}
      data-enquiry-confirmed={confirmationShown || undefined}
      onInvalidCapture={(event) => {
        const field = event.target;
        if (field instanceof HTMLInputElement && fieldHints[field.name])
          setErrors((previous) => ({
            ...previous,
            [field.name]: fieldHints[field.name]!,
          }));
      }}
      onInput={(event) => {
        if (
          !analyticsStarted.current &&
          !readOnlyPreview &&
          trackPublicEvent(publicEvents.enquiryStarted)
        )
          analyticsStarted.current = true;
        const field = event.target;
        if (
          field instanceof HTMLInputElement &&
          field.validity.valid &&
          (field.name !== 'name' ||
            enquiryNameSchema.safeParse(field.value).success) &&
          errors[field.name]
        )
          setErrors((previous) => ({ ...previous, [field.name]: '' }));
      }}
      onSubmit={submitEnquiry}
    >
      <div className="enquiry-fields">
        <div className="form-heading">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2 id={headingId}>
            {nativeWaitlist
              ? waitlist.form
              : compactProgramme
                ? interest.form
                : copy.title}
          </h2>
          <p>
            {nativeWaitlist
              ? waitlist.intro
              : compactProgramme
                ? compactWaitlist
                  ? interest.waitlistIntro
                  : interest.intro
                : copy.intro}
          </p>
          {readOnlyPreview && (
            <p role="status">
              {waitlist.demo}
              {compactProgramme && (
                <>
                  {' '}
                  ·{' '}
                  <a
                    href={localizeHref(locale, '/contact#contact-direct-title')}
                  >
                    {interest.contact}
                  </a>
                </>
              )}
            </p>
          )}
        </div>

        {!readOnlyPreview && submission.status !== 'success' ? (
          <aside className={accountStyles.panel} data-enquiry-account-entry>
            <strong>{accountCopy.title}</strong>
            <p>
              {canStartAccountRequest ? accountCopy.body : accountCopy.general}
            </p>
            <div className={accountStyles.actions}>
              <a href={accountRequestHref} className={accountStyles.action}>
                {accountCopy.action}
              </a>
              <a href={signUpHref} className={accountStyles.action}>
                {accountCopy.create}
              </a>
            </div>
          </aside>
        ) : null}
        {initialMessage && showInitialMessage ? (
          <p className="enquiry-context">{initialMessage}</p>
        ) : null}

        <div className="form-grid">
          <label>
            <span>{copy.fullName}</span>
            <input
              autoComplete="name"
              maxLength={100}
              minLength={2}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? errorId('name') : undefined}
              name="name"
              required
              type="text"
            />
            {fieldError('name')}
          </label>
          <label>
            <span>{qualification.preferredContact}</span>
            <select
              value={preferredContact}
              name="preferredContact"
              onChange={(event) =>
                setPreferredContact(
                  event.currentTarget.value as ContactPreference,
                )
              }
              required
            >
              <option value="WHATSAPP">{qualification.contactWhatsapp}</option>
              <option value="PHONE">{qualification.contactPhone}</option>
              {!nativeWaitlist && (
                <option value="EMAIL">{qualification.contactEmail}</option>
              )}
            </select>
          </label>
          {requiresEmail ? (
            <label>
              <span>{copy.email}</span>
              <input
                key="email"
                value={contacts.email}
                onChange={(event) =>
                  setContacts({ ...contacts, email: event.target.value })
                }
                autoComplete="email"
                dir="ltr"
                maxLength={254}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? errorId('email') : undefined}
                name="email"
                required
                type="email"
              />
              {fieldError('email')}
            </label>
          ) : (
            <label>
              <span>{copy.phone}</span>
              <input
                key="phone"
                value={contacts.phone}
                onChange={(event) =>
                  setContacts({ ...contacts, phone: event.target.value })
                }
                autoComplete="tel"
                dir="ltr"
                maxLength={30}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? errorId('phone') : undefined}
                name="phone"
                required
                type="tel"
              />
              {fieldError('phone')}
              <small>{phoneHint}</small>
            </label>
          )}
          {nativeWaitlist ? (
            <>
              <label>
                <span>
                  {copy.email} <small>{copy.optional}</small>
                </span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  dir="ltr"
                />
              </label>
              <label>
                <span>{waitlist.role}</span>
                <select name="waitlistRole" required defaultValue="">
                  <option value="" disabled>
                    {waitlist.choose}
                  </option>
                  <option value="PSYCHOLOGIST">{waitlist.psychologist}</option>
                  <option value="PRACTITIONER">{waitlist.practitioner}</option>
                </select>
              </label>
              <label>
                <span>{waitlist.format}</span>
                <select name="deliveryPreference" required defaultValue="">
                  <option value="" disabled>
                    {qualification.chooseDelivery}
                  </option>
                  <option value="IN_PERSON">{qualification.inPerson}</option>
                  <option value="ONLINE">{qualification.online}</option>
                </select>
              </label>
            </>
          ) : compactProgramme ? (
            <label>
              <span>
                {qualification.deliveryPreference}{' '}
                <small>{copy.optional}</small>
              </span>
              <select defaultValue="" name="deliveryPreference">
                <option value="">{qualification.chooseDelivery}</option>
                <option value="IN_PERSON">{qualification.inPerson}</option>
                <option value="ONLINE">{qualification.online}</option>
                <option value="FLEXIBLE">{qualification.flexible}</option>
                <option value="NOT_SURE">{qualification.notSure}</option>
              </select>
            </label>
          ) : (
            <label>
              <span>{copy.interest}</span>
              <select
                disabled={Boolean(initialProgrammeSlug)}
                defaultValue={initialSchool}
                name="school"
                required
              >
                <option value="GENERAL">{copy.choose}</option>
                <option value="PSYCHOLOGY">{copy.psychology}</option>
                <option value="LANGUAGES">{copy.languages}</option>
                <option value="TRAINING">{copy.training}</option>
              </select>
            </label>
          )}
        </div>

        {!nativeWaitlist && !compactProgramme && (
          <details
            className="enquiry-details"
            onInvalidCapture={(event) => {
              event.currentTarget.open = true;
            }}
          >
            <summary>{qualification.optionalDetails}</summary>
            <p>{qualification.optionalDetailsHint}</p>
            <div className="form-grid">
              <label className="message-field">
                <span>
                  {copy.message} <small>{copy.optional}</small>
                </span>
                <textarea
                  defaultValue={initialMessage}
                  maxLength={2000}
                  name="message"
                  rows={3}
                />
              </label>
              <label>
                <span>
                  {qualification.city} <small>{copy.optional}</small>
                </span>
                <input
                  autoComplete="address-level2"
                  maxLength={120}
                  name="city"
                  type="text"
                />
              </label>
              <label>
                <span>
                  {qualification.deliveryPreference}{' '}
                  <small>{copy.optional}</small>
                </span>
                <select defaultValue="" name="deliveryPreference">
                  <option value="">{qualification.chooseDelivery}</option>
                  <option value="IN_PERSON">{qualification.inPerson}</option>
                  <option value="ONLINE">{qualification.online}</option>
                  <option value="FLEXIBLE">{qualification.flexible}</option>
                  <option value="NOT_SURE">{qualification.notSure}</option>
                </select>
              </label>
              <label>
                <span>
                  {qualification.timingPreference}{' '}
                  <small>{copy.optional}</small>
                </span>
                <select defaultValue="" name="timingPreference">
                  <option value="">{qualification.chooseTiming}</option>
                  <option value="SOON">{qualification.soon}</option>
                  <option value="WITHIN_MONTH">
                    {qualification.withinMonth}
                  </option>
                  <option value="LATER">{qualification.later}</option>
                  <option value="NOT_SURE">{qualification.notSure}</option>
                </select>
              </label>
            </div>
          </details>
        )}
      </div>
      <div className="enquiry-confirmation">
        <label className="honeypot" aria-hidden="true">
          Website
          <input autoComplete="off" name="website" tabIndex={-1} type="text" />
        </label>

        {!readOnlyPreview && <TurnstileField key={challenge} locale={locale} />}

        <p className="form-note">
          {nativeWaitlist || compactProgramme
            ? {
                en: 'Use your own contact details. Do not share clinical or client information. The team will discuss dates and questions when they reply.',
                fr: 'Utilisez vos propres coordonnées. Ne communiquez aucune donnée clinique ou information sur des patients. L’équipe précisera les dates et répondra à vos questions.',
                ar: 'استخدم بيانات التواصل الخاصة بك. لا تشارك معلومات سريرية أو بيانات تخص المراجعين. سيناقش الفريق المواعيد والأسئلة عند التواصل معك.',
              }[locale]
            : {
                en: 'For a child, a parent or legal guardian should submit this form using their own contact details. Leave out diagnoses, documents and the child’s identifying information.',
                fr: 'Pour un enfant, le parent ou représentant légal remplit le formulaire avec ses propres coordonnées. Omettez les diagnostics, documents et informations identifiant l’enfant.',
                ar: 'للطلبات الخاصة بالأطفال، يستخدم الوالد أو الولي القانوني بيانات اتصاله الشخصية. لا تذكر التشخيص أو المستندات أو معلومات تكشف هوية الطفل.',
              }[locale]}
        </p>
        <label className="consent-field">
          <input
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? errorId('consent') : undefined}
            name="consent"
            required
            type="checkbox"
          />
          {fieldError('consent')}
          <span>
            {copy.consent}{' '}
            <a
              href={localizeHref(locale, '/privacy')}
              target="_blank"
              rel="noopener"
            >
              {privacyPolicy[locale].linkLabel}
            </a>
          </span>
        </label>

        <p className="form-note">
          <a href={localizeHref(locale, '/legal/refunds')}>
            {publicLegal[locale].documents.refunds.title}
          </a>
        </p>
        <p className="form-note">
          {
            {
              en: 'After you send this request, the team will contact you to discuss the next step. A place is confirmed separately.',
              fr: 'Après l’envoi, l’équipe vous contactera pour préciser la suite. La réservation sera confirmée séparément.',
              ar: 'بعد الإرسال سيتواصل معك الفريق لتوضيح الخطوة التالية. يتم تأكيد الحجز بشكل منفصل.',
            }[locale]
          }
        </p>
        <div className="form-actions">
          {!formReady && <PublicFormFallback locale={locale} />}
          <Button
            disabled={!formReady || isSubmitting || readOnlyPreview}
            size="lg"
            type="submit"
          >
            {isSubmitting
              ? copy.sending
              : nativeWaitlist
                ? waitlist.action
                : compactProgramme
                  ? compactWaitlist
                    ? interest.waitlistAction
                    : interest.action
                  : copy.submit}
          </Button>
          <p
            ref={successStatus}
            tabIndex={confirmationShown ? -1 : undefined}
            className={`form-status form-status-${submission.status}`}
            role="status"
            aria-atomic="true"
            aria-live="polite"
          >
            {submission.message}
          </p>
          {submission.status === 'success' && !readOnlyPreview ? (
            <aside className={accountStyles.panel} data-enquiry-account-next>
              <strong>{accountCopy.savedTitle}</strong>
              <p>{accountCopy.savedBody}</p>
              <div className={accountStyles.actions}>
                <a href={requestHistoryHref} className={accountStyles.action}>
                  {accountCopy.history}
                </a>
                <a
                  href={
                    getPortalHref(locale) +
                    '/sign-up?redirect_url=' +
                    encodeURIComponent(requestHistoryHref)
                  }
                  className={accountStyles.action}
                >
                  {accountCopy.create}
                </a>
              </div>
            </aside>
          ) : null}
        </div>
      </div>
    </form>
  );
}
