import {
  officialAddress,
  officialContacts,
  openingHours,
  socialLinks,
} from './contact-channels';
import { resolvePublicSiteOrigin } from './site-url';
import {
  founderCopy,
  founderEditorialPortrait,
  founderWebsite,
} from './founder';

const academyAlternateNames = [
  'أكاديمية لومينول',
  'Luminol Academy Psy',
] as const;
const founderId = 'founder-kheddaoui-fettouma';

type BreadcrumbItem = {
  name: string;
  href: string;
};

type CourseJsonLdInput = {
  name: string;
  description: string;
  href: string;
  languages: readonly string[];
  image?: string;
};

type ProgrammeListItem = {
  name: string;
  href: string;
};

type FounderJsonLdInput = {
  name: string;
  description: string;
  href: string;
};

export function buildOrganizationJsonLd(description: string) {
  const origin = resolvePublicSiteOrigin();

  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    '@id': `${origin}/#organization`,
    name: 'Luminol Academy',
    alternateName: academyAlternateNames,
    url: origin,
    logo: `${origin}/apple-touch-icon.png`,
    foundingDate: '2019',
    founder: {
      '@id': `${origin}/#${founderId}`,
      '@type': 'Person',
      name: founderCopy.en.name,
      alternateName: ['فطومة خداوي', 'خداوي فطومة'],
    },
    description,
    telephone: officialContacts.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: officialAddress.schemaStreet,
      addressLocality: 'Blida',
      postalCode: '09000',
      addressCountry: 'DZ',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: officialAddress.latitude,
      longitude: officialAddress.longitude,
    },
    hasMap: officialAddress.mapHref,
    email: officialContacts.email,
    sameAs: socialLinks.map((link) => link.href),
    openingHours: openingHours.schema,
  } as const;
}

export function buildWebsiteJsonLd(description: string) {
  const origin = resolvePublicSiteOrigin();

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: 'Luminol Academy',
    alternateName: academyAlternateNames,
    url: origin,
    description,
    inLanguage: ['ar-DZ', 'fr-DZ', 'en-DZ'],
    publisher: {
      '@id': `${origin}/#organization`,
    },
  } as const;
}

export function buildFounderJsonLd({
  name,
  description,
  href,
}: FounderJsonLdInput) {
  const origin = resolvePublicSiteOrigin();

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${origin}/#${founderId}`,
    name,
    alternateName: ['Kheddaoui Fettouma', 'فطومة خداوي', 'خداوي فطومة'].filter(
      (alias) => alias !== name,
    ),
    description,
    image: new URL(founderEditorialPortrait.src, origin).href,
    sameAs: [founderWebsite],
    url: new URL(href, `${origin}/`).toString(),
    worksFor: {
      '@type': 'EducationalOrganization',
      '@id': `${origin}/#organization`,
      name: 'Luminol Academy',
      url: origin,
    },
  } as const;
}

export function buildBreadcrumbJsonLd(items: readonly BreadcrumbItem[]) {
  const origin = resolvePublicSiteOrigin();

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: new URL(item.href, `${origin}/`).toString(),
    })),
  } as const;
}

export function buildCourseJsonLd({
  name,
  description,
  href,
  languages,
  image,
}: CourseJsonLdInput) {
  const origin = resolvePublicSiteOrigin();

  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name,
    description,
    url: new URL(href, `${origin}/`).toString(),
    provider: {
      '@type': 'EducationalOrganization',
      '@id': `${origin}/#organization`,
      name: 'Luminol Academy',
      url: origin,
    },
    ...(languages.length > 0 ? { inLanguage: languages } : {}),
    ...(image ? { image } : {}),
  } as const;
}

// Describes the actual public consultation request, not a clinical credential or a confirmed booking.
export function buildConsultationServiceJsonLd({
  name,
  description,
  href,
}: {
  name: string;
  description: string;
  href: string;
}) {
  const origin = resolvePublicSiteOrigin();
  const url = new URL(href, `${origin}/`).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#service`,
    name,
    description,
    url,
    provider: {
      '@id': `${origin}/#organization`,
      '@type': 'EducationalOrganization',
      name: 'Luminol Academy',
      url: origin,
    },
  } as const;
}

export function buildProgrammeListJsonLd(items: readonly ProgrammeListItem[]) {
  const origin = resolvePublicSiteOrigin();

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Course',
        name: item.name,
        url: new URL(item.href, `${origin}/`).toString(),
      },
    })),
  } as const;
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
