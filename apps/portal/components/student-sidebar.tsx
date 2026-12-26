'use client';

import {
  localizeHref,
  parseLocalizedPathname,
  type Locale,
} from '@luminol/localization';
import { usePathname } from 'next/navigation';

const labels = {
  en: {
    workspace: 'Student workspace',
    home: 'Overview',
    courses: 'My courses',
    catalogue: 'Explore programmes',
    schedule: 'Calendar & sessions',
    progress: 'Learning progress',
    projects: 'Projects',
    search: 'Search materials',
    languages: 'Language learning',
    finance: 'Payments & invoices',
    points: 'Luminol Points',
    consultation: 'Consultations',
    notifications: 'Notifications',
    account: 'My profile',
    help: 'Contact academy',
    menu: 'Student menu',
    academy: 'Academy website',
  },
  fr: {
    workspace: 'Espace étudiant',
    home: 'Vue d’ensemble',
    courses: 'Mes cours',
    catalogue: 'Explorer les programmes',
    schedule: 'Calendrier et séances',
    progress: 'Ma progression',
    projects: 'Projets',
    search: 'Rechercher des ressources',
    languages: 'Apprentissage des langues',
    finance: 'Paiements et factures',
    points: 'Points Luminol',
    consultation: 'Consultations',
    notifications: 'Notifications',
    account: 'Mon profil',
    help: 'Contacter l’académie',
    menu: 'Menu étudiant',
    academy: 'Site de l’académie',
  },
  ar: {
    workspace: 'فضاء الطالب',
    home: 'نظرة عامة',
    courses: 'دوراتي',
    catalogue: 'استكشاف البرامج',
    schedule: 'التقويم والحصص',
    progress: 'تقدّمي',
    projects: 'المشاريع',
    search: 'البحث في الموارد',
    languages: 'تعلّم اللغات',
    finance: 'المدفوعات والفواتير',
    points: 'نقاط لومينول',
    consultation: 'الاستشارات',
    notifications: 'الإشعارات',
    account: 'ملفي الشخصي',
    help: 'التواصل مع الأكاديمية',
    menu: 'قائمة الطالب',
    academy: 'موقع الأكاديمية',
  },
} as const;
const paths = {
  home: 'M3 10 12 3l9 7v11H3zM9 21v-7h6v7',
  courses:
    'M3 4h7a2 2 0 0 1 2 2v14a3 3 0 0 0-3-3H3zM21 4h-7a2 2 0 0 0-2 2v14a3 3 0 0 1 3-3h6z',
  catalogue: 'M12 3 21 8 12 13 3 8zM3 12l9 5 9-5M3 16l9 5 9-5',
  schedule: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  progress: 'M3 3v18h18M7 15l4-4 3 3 5-7',
  projects: 'M3 6h7l2 2h9v12H3z',
  languages: 'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',
  search: 'M10 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm5 12 6 6',
  finance: 'M3 6h18v12H3zM3 10h18M7 15h4',
  points: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  consultation: 'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',
  notifications: 'M18 8a6 6 0 1 0-12 0c0 6-2 6-2 8h16c0-2-2-2-2-8M10 20h4',
  account: 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21a8 8 0 0 1 16 0',
  help: 'M3 5h18v14H3zM3 6l9 7 9-7',
  academy: 'M12 3 2 8h20zM5 10v8m5-8v8m4-8v8m5-8v8M3 21h18',
} as const;
type EntryKey = keyof typeof paths;
export type StudentSidebarExtra = { label: string; path: string };
export function StudentSidebar({
  locale,
  demo = false,
  websiteOrigin,
  extra = [],
}: {
  locale: Locale;
  demo?: boolean;
  websiteOrigin: string;
  extra?: readonly StudentSidebarExtra[];
}) {
  const copy = labels[locale];
  const pathname = usePathname();
  const path = parseLocalizedPathname(pathname)?.pathname ?? pathname;
  const items: readonly [EntryKey, string, string][] = [
    ['home', '/', '#demo-title'],
    ['courses', '/#courses-title', '#demo-programmes'],
    ['catalogue', '/catalogue', '#demo-catalogue'],
    ['schedule', '/schedule', '#demo-calendar'],
    ['progress', '/progress', '#demo-progress'],
    ['projects', '/projects', '#demo-projects'],
    ['search', '/search', '#demo-catalogue'],
    ['languages', '/languages', '#demo-catalogue'],
    ['finance', '/finance', '#demo-finance'],
    ['points', '/#points-title', '#demo-points'],
    ['consultation', '/consultations', '#demo-consultation'],
    ['notifications', '/notifications', '#demo-notifications'],
    ['account', '/account', '#demo-account'],
    ['help', '/contact', '#demo-contact'],
    ['academy', '/programmes', '#demo-catalogue'],
  ];
  return (
    <aside className="student-sidebar" aria-label={copy.workspace}>
      <div className="student-sidebar-title">
        <span className="student-sidebar-emblem" aria-hidden="true">
          ✦
        </span>
        <div>
          <strong>Luminol Academy</strong>
          <small>{copy.workspace}</small>
        </div>
      </div>
      <nav aria-label={copy.menu} className="student-sidebar-links">
        {items.map(([id, target, demoTarget]) => {
          const external =
            id === 'consultation' || id === 'help' || id === 'academy';
          const href = demo
            ? demoTarget
            : external
              ? new URL(localizeHref(locale, target), websiteOrigin).href
              : localizeHref(locale, target);
          const current =
            !demo &&
            !external &&
            ((id === 'home' && path === '/') ||
              (id === 'courses' && path.startsWith('/courses/')) ||
              (target !== '/' &&
                !target.includes('#') &&
                (path === target || path.startsWith(target + '/'))));
          return (
            <a
              key={id}
              href={href}
              aria-current={current ? 'page' : undefined}
              title={copy[id]}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={paths[id]} />
              </svg>
              <span>{copy[id]}</span>
            </a>
          );
        })}
        {!demo &&
          extra.map((item) => (
            <a
              key={item.path}
              href={localizeHref(locale, item.path)}
              aria-current={path === item.path ? 'page' : undefined}
            >
              <span>{item.label}</span>
            </a>
          ))}
      </nav>
    </aside>
  );
}
