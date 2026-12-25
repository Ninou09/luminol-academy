import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '../../../components/site-shell';
import { isLearnerDemoEnabled } from '../../../lib/learner-demo';
import { getRequestLocale } from '../../../lib/request-locale';
import { LearnerDemo } from './learner-demo';
import styles from './demo.module.css';

export const metadata: Metadata = {
  title: 'Learner workspace preview | Luminol Academy',
  robots: { index: false, follow: false },
};

export default async function DemoPage() {
  // Preview-only, and never an alternative authentication route in production.
  if (!isLearnerDemoEnabled()) notFound();
  const locale = await getRequestLocale();
  return (
    <>
      <SiteHeader />
      <main id="main-content" className={styles.page} tabIndex={-1}>
        <LearnerDemo locale={locale} />
      </main>
      <SiteFooter />
    </>
  );
}
