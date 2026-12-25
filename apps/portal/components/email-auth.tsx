'use client';

import { useSignIn, useSignUp } from '@clerk/nextjs';
import { localizeHref, type Locale } from '@luminol/localization';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

const labels = {
  en: {
    signIn: 'Sign in',
    signUp: 'Create account',
    email: 'Email address',
    code: 'Verification code',
    send: 'Send verification code',
    verify: 'Verify email',
    resend: 'Use another email',
    error:
      'We could not continue. Check your email and code or contact the academy for help.',
    additional:
      'This account needs an additional security step. Contact the academy to continue securely.',
    signInLink: 'Already registered? Sign in',
    signUpLink: 'New here? Create an account',
    tip: 'A one-time code will be sent to your email.',
  },
  fr: {
    signIn: 'Se connecter',
    signUp: 'Créer un compte',
    email: 'Adresse e-mail',
    code: 'Code de vérification',
    send: 'Envoyer le code',
    verify: 'Vérifier l’adresse',
    resend: 'Utiliser une autre adresse',
    error:
      'Impossible de continuer. Vérifiez votre adresse et votre code ou contactez l’académie.',
    additional:
      'Ce compte nécessite une étape de sécurité supplémentaire. Contactez l’académie.',
    signInLink: 'Déjà inscrit ? Se connecter',
    signUpLink: 'Nouveau ? Créer un compte',
    tip: 'Un code à usage unique sera envoyé à votre adresse.',
  },
  ar: {
    signIn: 'تسجيل الدخول',
    signUp: 'إنشاء حساب',
    email: 'البريد الإلكتروني',
    code: 'رمز التحقق',
    send: 'إرسال رمز التحقق',
    verify: 'تحقق من البريد',
    resend: 'استخدم بريدًا آخر',
    error: 'تعذّر المتابعة. تحقّق من البريد والرمز أو تواصل مع الأكاديمية.',
    additional:
      'يتطلب هذا الحساب خطوة أمنية إضافية. تواصل مع الأكاديمية للمتابعة بأمان.',
    signInLink: 'مسجل من قبل؟ سجل الدخول',
    signUpLink: 'جديد هنا؟ أنشئ حسابًا',
    tip: 'سوف يصلك رمز لمرة واحدة على بريدك الإلكتروني.',
  },
} as const;

export function EmailAuth({
  locale,
  mode,
}: {
  locale: Locale;
  mode: 'signIn' | 'signUp';
}) {
  const t = labels[locale];
  const signin = useSignIn();
  const signup = useSignUp();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<'email' | 'code' | 'second'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ready = mode === 'signIn' ? signin.isLoaded : signup.isLoaded;
  async function completeSignIn(
    result: Awaited<
      ReturnType<NonNullable<typeof signin.signIn>['attemptFirstFactor']>
    >,
  ) {
    if (
      result.status === 'complete' &&
      result.createdSessionId &&
      signin.setActive
    ) {
      await signin.setActive({ session: result.createdSessionId });
      router.replace(localizeHref(locale, '/'));
      return;
    }
    if (result.status === 'needs_second_factor' && signin.signIn) {
      const emailFactor = result.supportedSecondFactors?.find(
        (f) => f.strategy === 'email_code',
      );
      if (emailFactor) {
        await signin.signIn.prepareSecondFactor({
          strategy: 'email_code',
          emailAddressId: emailFactor.emailAddressId,
        });
        setCode('');
        setPhase('second');
        return;
      }
    }
    setError(t.additional);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'signUp' && signup.signUp && signup.setActive) {
        if (phase === 'email') {
          await signup.signUp.create({ emailAddress: email.trim() });
          await signup.signUp.prepareEmailAddressVerification({
            strategy: 'email_code',
          });
          setPhase('code');
        } else {
          const result = await signup.signUp.attemptEmailAddressVerification({
            code,
          });
          if (result.status === 'complete' && result.createdSessionId) {
            await signup.setActive({ session: result.createdSessionId });
            router.replace(localizeHref(locale, '/'));
          } else setError(t.additional);
        }
      } else if (mode === 'signIn' && signin.signIn) {
        if (phase === 'email') {
          const result = await signin.signIn.create({
            identifier: email.trim(),
          });
          const factor = result.supportedFirstFactors?.find(
            (f) => f.strategy === 'email_code',
          );
          if (!factor) {
            setError(t.additional);
            return;
          }
          await signin.signIn.prepareFirstFactor({
            strategy: 'email_code',
            emailAddressId: factor.emailAddressId,
          });
          setPhase('code');
        } else if (phase === 'second') {
          const result = await signin.signIn.attemptSecondFactor({
            strategy: 'email_code',
            code,
          });
          if (
            result.status === 'complete' &&
            result.createdSessionId &&
            signin.setActive
          ) {
            await signin.setActive({ session: result.createdSessionId });
            router.replace(localizeHref(locale, '/'));
          } else setError(t.additional);
        } else
          await completeSignIn(
            await signin.signIn.attemptFirstFactor({
              strategy: 'email_code',
              code,
            }),
          );
      }
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form method="post" className="portal-email-auth" onSubmit={submit}>
      <h2>{t[mode]}</h2>
      <p>{t.tip}</p>
      {phase === 'email' ? (
        <label>
          {t.email}
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            dir="ltr"
            maxLength={254}
            required
          />
        </label>
      ) : (
        <label>
          {t.code}
          <input
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            dir="ltr"
            maxLength={12}
            required
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {mode === 'signUp' && <div id="clerk-captcha" />}
      <button type="submit" disabled={!ready || busy}>
        {phase === 'email' ? t.send : t.verify}
      </button>
      {phase !== 'email' && (
        <button
          type="button"
          className="portal-auth-reset"
          onClick={() => {
            setPhase('email');
            setCode('');
            setError('');
          }}
        >
          {t.resend}
        </button>
      )}
      <a
        href={localizeHref(locale, mode === 'signIn' ? '/sign-up' : '/sign-in')}
      >
        {mode === 'signIn' ? t.signUpLink : t.signInLink}
      </a>
    </form>
  );
}
