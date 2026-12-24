import type { MetadataRoute } from 'next';

import { resolvePublicSiteOrigin } from '../lib/site-url';

export default function robots(): MetadataRoute.Robots {
  if (
    process.env.VERCEL_ENV === 'preview' ||
    process.env.LUMINOL_PUBLIC_NOINDEX === '1'
  ) {
    // Public staging must be crawlable so crawlers can see the noindex header.
    // Use deployment authentication for confidential previews.
    return { rules: { userAgent: '*', allow: '/', disallow: '/api/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${resolvePublicSiteOrigin()}/sitemap.xml`,
  };
}
