'use client';
import { useClerk, useReverification, useUser } from '@clerk/nextjs';
import { localizeHref, type Locale } from '@luminol/localization';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  nameSchema,
  hasSupportedProfilePhotoSignature,
  profileInitials,
  passwordsMatch,
} from '../lib/profile-input';

const copy = {
  en: {
    profile: 'My profile',
    signOut: 'Sign out',
    signOutError:
      'Sign-out could not be confirmed. Retry before leaving a shared device.',
    loading: 'Loading profile…',
    info: 'Personal information',
    photo: 'Change photo',
    remove: 'Remove photo',
    photoHelp: 'JPG, PNG or WebP, up to 5 MB.',
    first: 'First name',
    last: 'Last name',
    email: 'Email',
    save: 'Save changes',
    saved: 'Saved successfully.',
    error: 'Could not save. Please check the details and try again.',
    password: 'Password',
    passwordHelp: 'Update your password to keep your account safe.',
    current: 'Current password',
    next: 'New password',
    confirm: 'Confirm password',
    change: 'Change password',
    mismatch: 'Passwords must match and contain at least 8 characters.',
    invalidPhoto: 'Please choose a valid image under 5 MB.',
    invalidName: 'Please enter a valid first name.',
  },
  fr: {
    profile: 'Mon profil',
    signOut: 'Se déconnecter',
    signOutError:
      'La déconnexion n’a pas pu être confirmée. Réessayez avant de quitter un appareil partagé.',
    loading: 'Chargement du profil…',
    info: 'Informations personnelles',
    photo: 'Changer la photo',
    remove: 'Supprimer la photo',
    photoHelp: 'JPG, PNG ou WebP, 5 Mo maximum.',
    first: 'Prénom',
    last: 'Nom',
    email: 'E-mail',
    save: 'Enregistrer',
    saved: 'Modifications enregistrées.',
    error: 'Impossible d’enregistrer. Vérifiez vos données et réessayez.',
    password: 'Mot de passe',
    passwordHelp: 'Modifiez votre mot de passe pour protéger votre compte.',
    current: 'Mot de passe actuel',
    next: 'Nouveau mot de passe',
    confirm: 'Confirmer le mot de passe',
    change: 'Changer le mot de passe',
    mismatch:
      'Les mots de passe doivent correspondre et contenir au moins 8 caractères.',
    invalidPhoto: 'Choisissez une image valide de moins de 5 Mo.',
    invalidName: 'Saisissez un prénom valide.',
  },
  ar: {
    profile: 'ملفي الشخصي',
    signOut: 'تسجيل الخروج',
    signOutError:
      'تعذّر تأكيد تسجيل الخروج. حاول مجددًا قبل مغادرة الجهاز المشترك.',
    loading: 'جارٍ تحميل الملف…',
    info: 'المعلومات الشخصية',
    photo: 'تغيير الصورة',
    remove: 'إزالة الصورة',
    photoHelp: 'JPG أو PNG أو WebP، حتى 5 ميغابايت.',
    first: 'الاسم الأول',
    last: 'اللقب',
    email: 'البريد الإلكتروني',
    save: 'حفظ التغييرات',
    saved: 'تم الحفظ بنجاح.',
    error: 'تعذّر الحفظ. تحقّق من البيانات وحاول مجددًا.',
    password: 'كلمة المرور',
    passwordHelp: 'حدّث كلمة المرور لحماية حسابك.',
    current: 'كلمة المرور الحالية',
    next: 'كلمة المرور الجديدة',
    confirm: 'تأكيد كلمة المرور',
    change: 'تغيير كلمة المرور',
    mismatch: 'يجب أن تتطابق كلمتا المرور وأن تتكوّنا من 8 أحرف على الأقل.',
    invalidPhoto: 'اختر صورة صالحة لا تتجاوز 5 ميغابايت.',
    invalidName: 'أدخل اسمًا أول صالحًا.',
  },
} as const;
function Avatar({
  name,
  url,
  large = false,
}: {
  name: string;
  url?: string | undefined;
  large?: boolean;
}) {
  const initials = profileInitials(name);
  return (
    <span
      aria-hidden="true"
      className={large ? 'account-avatar large' : 'account-avatar'}
    >
      {url ? (
        // Clerk owns the image URL and validates uploads.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" referrerPolicy="no-referrer" />
      ) : (
        initials || '✦'
      )}
    </span>
  );
}
export function AccountMenu({ locale }: { locale: Locale }) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const t = copy[locale];
  const avatarName = user?.fullName ?? user?.firstName ?? '';
  const avatarUrl = user?.hasImage ? user.imageUrl : undefined;
  const visibleInitials = avatarUrl ? '' : profileInitials(avatarName);
  const [busy, setBusy] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  return (
    <div className="account-menu">
      <Link
        href={localizeHref(locale, '/account')}
        aria-label={
          visibleInitials ? `${t.profile}: ${visibleInitials}` : t.profile
        }
        title={t.profile}
      >
        <Avatar name={avatarName} url={avatarUrl} />
      </Link>
      <button
        type="button"
        className="account-logout"
        aria-label={t.signOut}
        title={t.signOut}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setSignOutFailed(false);
          try {
            await signOut({ redirectUrl: localizeHref(locale, '/sign-in') });
          } catch {
            setSignOutFailed(true);
            setBusy(false);
          }
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10 4H5v16h5m5-12 4 4-4 4m4-4H9" />
        </svg>
      </button>
      {signOutFailed && (
        <p role="alert" className="account-message" data-error="true">
          {t.signOutError}
        </p>
      )}
    </div>
  );
}
export function AccountProfile(props: {
  locale: Locale;
  fallbackName: string;
  fallbackEmail: string;
}) {
  const { user, isLoaded } = useUser();
  if (!isLoaded) return <p role="status">{copy[props.locale].loading}</p>;
  if (!user) return <p role="alert">{copy[props.locale].error}</p>;
  return <ProfileCards key={user.id} {...props} />;
}
function ProfileCards({
  locale,
  fallbackName,
  fallbackEmail,
}: {
  locale: Locale;
  fallbackName: string;
  fallbackEmail: string;
}) {
  const { user } = useUser();
  const t = copy[locale];
  const [first, setFirst] = useState(user?.firstName ?? fallbackName);
  const [last, setLast] = useState(user?.lastName ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  // Use Clerk's provider-enforced reverification for credential changes.
  const savePassword = useReverification(
    (params: { currentPassword?: string; newPassword: string }) =>
      user?.updatePassword({ ...params, signOutOfOtherSessions: true }),
  );
  if (!user) return null;
  const name = user.fullName || user.firstName || fallbackName || t.profile;
  const email = user.primaryEmailAddress?.emailAddress || fallbackEmail;
  async function saveName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || busy) return;
    const parsed = nameSchema.safeParse({ firstName: first, lastName: last });
    if (!parsed.success) {
      setMessage({ text: t.invalidName, error: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await user.update(parsed.data);
      setMessage({ text: t.saved });
    } catch {
      setMessage({ text: t.error, error: true });
    } finally {
      setBusy(false);
    }
  }
  async function savePhoto(file: File | null) {
    if (!user || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      if (file && !(await hasSupportedProfilePhotoSignature(file))) {
        setMessage({ text: t.invalidPhoto, error: true });
        return;
      }
      await user.setProfileImage({ file });
      await user.reload();
      setMessage({ text: t.saved });
    } catch {
      setMessage({ text: t.error, error: true });
    } finally {
      setBusy(false);
    }
  }
  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || passwordBusy) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    const next = String(f.get('next') ?? '');
    if (!passwordsMatch(next, f.get('confirm'))) {
      setPasswordMessage({ text: t.mismatch, error: true });
      return;
    }
    setPasswordBusy(true);
    setPasswordMessage(null);
    try {
      await savePassword({
        ...(user.passwordEnabled
          ? { currentPassword: String(f.get('current') ?? '') }
          : {}),
        newPassword: next,
      });
      form.reset();
      setPasswordMessage({ text: t.saved });
    } catch {
      setPasswordMessage({ text: t.error, error: true });
    } finally {
      setPasswordBusy(false);
    }
  }
  return (
    <div className="account-grid">
      <section className="account-card">
        <h2>{t.info}</h2>
        <div className="account-person">
          <Avatar
            name={name}
            url={user.hasImage ? user.imageUrl : undefined}
            large
          />
          <div>
            <strong dir="auto">{name}</strong>
            <p dir="auto">{email}</p>
            <div className="account-photo-actions">
              <label className="account-secondary-action">
                {t.photo}
                <input
                  type="file"
                  aria-label={t.photo}
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void savePhoto(file);
                  }}
                />
              </label>
              {user.hasImage && (
                <button
                  type="button"
                  disabled={busy}
                  className="account-secondary-action"
                  onClick={() => void savePhoto(null)}
                >
                  {t.remove}
                </button>
              )}
            </div>
            <small>{t.photoHelp}</small>
          </div>
        </div>
        <form className="account-form" onSubmit={saveName}>
          <div className="account-name-fields">
            <label>
              {t.first}
              <input
                autoComplete="given-name"
                required
                maxLength={80}
                value={first}
                onChange={(e) => setFirst(e.target.value)}
              />
            </label>
            <label>
              {t.last}
              <input
                autoComplete="family-name"
                maxLength={80}
                value={last}
                onChange={(e) => setLast(e.target.value)}
              />
            </label>
          </div>
          <label>
            {t.email}
            <input
              type="email"
              autoComplete="email"
              dir="ltr"
              readOnly
              value={email}
            />
          </label>
          <button
            className="account-primary-action"
            type="submit"
            disabled={busy}
          >
            {t.save}
          </button>
        </form>
        {message && (
          <p
            role={message.error ? 'alert' : 'status'}
            data-error={Boolean(message.error)}
            className="account-message"
          >
            {message.text}
          </p>
        )}
      </section>
      <section className="account-card">
        <h2>{t.password}</h2>
        <p>{t.passwordHelp}</p>
        <form className="account-form" onSubmit={changePassword}>
          {user.passwordEnabled && (
            <label>
              {t.current}
              <input
                name="current"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
          )}
          <label>
            {t.next}
            <input
              name="next"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <label>
            {t.confirm}
            <input
              name="confirm"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <button
            className="account-primary-action"
            type="submit"
            disabled={passwordBusy}
          >
            {t.change}
          </button>
        </form>
        {passwordMessage && (
          <p
            role={passwordMessage.error ? 'alert' : 'status'}
            data-error={Boolean(passwordMessage.error)}
            className="account-message"
          >
            {passwordMessage.text}
          </p>
        )}
      </section>
    </div>
  );
}
