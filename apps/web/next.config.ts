import type { NextConfig } from 'next';
import { publicWebsiteSecurityHeaders } from '@luminol/config/security-headers';

const sanityProjectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const sanityDataset =
  process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || 'production';

const nextConfig: NextConfig = {
  transpilePackages: ['@luminol/ui', '@luminol/validation'],
  serverExternalPackages: ['@prisma/client'],
  images: {
    qualities: [75, 90],
    remotePatterns: sanityProjectId
      ? [
          {
            protocol: 'https',
            hostname: 'cdn.sanity.io',
            pathname: `/images/${sanityProjectId}/${sanityDataset}/**`,
          },
        ]
      : [],
  },
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  async redirects() {
    return [
      {
        source: '/psy-library.html',
        destination: '/ar/psy-library/visual-resources#library',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          ...publicWebsiteSecurityHeaders,
          ...(process.env.VERCEL_ENV === 'preview' ||
          process.env.LUMINOL_PUBLIC_NOINDEX === '1'
            ? [{ key: 'X-Robots-Tag', value: 'noindex, follow' }]
            : []),
        ],
      },
    ];
  },
};
export default nextConfig;
