'use client';

import { useState, type FormEvent } from 'react';
import { localizeHref, type Locale } from '@luminol/localization';
import styles from './demo.module.css';

const demoEmail = 'learner@example.test';
const demoCode = '246810';
const copy = {
  en: {
    badge: 'Preview · fictional data',
    title: 'Your learning space',
    intro: 'A calmer way to follow your courses, requests and progress.',
    notice:
      'This is an isolated interface demonstration. Use the example email and code below. No email is sent, no account is created, and no real records are accessed.',
    signin: 'Sign in',
    signup: 'Create account',
    email: 'Email address',
    code: 'Verification code',
    continue: 'Continue',
    verify: 'Verify and open workspace',
    back: 'Back',
    emailError: 'Use only the example email shown below.',
    codeError: 'The demonstration code is incorrect.',
    signout: 'Sign out',
    welcome: 'Welcome, demo learner.',
    data: 'Sample learning overview',
    course: 'My courses',
    request: 'My requests',
    progress: 'Learning progress',
    certificate: 'My certificates',
    schedule: 'Schedule',
    explore: 'Explore programmes',
    emptyCourse: 'Your enrolled programmes will appear here.',
    emptyRequest: 'No requests in this demonstration account.',
    emptyProgress: 'Progress appears after you start an enrolled course.',
    emptyCertificate: 'Your earned certificates will appear here.',
    emptySchedule: 'No upcoming sessions in this demonstration account.',
    switchSignIn: 'Already have a demo account?',
    switchSignUp: 'New to Luminol?',
  },
  fr: {
    badge: 'Aperçu · données fictives',
    title: 'Votre espace apprenant',
    intro: 'Un espace serein pour suivre vos formations, demandes et progrès.',
    notice:
      'Démonstration isolée de l’interface. Utilisez l’adresse et le code d’exemple. Aucun e-mail n’est envoyé, aucun compte n’est créé et aucune donnée réelle n’est consultée.',
    signin: 'Se connecter',
    signup: 'Créer un compte',
    email: 'Adresse e-mail',
    code: 'Code de vérification',
    continue: 'Continuer',
    verify: 'Vérifier et ouvrir mon espace',
    back: 'Retour',
    emailError: 'Utilisez uniquement l’adresse d’exemple ci-dessous.',
    codeError: 'Le code de démonstration est incorrect.',
    signout: 'Se déconnecter',
    welcome: 'Bienvenue dans votre espace de démonstration.',
    data: 'Aperçu de votre apprentissage',
    course: 'Mes formations',
    request: 'Mes demandes',
    progress: 'Ma progression',
    certificate: 'Mes certificats',
    schedule: 'Calendrier',
    explore: 'Découvrir les formations',
    emptyCourse: 'Vos formations inscrites apparaîtront ici.',
    emptyRequest: 'Aucune demande dans ce compte de démonstration.',
    emptyProgress:
      'Vos progrès apparaîtront lorsque vous commencerez une formation.',
    emptyCertificate: 'Les certificats obtenus apparaîtront ici.',
    emptySchedule: 'Aucune séance à venir dans ce compte de démonstration.',
    switchSignIn: 'Déjà un compte de démonstration ?',
    switchSignUp: 'Nouveau chez Luminol ?',
  },
  ar: {
    badge: 'معاينة · بيانات افتراضية',
    title: 'فضاؤك التعليمي',
    intro: 'مكان هادئ لمتابعة دوراتك وطلباتك وتقدّمك.',
    notice:
      'عرض تجريبي معزول للواجهة. استخدم البريد والرمز التجريبيين أدناه. لا يُرسَل أي بريد ولا يُنشَأ حساب ولا تُراجَع سجلات حقيقية.',
    signin: 'تسجيل الدخول',
    signup: 'إنشاء حساب',
    email: 'البريد الإلكتروني',
    code: 'رمز التحقق',
    continue: 'متابعة',
    verify: 'تحقق وافتح فضاءك',
    back: 'رجوع',
    emailError: 'استخدم البريد التجريبي الموضح أدناه فقط.',
    codeError: 'رمز العرض التجريبي غير صحيح.',
    signout: 'تسجيل الخروج',
    welcome: 'مرحبًا بك في فضائك التجريبي.',
    data: 'نظرة عامة على التعلّم',
    course: 'دوراتي',
    request: 'طلباتي',
    progress: 'تقدّمي',
    certificate: 'شهاداتي',
    schedule: 'الجدول',
    explore: 'استكشف البرامج',
    emptyCourse: 'ستظهر هنا الدورات التي التحقت بها.',
    emptyRequest: 'لا توجد طلبات في هذا الحساب التجريبي.',
    emptyProgress: 'سيظهر تقدّمك عند بدء إحدى الدورات.',
    emptyCertificate: 'ستظهر هنا شهاداتك المستحقة.',
    emptySchedule: 'لا توجد جلسات قادمة في هذا الحساب التجريبي.',
    switchSignIn: 'لديك حساب تجريبي؟',
    switchSignUp: 'جديد في لومينول؟',
  },
} as const;

export function LearnerDemo({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<'email' | 'code' | 'workspace'>('email');
  const [email, setEmail] = useState(demoEmail);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  function reset() {
    setEmail(demoEmail);
    setCode('');
    setError('');
    setStep('email');
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (step === 'email') {
      if (email.trim().toLowerCase() !== demoEmail) {
        setError(t.emailError);
        return;
      }
      setStep('code');
    } else if (step === 'code') {
      if (code !== demoCode) {
        setError(t.codeError);
        return;
      }
      setCode('');
      setStep('workspace');
    }
  }
  return (
    <section className={styles.shell} aria-labelledby="learner-demo-title">
      <div className={styles.intro}>
        <span className={styles.badge}>{t.badge}</span>
        <h1 id="learner-demo-title">{t.title}</h1>
        <p>{t.intro}</p>
        <p className={styles.notice}>{t.notice}</p>
      </div>
      {step === 'workspace' ? (
        <div className={styles.workspace}>
          <div className={styles.workspaceHeading}>
            <div>
              <p className={styles.kicker}>{t.data}</p>
              <h2>{t.welcome}</h2>
            </div>
            <button className={styles.secondary} onClick={reset}>
              {t.signout}
            </button>
          </div>
          <div className={styles.grid}>
            {(
              [
                [t.course, '00', t.emptyCourse],
                [t.request, '00', t.emptyRequest],
                [t.progress, '0%', t.emptyProgress],
                [t.certificate, '00', t.emptyCertificate],
                [t.schedule, '—', t.emptySchedule],
              ] as const
            ).map(([label, amount, description]) => (
              <article key={label} className={styles.tile}>
                <h3>{label}</h3>
                <strong dir="ltr">{amount}</strong>
                <p>{description}</p>
              </article>
            ))}
          </div>
          <a
            className={styles.primary}
            href={localizeHref(locale, '/programmes')}
          >
            {t.explore}
          </a>
        </div>
      ) : (
        <div className={styles.formCard}>
          <div className={styles.switcher} role="group" aria-label={t.title}>
            <button
              type="button"
              aria-pressed={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                reset();
              }}
            >
              {t.signin}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                reset();
              }}
            >
              {t.signup}
            </button>
          </div>
          <form onSubmit={submit} className={styles.form}>
            <h2>{step === 'email' ? t[mode] : t.code}</h2>
            {step === 'email' ? (
              <label>
                {t.email}
                <input
                  type="email"
                  autoComplete="off"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
            ) : (
              <label>
                {t.code}
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  dir="ltr"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </label>
            )}
            <p className={styles.hint}>
              <bdi>{step === 'email' ? demoEmail : demoCode}</bdi>
            </p>
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <button className={styles.primary} type="submit">
              {step === 'email' ? t.continue : t.verify}
            </button>
            {step === 'code' && (
              <button
                className={styles.secondary}
                type="button"
                onClick={reset}
              >
                {t.back}
              </button>
            )}
          </form>
          {step === 'email' && (
            <p className={styles.switchNote}>
              {mode === 'signin' ? t.switchSignUp : t.switchSignIn}{' '}
              <button
                type="button"
                onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
              >
                {mode === 'signin' ? t.signup : t.signin}
              </button>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
