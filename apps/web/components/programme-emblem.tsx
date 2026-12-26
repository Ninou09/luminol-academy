import { getProgrammeVisual } from '../lib/programme-visuals';

// Original geometric marks for the twelve editorial themes. They are
// decorative illustrations, not clinical diagrams or school accreditation.
const motifs: Record<string, string> = {
  cbt: 'M12 32 32 12 52 32 32 52Z M12 32h40 M32 12v40 M22 22l20 20 M42 22 22 42',
  eft: 'M6 38Q19 11 32 38T58 38 M6 27Q19 54 32 27T58 27 M32 8v48',
  marriage:
    'M32 9C10 9 10 41 32 53C54 41 54 9 32 9Z M32 9C39 23 47 28 54 32 M32 9C25 23 17 28 10 32',
  family:
    'M32 10v12M16 50v-9h32v9M32 41v9M12 30h40M32 30v11 M23 22h18v8H23Z M8 50h16v6H8Z M40 50h16v6H40Z',
  schema:
    'M11 11h18v18H11z M35 11h18v18H35z M11 35h18v18H11z M35 35h18v18H35z M29 29l6 6M35 29l-6 6',
  'learning-difficulties':
    'M10 15h18v15H10z M36 15h18v15H36z M10 37h18v15H10z M36 37h18v15H36z M19 15v15M45 37v15M10 44h18M36 22h18',
  child:
    'M32 9v46 M9 32h46 M16 16l32 32 M16 48l32-32 M32 12Q58 32 32 52Q6 32 32 12Z',
  act: 'M32 8 53 20v24L32 56 11 44V20Z M32 8v48M11 20l42 24M53 20 11 44 M32 24l7 4v8l-7 4-7-4v-8z',
  parenting:
    'M32 53V28M32 40C12 37 9 20 9 16c13 0 23 8 23 23M32 32C32 19 43 12 55 11c0 11-7 21-23 23M20 53h24',
  'parents-teachers':
    'M32 18C24 10 13 10 8 15v35c8-5 17-5 24 0 7-5 16-5 24 0V15c-5-5-16-5-24 3Z M32 18v32M14 24h12M14 31h12M38 24h12M38 31h12',
  'self-hypnosis':
    'M32 32c0-7 10-7 10 0 0 13-21 13-21 0 0-19 31-19 31 0 0 25-41 25-41 0 0-29 43-30 47-8',
  'short-term': 'M9 49h46 M12 43l13-17 10 8 17-23 M42 11h10v10 M12 54h40',
};

export function ProgrammeEmblem({ slug }: { slug: string }) {
  const visual = getProgrammeVisual(slug);
  const motif = visual && motifs[visual.key];
  if (!visual || !motif) return null;
  return (
    <svg
      data-programme-emblem={visual.key}
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="32" cy="32" r="30" opacity=".42" />
      <path d="M32 2v3M32 59v3M2 32h3M59 32h3" opacity=".8" />
      <path d={motif} />
    </svg>
  );
}
