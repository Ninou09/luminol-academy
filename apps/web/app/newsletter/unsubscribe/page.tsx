import { db } from '@luminol/database';
import { localizeHref } from '@luminol/localization';
import { redirect } from 'next/navigation';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import { officialContacts } from '../../../lib/contact-channels';
import {
  createNewsletterUnsubscribeReceipt,
  subscriptionFromToken,
  verifyNewsletterUnsubscribeReceipt,
} from '../../../lib/newsletter.server';
import { dataMailto, publicLegal } from '../../../lib/public-legal';
import { getRequestLocale } from '../../../lib/request-locale';
import styles from './page.module.css';

const copy = {
  en: {
    title: 'Unsubscribe from academy news',
    action: 'Confirm unsubscribe',
    done: 'Your subscription has been cancelled.',
    instructions:
      'To stop receiving academy news, send a request from the email address you subscribed with.',
    confirmation: 'Confirm below to stop receiving the academy newsletter.',
  },
  fr: {
    title: 'Se désinscrire des actualités',
    action: 'Confirmer la désinscription',
    done: 'Votre abonnement a été annulé.',
    instructions:
      'Pour ne plus recevoir nos actualités, envoyez une demande depuis votre adresse e-mail d’inscription.',
    confirmation:
      'Confirmez ci-dessous pour ne plus recevoir la newsletter de l’académie.',
  },
  ar: {
    title: 'إلغاء الاشتراك في أخبار الأكاديمية',
    action: 'تأكيد إلغاء الاشتراك',
    done: 'تم إلغاء اشتراكك.',
    instructions:
      'لإيقاف رسائل أخبار الأكاديمية، أرسل طلبًا من عنوان البريد الإلكتروني الذي اشتركت به.',
    confirmation: 'أكّد أدناه لإيقاف تلقي النشرة البريدية للأكاديمية.',
  },
} as const;

export async function generateMetadata() {
  const locale = await getRequestLocale();
  return {
    title: copy[locale].title,
    robots: { index: false, follow: false },
    referrer: 'no-referrer' as const,
  };
}

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; receipt?: string }>;
}) {
  const [locale, params] = await Promise.all([
    getRequestLocale(),
    searchParams,
  ]);
  const text = copy[locale];
  const token =
    typeof params.token === 'string' && subscriptionFromToken(params.token)
      ? params.token
      : null;
  const confirmed =
    typeof params.receipt === 'string' &&
    verifyNewsletterUnsubscribeReceipt(params.receipt);
  async function unsubscribe() {
    'use server';
    const id = token && subscriptionFromToken(token);
    if (!id) return;
    const subscription = await db.enquiry.findFirst({
      where: { id, source: 'newsletter' },
      select: { email: true },
    });
    if (!subscription) {
      redirect(localizeHref(locale, '/newsletter/unsubscribe'));
    }
    await db.enquiry.updateMany({
      where: {
        source: 'newsletter',
        email: subscription.email,
        consent: true,
      },
      data: { consent: false },
    });
    const receipt = createNewsletterUnsubscribeReceipt();
    redirect(
      localizeHref(
        locale,
        receipt
          ? `/newsletter/unsubscribe?receipt=${encodeURIComponent(receipt)}`
          : '/newsletter/unsubscribe',
      ),
    );
  }

  return (
    <>
      <SiteHeader />
      <main
        data-edition="newsletter-unsubscribe"
        id="main-content"
        tabIndex={-1}
        className={styles.main}
      >
        <section className={styles.card} aria-labelledby="unsubscribe-title">
          <span className={styles.badge} aria-hidden="true">
            <svg
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </svg>
          </span>
          <h1 id="unsubscribe-title">{text.title}</h1>
          {confirmed ? (
            <p>{text.done}</p>
          ) : token ? (
            <form action={unsubscribe} className={styles.form}>
              <p>{text.confirmation}</p>
              <button type="submit" className={styles.action}>
                {text.action}
              </button>
            </form>
          ) : (
            <>
              <p>{text.instructions}</p>
              <a
                className={styles.action}
                href={dataMailto(
                  officialContacts.email,
                  publicLegal[locale].unsubscribeSubject,
                )}
              >
                {publicLegal[locale].unsubscribe}
              </a>
            </>
          )}
        </section>
      </main>
      <SiteFooter hideNewsletter />
    </>
  );
}
