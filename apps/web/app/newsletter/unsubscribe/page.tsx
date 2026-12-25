import { GoldWeave } from '../../../components/gold-weave';
import { db } from '@luminol/database';
import { localizeHref } from '@luminol/localization';
import { redirect } from 'next/navigation';
import { SiteFooter, SiteHeader } from '../../../components/site-shell';
import { officialContacts } from '../../../lib/contact-channels';
import { subscriptionFromToken } from '../../../lib/newsletter.server';
import { dataMailto, publicLegal } from '../../../lib/public-legal';
import { getRequestLocale } from '../../../lib/request-locale';
import styles from '../../search/search.module.css';

const copy = {
  en: {
    title: 'Unsubscribe from academy news',
    action: 'Confirm unsubscribe',
    done: 'Your subscription has been cancelled.',
  },
  fr: {
    title: 'Se désinscrire des actualités',
    action: 'Confirmer la désinscription',
    done: 'Votre abonnement a été annulé.',
  },
  ar: {
    title: 'إلغاء الاشتراك في أخبار الأكاديمية',
    action: 'تأكيد إلغاء الاشتراك',
    done: 'تم إلغاء اشتراكك.',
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
  searchParams: Promise<{ token?: string; done?: string }>;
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
  async function unsubscribe() {
    'use server';
    const id = token && subscriptionFromToken(token);
    if (!id) return;
    const subscription = await db.enquiry.findFirst({
      where: { id, source: 'newsletter' },
      select: { email: true },
    });
    if (subscription) {
      await db.enquiry.updateMany({
        where: {
          source: 'newsletter',
          email: subscription.email,
          consent: true,
        },
        data: { consent: false },
      });
    }
    redirect(localizeHref(locale, '/newsletter/unsubscribe?done=1'));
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
        <h1>{text.title}</h1>
        <GoldWeave form="arc" />
        {params.done === '1' ? (
          <p>{text.done}</p>
        ) : token ? (
          <form action={unsubscribe} className={styles.form}>
            <button type="submit">{text.action}</button>
          </form>
        ) : (
          <a
            href={dataMailto(
              officialContacts.email,
              publicLegal[locale].unsubscribeSubject,
            )}
          >
            {publicLegal[locale].unsubscribe}
          </a>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
