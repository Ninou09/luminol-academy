'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import Image from 'next/image';
import { z } from 'zod';
import { publicSearch } from '../lib/public-seo';
import {
  reviewedProgrammeOutlines,
  reviewedProgrammePath,
  shortTermProgramme,
} from '../lib/reviewed-programme-outlines';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { AssistantGuide, AssistantGuideSkillTrigger } from './assistant-guide';
import { assistantGuideCopy } from '../lib/assistant-guide-copy';
import { quizChoiceLabels, quizTopics } from '../lib/assistant-quiz-copy';
import {
  studyPlanDurationLabel,
  studyPlanDurations,
  studyPlanTopic,
} from '../lib/assistant-study-plan-copy';
import type { GuideSeed } from '../lib/assistant-guide';
import guideStyles from './assistant-guide.module.css';
import styles from './assistant-chat.module.css';

const assistantPageTitles = new Map<string, Record<Locale, { title: string }>>([
  ...(
    [
      '/contact',
      '/consultations',
      '/programmes',
      '/psy-library',
      '/schools',
      '/schools/psychology',
      '/schools/languages',
      '/schools/training',
      '/about/founder',
      '/events',
    ] as const
  ).map((path): [string, Record<Locale, { title: string }>] => [
    path,
    publicSearch[path],
  ]),
  [
    '/psy-library/visual-resources',
    {
      en: { title: 'Visual resources' },
      fr: { title: 'Ressources visuelles' },
      ar: { title: 'موارد بصرية' },
    },
  ],
  ...[...reviewedProgrammeOutlines, shortTermProgramme].map(
    (entry): [string, Record<Locale, { title: string }>] => [
      reviewedProgrammePath(entry.slug),
      {
        en: { title: entry.title.en },
        fr: { title: entry.title.fr },
        ar: { title: entry.title.ar },
      },
    ],
  ),
]);
const pageSchema = z
  .array(z.string().refine((path) => assistantPageTitles.has(path)))
  .max(3);

const skillSchema = z.enum([
  'founder-teaching-language',
  'compare-programmes',
  'syllabus-guide',
  'course-orientation',
  'learning-resources',
  'learning-practice',
  'learning-practice-answer',
  'learning-quiz',
  'learning-quiz-feedback',
  'learning-plan',
  'learning-plan-result',
]);

type Message = {
  role: 'user' | 'assistant';
  content: string;
  pages?: z.infer<typeof pageSchema> | undefined;
  mode?: 'local' | 'provider' | undefined;
  skill?: z.infer<typeof skillSchema> | undefined;
};

const copy: Record<
  Locale,
  {
    close: string;
    title: string;
    subtitle: string;
    aiLabel: string;
    suggestedTitle: string;
    you: string;
    consentTitle: string;
    consentBody: string;
    start: string;
    externalStart: string;
    privacyChoices: string;
    stopExternal: string;
    placeholder: string;
    send: string;
    human: string;
    greeting: string;
    suggestions: readonly string[];
    thinking: string;
    error: string;
    rateLimited: string;
    localMode: string;
    skillMode: string;
    tutorMode: string;
    checkAnswer: string;
    practiceTitle: string;
    practiceSuggestions: readonly string[];
    chooseAnswer: string;
    newConversation: string;
  }
> = {
  en: {
    close: 'Close the assistant',
    title: 'Luminol Assistant',
    subtitle: 'Academy information · learning guidance',
    aiLabel: 'AI learning companion',
    suggestedTitle: 'Start with a question',
    you: 'You',
    consentTitle: 'Before we start',
    consentBody:
      'I am an AI helper, not a therapist or a crisis service. I answer questions about Luminol from the website, offer general educational guidance and connect you with the team. Please don’t share personal email addresses or phone numbers, sensitive medical, financial or identity details, or credentials. The local guide processes your message on this site without sending it to the external AI provider. Only if you choose external AI, and it is available, may relevant messages and recent exchanges go to Anthropic to generate a reply. Changing your choice clears this chat but cannot undo messages already sent. In an emergency, contact local emergency services.',
    start: 'I understand — start',
    externalStart: 'Allow external AI',
    privacyChoices: 'Privacy choices',
    stopExternal: 'Stop external AI',
    placeholder: 'Ask about Luminol or learning…',
    send: 'Send',
    human: 'Talk to a person',
    greeting: 'Hello! Ask me about Luminol or a general learning question.',
    suggestions: [
      'Which programmes are available?',
      'Is online study available?',
      'How do I request a consultation?',
      'Where is the academy?',
      'Practice English present tenses',
    ],
    thinking: 'Writing…',
    error: 'Your message could not be sent. Try again or contact reception.',
    rateLimited: 'Too many messages. Wait a few minutes before trying again.',
    localMode: 'Website guide · fallback answer',
    skillMode: 'Published academy information',
    tutorMode: 'Guided learning · local practice',
    checkAnswer: 'Check answer',
    practiceTitle: 'More learning exercises',
    practiceSuggestions: [
      'Practice French past tenses',
      'Create a 7-day study plan',
    ],
    chooseAnswer: 'Choose an answer',
    newConversation: 'New conversation',
  },
  fr: {
    close: 'Fermer l’assistant',
    title: 'Assistant Luminol',
    subtitle: 'Informations sur l’académie · aide à l’apprentissage',
    aiLabel: 'Assistant IA éducatif',
    suggestedTitle: 'Commencez par une question',
    you: 'Vous',
    consentTitle: 'Avant de commencer',
    consentBody:
      'Je suis un assistant IA, pas un thérapeute ni un service d’urgence. Je réponds aux questions sur Luminol à partir du site, je propose une aide générale à l’apprentissage et je vous mets en contact avec l’équipe. Ne partagez pas vos coordonnées personnelles (e-mail, téléphone), d’informations médicales, financières ou d’identité sensibles, ni de mots de passe. Le guide local traite votre message sur ce site sans le transmettre au fournisseur d’IA externe. Uniquement si vous choisissez l’IA externe et qu’elle est disponible, les messages utiles et les échanges récents peuvent être transmis à Anthropic pour générer une réponse. Modifier votre choix efface ce fil local mais ne peut pas annuler les messages déjà transmis. En cas d’urgence, contactez les services d’urgence locaux.',
    start: 'J’ai compris — commencer',
    externalStart: 'Autoriser l’IA externe',
    privacyChoices: 'Choix de confidentialité',
    stopExternal: 'Arrêter l’IA externe',
    placeholder: 'Votre question…',
    send: 'Envoyer',
    human: 'Parler à une personne',
    greeting:
      'Bonjour ! Posez-moi une question sur Luminol ou sur l’apprentissage.',
    suggestions: [
      'Quelles formations proposez-vous ?',
      'Peut-on étudier en ligne ?',
      'Comment demander une consultation ?',
      'Où se trouve l’académie ?',
      'Pratiquer les temps du présent en anglais',
    ],
    thinking: 'Rédaction…',
    error:
      'Votre message n’a pas pu être envoyé. Réessayez ou contactez l’accueil.',
    rateLimited:
      'Trop de messages. Attendez quelques minutes avant de réessayer.',
    localMode: 'Guide du site · réponse de secours',
    skillMode: 'Informations publiées par l’académie',
    tutorMode: 'Apprentissage guidé · exercice local',
    checkAnswer: 'Vérifier la réponse',
    practiceTitle: 'Plus d’exercices',
    practiceSuggestions: [
      'Pratiquer le passé composé et l’imparfait',
      'Créer un plan de révision sur 7 jours',
    ],
    chooseAnswer: 'Choisissez une réponse',
    newConversation: 'Nouvelle conversation',
  },
  ar: {
    close: 'إغلاق المساعد',
    title: 'مساعد لومينول',
    subtitle: 'معلومات عن الأكاديمية · إرشاد تعليمي',
    aiLabel: 'مساعد تعليمي بالذكاء الاصطناعي',
    suggestedTitle: 'ابدأ بسؤال',
    you: 'أنت',
    consentTitle: 'قبل أن نبدأ',
    consentBody:
      'أنا مساعد ذكاء اصطناعي، ولست معالجًا ولا خدمة طوارئ. أجيب عن أسئلة لومينول من محتوى الموقع وأقدّم إرشادات تعليمية عامة وأوصلك بالفريق. يُرجى عدم مشاركة بريدك الإلكتروني أو رقم هاتفك الشخصي أو معلومات طبية أو مالية أو تعريفية حساسة أو كلمات المرور. يعالج الدليل المحلي رسالتك على هذا الموقع دون إرسالها إلى مزود الذكاء الاصطناعي الخارجي. فقط إذا اخترت الذكاء الاصطناعي الخارجي وكان متاحًا، قد تُرسل الرسائل ذات الصلة والمحادثات الأخيرة إلى Anthropic لإنشاء رد. يؤدي تغيير اختيارك إلى مسح المحادثة هنا، ولكنه لا يلغي الرسائل التي أُرسلت سابقًا. في حالة الطوارئ اتصل بخدمات الطوارئ المحلية.',
    start: 'فهمت، لنبدأ',
    externalStart: 'السماح بالذكاء الاصطناعي الخارجي',
    privacyChoices: 'خيارات الخصوصية',
    stopExternal: 'إيقاف الذكاء الاصطناعي الخارجي',
    placeholder: 'اكتب سؤالك هنا…',
    send: 'إرسال',
    human: 'تحدّث مع شخص',
    greeting: 'مرحبًا! اسألني عن لومينول أو اطرح سؤالًا تعليميًا عامًا.',
    suggestions: [
      'ما البرامج المتاحة؟',
      'هل يوجد تكوين عن بُعد؟',
      'كيف أحجز استشارة؟',
      'أين تقع الأكاديمية؟',
      'تدرب على أزمنة المضارع في الإنجليزية',
    ],
    thinking: 'يكتب…',
    error: 'تعذّر إرسال رسالتك. حاول مجددًا أو اتصل بالاستقبال.',
    rateLimited: 'أُرسلت رسائل كثيرة. انتظر بضع دقائق ثم حاول مجددًا.',
    localMode: 'دليل الموقع · إجابة بديلة',
    skillMode: 'معلومات منشورة من الأكاديمية',
    tutorMode: 'تعلم موجّه · تمرين محلي',
    checkAnswer: 'تحقق من الإجابة',
    practiceTitle: 'المزيد من التمارين',
    practiceSuggestions: [
      'تدرب على الماضي في الفرنسية',
      'أنشئ خطة مراجعة لمدة 7 أيام',
    ],
    chooseAnswer: 'اختر إجابة',
    newConversation: 'محادثة جديدة',
  },
};

const CONSENT_KEY = 'luminol-assistant-choice-v2';
type AssistantChoice = 'local' | 'external';

/** Floating Luminol Assistant: consent first, bounded history, human handoff. */
export function AssistantChat({
  locale,
  whatsappHref,
  open,
  onClose,
}: {
  locale: Locale;
  whatsappHref: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const text = copy[locale];
  const [choice, setChoice] = useState<AssistantChoice | null>(null);
  const consented = choice !== null;
  const [messages, setMessages] = useState<Message[]>([]);
  const [guide, setGuide] = useState<{
    seed: GuideSeed | undefined;
    generation: number;
  } | null>(null);
  const guideOrigin = useRef<HTMLButtonElement | null>(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef<AbortController | null>(null);
  const [sendError, setSendError] = useState<'error' | 'rateLimited' | null>(
    null,
  );
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const consentRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      window.sessionStorage.removeItem('luminol-assistant-consent');
      const stored = window.sessionStorage.getItem(CONSENT_KEY);
      setChoice(stored === 'local' || stored === 'external' ? stored : null);
    } catch {
      // Storage unavailable: ask again.
    }
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, sendError]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    if (consented) inputRef.current?.focus();
    else consentRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, consented, onClose]);

  function accept(selected: AssistantChoice) {
    setChoice(selected);
    try {
      window.sessionStorage.setItem(CONSENT_KEY, selected);
    } catch {
      // Ignore.
    }
  }

  function openGuide(origin: HTMLButtonElement, seed?: GuideSeed) {
    guideOrigin.current = origin;
    setGuide((current) => ({
      seed,
      generation: (current?.generation ?? 0) + 1,
    }));
  }

  function closeGuide() {
    setGuide(null);
    guideOrigin.current?.focus();
    guideOrigin.current = null;
  }

  function changePrivacyChoice() {
    const active = inFlight.current;
    inFlight.current = null;
    active?.abort();
    setBusy(false);
    setMessages([]);
    setInput('');
    setSendError(null);
    setGuide(null);
    guideOrigin.current = null;
    setChoice(null);
    try {
      window.sessionStorage.removeItem(CONSENT_KEY);
    } catch {
      // Ignore.
    }
  }

  async function ask(question: string) {
    const content = question.trim();
    if (!content || !choice || inFlight.current) return;
    const controller = new AbortController();
    inFlight.current = controller;
    const history: Message[] = [...messages, { role: 'user', content }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    setSendError(null);
    let failure: 'error' | 'rateLimited' = 'error';
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // An odd number of messages keeps both ends of a bounded history
        // on a visitor turn. Only truncate context sent to the server.
        body: JSON.stringify({
          locale,
          allowExternalProvider: choice === 'external',
          messages: history.slice(-11).map(({ role, content }) => ({
            role,
            content: content.slice(0, 1_200),
          })),
        }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(25_000),
        ]),
      });
      if (response.status === 429) failure = 'rateLimited';
      if (!response.ok || !response.body)
        throw new Error('Assistant request failed');
      const pages = pageSchema.safeParse(
        response.headers.get('X-Luminol-Pages')?.split(','),
      );
      const mode = response.headers.get('X-Luminol-Assistant-Mode');
      const skill = skillSchema.safeParse(
        response.headers.get('X-Luminol-Assistant-Skill'),
      );
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let reply = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
      }
      reply += decoder.decode();
      if (!reply.trim()) throw new Error('Assistant reply was empty');
      // A privacy change may have cleared/aborted this conversation.
      if (inFlight.current !== controller) return;
      setMessages([
        ...history,
        {
          role: 'assistant',
          content: reply,
          pages: pages.data,
          mode: mode === 'local' || mode === 'provider' ? mode : undefined,
          skill: mode === 'local' ? skill.data : undefined,
        },
      ]);
    } catch {
      if (inFlight.current === controller) {
        setMessages(messages);
        setInput((draft) => draft || content);
        setSendError(failure);
      }
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setBusy(false);
      }
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  return open ? (
    <section
      id="luminol-assistant"
      className={styles.panel}
      role="dialog"
      aria-label={text.title}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    >
      <header className={styles.head}>
        <Image
          src="/media/people/luminol-lumen-badge.webp"
          alt=""
          width={50}
          height={50}
          className={styles.avatar}
        />
        <div className={styles.identity}>
          <span className={styles.descriptor}>{text.aiLabel}</span>
          <strong>{text.title}</strong>
          <small>{text.subtitle}</small>
        </div>
        <button
          type="button"
          className={styles.x}
          onClick={onClose}
          aria-label={text.close}
        >
          ×
        </button>
      </header>

      {!consented ? (
        <div className={styles.consent} data-lenis-prevent>
          <div className={styles.consentIntro}>
            <span className={styles.consentOrnament} aria-hidden="true">
              <svg viewBox="0 0 80 38" fill="none" stroke="currentColor">
                <path d="M1 19h23m32 0h23M40 1l14 18-14 18-14-18L40 1Z" />
                <path d="M40 9l8 10-8 10-8-10 8-10Z" />
                <circle cx="40" cy="19" r="2" fill="currentColor" />
              </svg>
            </span>
            <h2>{text.consentTitle}</h2>
          </div>
          <div className={styles.consentCard}>
            <p>{text.consentBody}</p>
          </div>
          <a
            className={styles.privacy}
            href={localizeHref(locale, '/privacy#assistant')}
          >
            {publicSearch['/privacy'][locale].title}
          </a>
          <button
            ref={consentRef}
            type="button"
            className={styles.primary}
            onClick={() => accept('local')}
          >
            {text.start}
          </button>
          <button
            type="button"
            className={styles.restart}
            onClick={() => accept('external')}
          >
            {text.externalStart}
          </button>
        </div>
      ) : (
        <>
          <div
            className={styles.list}
            ref={listRef}
            aria-live="polite"
            data-lenis-prevent
          >
            <div className={styles.turn}>
              <span className={styles.byline}>{text.title}</span>
              <p className={`${styles.bubble} ${styles.bot}`}>
                {text.greeting}
              </p>
            </div>
            {messages.map((message, index) => (
              <div key={index} data-turn={message.role} className={styles.turn}>
                <span className={styles.byline}>
                  {message.role === 'user' ? text.you : text.title}
                </span>
                <p
                  className={`${styles.bubble} ${message.role === 'user' ? styles.me : styles.bot}`}
                  dir="auto"
                >
                  {message.content || (
                    <span className={styles.thinking}>
                      <span className={styles.dots} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      {text.thinking}
                    </span>
                  )}
                </p>
                {message.mode === 'local' ? (
                  <small className={styles.mode}>
                    {message.skill === 'learning-practice' ||
                    message.skill === 'learning-practice-answer' ||
                    message.skill === 'learning-quiz' ||
                    message.skill === 'learning-quiz-feedback' ||
                    message.skill === 'learning-plan' ||
                    message.skill === 'learning-plan-result'
                      ? text.tutorMode
                      : message.skill
                        ? text.skillMode
                        : text.localMode}
                  </small>
                ) : null}
                {message.skill === 'learning-practice' &&
                index === messages.length - 1 &&
                !busy ? (
                  <button
                    type="button"
                    className={styles.restart}
                    onClick={() => {
                      inputRef.current?.focus();
                      void ask(text.checkAnswer);
                    }}
                  >
                    {text.checkAnswer}
                  </button>
                ) : null}
                {message.skill === 'learning-plan' &&
                index === messages.length - 1 &&
                !busy ? (
                  <div
                    className={styles.quizChoices}
                    role="group"
                    aria-label={studyPlanDurationLabel[locale]}
                  >
                    {([10, 20, 40] as const).map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        className={styles.restart}
                        onClick={() => {
                          inputRef.current?.focus();
                          void ask(studyPlanDurations[minutes][locale]);
                        }}
                      >
                        {studyPlanDurations[minutes][locale]}
                      </button>
                    ))}
                  </div>
                ) : null}
                {message.skill === 'learning-quiz' &&
                index === messages.length - 1 &&
                !busy ? (
                  <div
                    className={styles.quizChoices}
                    role="group"
                    aria-label={text.chooseAnswer}
                  >
                    {(['A', 'B'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        className={styles.restart}
                        onClick={() => {
                          inputRef.current?.focus();
                          void ask(quizChoiceLabels[locale][option]);
                        }}
                      >
                        {quizChoiceLabels[locale][option]}
                      </button>
                    ))}
                  </div>
                ) : null}
                {message.pages?.map((path) => (
                  <a key={path} href={localizeHref(locale, path)}>
                    {assistantPageTitles.get(path)?.[locale].title}
                    <span aria-hidden="true">
                      {locale === 'ar' ? '←' : '→'}
                    </span>
                  </a>
                ))}
                {message.role === 'assistant' ? (
                  <AssistantGuideSkillTrigger
                    locale={locale}
                    mode={message.mode}
                    skill={message.skill}
                    pages={message.pages}
                    onOpen={openGuide}
                  />
                ) : null}
              </div>
            ))}
            {sendError ? (
              <p className={styles.error} role="status">
                {text[sendError]}
              </p>
            ) : null}
            <button
              type="button"
              className={guideStyles.trigger}
              data-assistant-guide-launcher
              aria-expanded={guide !== null}
              onClick={(event) => {
                if (guide) closeGuide();
                else openGuide(event.currentTarget);
              }}
            >
              {assistantGuideCopy[locale].open}
              <span aria-hidden="true">{guide ? '−' : '+'}</span>
            </button>
            {guide ? (
              <AssistantGuide
                key={guide.generation}
                locale={locale}
                seed={guide.seed}
                onClose={closeGuide}
              />
            ) : null}
            {messages.length === 0 && !guide ? (
              <div className={styles.suggestions}>
                <p className={styles.suggestionsTitle}>{text.suggestedTitle}</p>
                {text.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      inputRef.current?.focus();
                      void ask(suggestion);
                    }}
                  >
                    {suggestion}
                    <span aria-hidden="true">
                      {locale === 'ar' ? '←' : '→'}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            {!guide &&
            !busy &&
            (messages.length === 0 ||
              messages.at(-1)?.skill === 'learning-quiz-feedback' ||
              messages.at(-1)?.skill === 'learning-practice-answer' ||
              messages.at(-1)?.skill === 'learning-plan-result') ? (
              <details className={styles.practiceMenu}>
                <summary>{text.practiceTitle}</summary>
                <div className={styles.suggestions}>
                  {[
                    ...text.practiceSuggestions,
                    studyPlanTopic[locale],
                    ...Object.values(quizTopics).map((title) => title[locale]),
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        inputRef.current?.focus();
                        void ask(suggestion);
                      }}
                    >
                      {suggestion}
                      <span aria-hidden="true">
                        {locale === 'ar' ? '←' : '→'}
                      </span>
                    </button>
                  ))}
                </div>
              </details>
            ) : null}
          </div>
          <form className={styles.form} onSubmit={submit}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  void ask(input);
                }
              }}
              placeholder={text.placeholder}
              maxLength={1_200}
              rows={1}
              aria-label={text.placeholder}
              dir="auto"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className={styles.primary}
            >
              {text.send}
              <svg
                className={styles.arrow}
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 11.5 21 3l-8.5 18-2.6-7.4L3 11.5Z M10 13.5 21 3" />
              </svg>
            </button>
          </form>
          <div className={styles.handoff}>
            <button
              type="button"
              className={styles.restart}
              onClick={changePrivacyChoice}
            >
              {choice === 'external' ? text.stopExternal : text.privacyChoices}
            </button>
            {messages.length > 0 && !busy ? (
              <button
                type="button"
                className={styles.restart}
                onClick={() => {
                  setMessages([]);
                  setInput('');
                  setSendError(null);
                  setGuide(null);
                  guideOrigin.current = null;
                  inputRef.current?.focus();
                }}
              >
                {text.newConversation}
              </button>
            ) : null}

            <a href={localizeHref(locale, '/contact#contact-form')}>
              {text.human}
            </a>
            {whatsappHref ? (
              <a
                className={styles.human}
                href={whatsappHref}
                target="_blank"
                rel="noopener"
              >
                WhatsApp
              </a>
            ) : null}
          </div>
        </>
      )}
    </section>
  ) : null;
}
