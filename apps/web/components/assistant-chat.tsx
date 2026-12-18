'use client';

import { localizeHref, type Locale } from '@luminol/localization';
import Image from 'next/image';
import { z } from 'zod';
import { publicSearch } from '../lib/public-seo';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import styles from './assistant-chat.module.css';

const pageSchema = z
  .array(
    z.enum([
      '/contact',
      '/consultations',
      '/programmes',
      '/psy-library',
      '/schools',
      '/schools/languages',
      '/schools/training',
      '/about/founder',
      '/events',
    ]),
  )
  .max(3);

type Message = {
  role: 'user' | 'assistant';
  content: string;
  pages?: z.infer<typeof pageSchema> | undefined;
};

const copy: Record<
  Locale,
  {
    close: string;
    title: string;
    subtitle: string;
    consentTitle: string;
    consentBody: string;
    start: string;
    placeholder: string;
    send: string;
    human: string;
    greeting: string;
    suggestions: readonly string[];
    thinking: string;
    error: string;
    rateLimited: string;
  }
> = {
  en: {
    close: 'Close the assistant',
    title: 'Luminol Assistant',
    subtitle: 'Automated helper · answers about the academy',
    consentTitle: 'Before we start',
    consentBody:
      'I am an AI helper, not a therapist or a crisis service. I answer questions about Luminol from the website and connect you with the team. Please don’t share sensitive medical, financial or identity details. The site processes your message and recent exchanges. It may send them to Anthropic to generate a reply. In an emergency, contact local emergency services.',
    start: 'I understand — start',
    placeholder: 'Ask about Luminol…',
    send: 'Send',
    human: 'Talk to a person',
    greeting: 'Hello! How can I help you find your way at Luminol today?',
    suggestions: [
      'Which programmes are available?',
      'Is online study available?',
      'How do I request a consultation?',
      'Where is the academy?',
    ],
    thinking: 'Writing…',
    error: 'Your message could not be sent. Try again or contact reception.',
    rateLimited: 'Too many messages. Wait a few minutes before trying again.',
  },
  fr: {
    close: 'Fermer l’assistant',
    title: 'Assistant Luminol',
    subtitle: 'Assistant automatique · questions sur l’académie',
    consentTitle: 'Avant de commencer',
    consentBody:
      'Je suis un assistant IA, pas un thérapeute ni un service d’urgence. Je réponds aux questions sur Luminol à partir du site et je vous mets en contact avec l’équipe. Ne partagez pas d’informations médicales, financières ou d’identité sensibles. Le site traite votre message et les échanges récents. Il peut les transmettre à Anthropic pour générer une réponse. En cas d’urgence, contactez les services d’urgence locaux.',
    start: 'J’ai compris — commencer',
    placeholder: 'Votre question…',
    send: 'Envoyer',
    human: 'Parler à une personne',
    greeting:
      'Bonjour ! Comment puis-je vous aider à trouver votre chemin chez Luminol ?',
    suggestions: [
      'Quelles formations proposez-vous ?',
      'Peut-on étudier en ligne ?',
      'Comment demander une consultation ?',
      'Où se trouve l’académie ?',
    ],
    thinking: 'Rédaction…',
    error:
      'Votre message n’a pas pu être envoyé. Réessayez ou contactez l’accueil.',
    rateLimited:
      'Trop de messages. Attendez quelques minutes avant de réessayer.',
  },
  ar: {
    close: 'إغلاق المساعد',
    title: 'مساعد لومينول',
    subtitle: 'مساعد آلي · إجابات حول الأكاديمية',
    consentTitle: 'قبل أن نبدأ',
    consentBody:
      'أنا مساعد ذكاء اصطناعي، ولست معالجًا ولا خدمة طوارئ. أجيب عن أسئلة لومينول من محتوى الموقع وأوصلك بالفريق. يُرجى عدم مشاركة معلومات طبية أو مالية أو تعريفية حساسة. يعالج الموقع رسالتك والمحادثات الأخيرة وقد يرسلها إلى Anthropic لإنشاء الرد. في حالة الطوارئ اتصل بخدمات الطوارئ المحلية.',
    start: 'فهمت، لنبدأ',
    placeholder: 'اكتب سؤالك هنا…',
    send: 'إرسال',
    human: 'تحدّث مع شخص',
    greeting: 'مرحبًا! كيف يمكنني مساعدتك في لومينول اليوم؟',
    suggestions: [
      'ما البرامج المتاحة؟',
      'هل يوجد تكوين عن بُعد؟',
      'كيف أحجز استشارة؟',
      'أين تقع الأكاديمية؟',
    ],
    thinking: 'يكتب…',
    error: 'تعذّر إرسال رسالتك. حاول مجددًا أو اتصل بالاستقبال.',
    rateLimited: 'أُرسلت رسائل كثيرة. انتظر بضع دقائق ثم حاول مجددًا.',
  },
};

const CONSENT_KEY = 'luminol-assistant-consent';

/** Floating Luminol Assistant: consent first, streamed answers, human handoff. */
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
  const [consented, setConsented] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<'error' | 'rateLimited' | null>(
    null,
  );
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const consentRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      setConsented(window.sessionStorage.getItem(CONSENT_KEY) === '1');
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

  function accept() {
    setConsented(true);
    try {
      window.sessionStorage.setItem(CONSENT_KEY, '1');
    } catch {
      // Ignore.
    }
  }

  async function ask(question: string) {
    const content = question.trim();
    if (!content || busy) return;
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
          messages: history.slice(-11).map(({ role, content }) => ({
            role,
            content: content.slice(0, 1_200),
          })),
        }),
        signal: AbortSignal.timeout(25_000),
      });
      if (response.status === 429) failure = 'rateLimited';
      if (!response.ok || !response.body)
        throw new Error('Assistant request failed');
      const pages = pageSchema.safeParse(
        response.headers.get('X-Luminol-Pages')?.split(','),
      );
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let reply = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages([...history, { role: 'assistant', content: reply }]);
      }
      reply += decoder.decode();
      if (!reply.trim()) throw new Error('Assistant reply was empty');
      setMessages([
        ...history,
        { role: 'assistant', content: reply, pages: pages.data },
      ]);
    } catch {
      setMessages(messages);
      setInput((draft) => draft || content);
      setSendError(failure);
    } finally {
      setBusy(false);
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
          src="/media/people/ai-assistant-avatar.webp"
          alt=""
          width={40}
          height={40}
        />
        <div>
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
          <Image
            className={styles.consentArt}
            src="/media/people/assistant-speech-bubble.webp"
            alt=""
            width={1254}
            height={1254}
            sizes="12rem"
          />
          <h2>{text.consentTitle}</h2>
          <p>{text.consentBody}</p>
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
            onClick={accept}
          >
            {text.start}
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
            <p className={`${styles.bubble} ${styles.bot}`}>{text.greeting}</p>
            {messages.map((message, index) => (
              <div key={index} data-turn={message.role} className={styles.turn}>
                <p
                  className={`${styles.bubble} ${message.role === 'user' ? styles.me : styles.bot}`}
                  dir="auto"
                >
                  {message.content || text.thinking}
                </p>
                {message.pages?.map((path) => (
                  <a key={path} href={localizeHref(locale, path)}>
                    {publicSearch[path][locale].title}
                    <span aria-hidden="true">
                      {locale === 'ar' ? '←' : '→'}
                    </span>
                  </a>
                ))}
              </div>
            ))}
            {sendError ? (
              <p className={`${styles.bubble} ${styles.bot}`} role="status">
                {text[sendError]}
              </p>
            ) : null}
            {messages.length === 0 ? (
              <div className={styles.suggestions}>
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
                  </button>
                ))}
              </div>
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
            </button>
          </form>
          <div className={styles.handoff}>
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
