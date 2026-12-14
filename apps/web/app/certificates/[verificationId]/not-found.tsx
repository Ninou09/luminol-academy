import { localizeHref } from '@luminol/localization';
import { SiteHeader, SiteFooter } from '../../../components/site-shell';
import { getRequestLocale } from '../../../lib/request-locale';
import styles from './verification.module.css';
export default async function Unverified() {
  const locale = await getRequestLocale();
  const [title, body, contact] = {
    en: [
      'We couldn’t verify this certificate',
      'Check the full link printed on the certificate or try again later. Contact the academy if you need help.',
      'Contact the academy',
    ],
    fr: [
      'Vérification du certificat impossible',
      'Vérifiez le lien complet sur le certificat ou réessayez plus tard. En cas de besoin, contactez l’académie.',
      'Contacter l’académie',
    ],
    ar: [
      'تعذّر التحقق من الشهادة',
      'تأكد من الرابط الكامل المطبوع على الشهادة أو حاول لاحقًا. تواصل مع الأكاديمية إذا احتجت إلى مساعدة.',
      'تواصل مع الأكاديمية',
    ],
  }[locale];
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className={styles.page}>
        <section className={styles.intro} data-unverified>
          <h1>{title}</h1>
          <p>{body}</p>
          <a href={localizeHref(locale, '/contact')}>{contact} ↗</a>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
