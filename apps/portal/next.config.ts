import type { NextConfig } from 'next';
import {
  portalProtectedResponseSource,
  privateCacheHeaders,
  privateDiscoveryHeaders,
  securityHeaders,
} from '@luminol/config/security-headers';

const nextConfig: NextConfig = {
  transpilePackages: ['@luminol/ui', '@luminol/validation'],
  serverExternalPackages: ['@prisma/client'],
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [...securityHeaders, ...privateDiscoveryHeaders],
      },
      {
        source: portalProtectedResponseSource,
        headers: privateCacheHeaders,
      },
    ];
  },
};
export default nextConfig;
