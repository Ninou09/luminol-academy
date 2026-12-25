'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useMotionAllowed } from '../lib/calm-mode';

const InnerScroll = dynamic(
  () => import('./scroll-experience').then((module) => module.ScrollExperience),
  { ssr: false },
);
const HomeScroll = dynamic(
  () =>
    import('./documentary-scroll').then((module) => module.DocumentaryScroll),
  { ssr: false },
);

export function DeferredScrollExperience() {
  const pathname = usePathname();
  const enabled = useMotionAllowed();
  const eligible =
    !/^\/(?:ar|fr|en)?\/?$/.test(pathname) &&
    // Course detail pages already have their own CSS entrance effects. Keep
    // their forms, interactive models and native fragment navigation outside
    // the global GSAP/Lenis layout-measurement and smooth-scroll lifecycle.
    !/\/(?:contact|programmes\/[^/]+|privacy|legal\/[^/]+)\/?$/.test(pathname);
  return enabled && eligible ? <InnerScroll /> : null;
}

export function DeferredDocumentaryScroll() {
  const enabled = useMotionAllowed();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!enabled || ready) return;
    const start = () => setReady(true);
    window.addEventListener('scroll', start, { passive: true, once: true });
    const timer = window.setTimeout(start, 1_200);

    return () => {
      window.removeEventListener('scroll', start);
      window.clearTimeout(timer);
    };
  }, [enabled, ready]);

  return enabled && ready ? <HomeScroll /> : null;
}
