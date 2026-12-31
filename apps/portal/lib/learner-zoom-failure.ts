import {
  getLocaleDirection,
  localizePathname,
  type Locale,
} from '@luminol/localization';

const copy = {
  en: {
    unavailable: 'This session is unavailable',
    temporary: 'Temporarily unavailable',
    detail:
      'Return to your schedule to check the latest information and try again. If the problem continues, contact the academy.',
    back: 'Return to schedule',
  },
  fr: {
    unavailable: 'Cette séance est indisponible',
    temporary: 'Service temporairement indisponible',
    detail:
      'Revenez à votre calendrier pour consulter les informations à jour et réessayez. Si le problème persiste, contactez l’académie.',
    back: 'Retour au calendrier',
  },
  ar: {
    unavailable: 'هذه الجلسة غير متاحة',
    temporary: 'الخدمة غير متاحة مؤقتًا',
    detail:
      'عُد إلى جدولك للاطلاع على المعلومات المحدّثة ثم حاول مجددًا. إذا استمرت المشكلة، تواصل مع الأكاديمية.',
    back: 'العودة إلى الجدول',
  },
} as const satisfies Record<Locale, Record<string, string>>;

// A plain, static document is deliberately independent of the database,
// authentication, provider, client JS and assets. Only fixed localized text
// and the locale-scoped schedule path are interpolated; never any session URL,
// request path, account identifier or exception detail.
export function renderLearnerZoomFailure(locale: Locale, status: 404 | 503) {
  const messages = copy[locale];
  const title = status === 503 ? messages.temporary : messages.unavailable;
  return `<!doctype html>
<html lang="${locale}" dir="${getLocaleDirection(locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title} | Luminol Academy</title>
<style>
:root { color-scheme: light dark; font-family: system-ui, sans-serif; color: #172a3d; background: #f5f2eb; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1.25rem; }
main { width: min(100%, 34rem); background: #fff; padding: clamp(1.25rem, 5vw, 2.5rem); border: 1px solid #dcd5c7; border-radius: 1.5rem; overflow-wrap: anywhere; }
.brand { color: #604410; font-weight: 700; font-size: .88rem; margin-block: 0 1rem; }
h1 { font-size: clamp(1.5rem, 5vw, 2rem); line-height: 1.22; margin-block: 0 .85rem; }
p { line-height: 1.65; margin-block: 0 1.5rem; }
a { display: inline-flex; min-height: 44px; align-items: center; justify-content: center; text-align: center; color: #fff; background: #193550; border: 2px solid #193550; border-radius: .75rem; padding: .6rem 1rem; font-weight: 650; text-decoration: none; }
a:focus-visible { outline: 3px solid #926500; outline-offset: 3px; }
@media (prefers-color-scheme: dark) { :root { color: #f5f3ed; background: #0c1928; } main { background: #14283b; border-color: #476074; } .brand { color: #f3d48f; } a { color: #172a3d; background: #f3d48f; border-color: #f3d48f; } a:focus-visible { outline-color: #fff; } }
</style>
</head>
<body><main aria-labelledby="join-failure-title">
<p class="brand">Luminol Academy</p>
<h1 id="join-failure-title">${title}</h1>
<p>${messages.detail}</p>
<a href="${localizePathname(locale, '/schedule')}" rel="noreferrer">${messages.back}</a>
</main></body>
</html>`;
}
