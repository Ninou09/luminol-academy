import type { Locale } from '@luminol/localization';
const copy = {
  en: {
    title: 'Account reference',
    body: 'If the academy asks for your account reference, copy or select this value and share it only with an authorized academy team member. It helps locate your account; it is not a password, proof of identity, or confirmation that your CRM record is linked.',
    label: 'Your account reference',
  },
  fr: {
    title: 'Référence du compte',
    body: 'Si l’académie vous demande votre référence de compte, copiez ou sélectionnez cette valeur et transmettez-la uniquement à un membre autorisé de son équipe. Elle aide à retrouver votre compte ; ce n’est ni un mot de passe, ni une preuve d’identité, ni une confirmation de liaison au CRM.',
    label: 'Votre référence de compte',
  },
  ar: {
    title: 'مرجع الحساب',
    body: 'إذا طلبت الأكاديمية مرجع حسابك، فانسخ هذه القيمة أو حدّدها وشاركها فقط مع عضو مخوّل من فريق الأكاديمية. يساعد المرجع في العثور على حسابك، لكنه ليس كلمة مرور أو إثباتًا للهوية أو تأكيدًا لربط حسابك بنظام إدارة العملاء.',
    label: 'مرجع حسابك',
  },
} as const;
export function LearnerAccountReference({
  locale,
  reference,
}: {
  locale: Locale;
  reference: string;
}) {
  const t = copy[locale];
  return (
    <section className="account-card" aria-labelledby="account-reference-title">
      <h2 id="account-reference-title">{t.title}</h2>
      <p>{t.body}</p>
      <div className="account-form">
        <label>
          {t.label}
          <input
            aria-label={t.label}
            dir="ltr"
            type="text"
            readOnly
            value={reference}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
      </div>
    </section>
  );
}
