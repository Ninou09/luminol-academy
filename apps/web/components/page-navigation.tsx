'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';

import { motionAllowed } from '../lib/calm-mode';

type LenisLike = { stop: () => void; scrollTo: (target: number) => void };

/** New pages start at the beginning; intentional section links keep their target. */
export function PageNavigation() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const resetRestoredPage = (event: PageTransitionEvent) => {
      if (event.persisted && !window.location.hash)
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    };
    window.addEventListener('pageshow', resetRestoredPage);
    // Clicking a page link stops any smooth-scroll momentum right away, so
    // the next page cannot inherit it. Clicking the current page's own link
    // simply glides back to the top.
    const onLinkClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]');
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target ||
        anchor.hasAttribute('download')
      )
        return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.hash) return;
      // Calendar endpoints return an attachment rather than navigating. Do
      // not stop Lenis when the visitor will stay on the same document.
      if (/^\/api\/events\/[^/]+\/calendar\/?$/.test(url.pathname)) return;
      const lenis = (window as Window & { __luminolLenis?: LenisLike })
        .__luminolLenis;
      if (url.pathname === window.location.pathname) {
        // Filter links on the same page keep the visitor where they are.
        if (url.search !== window.location.search) return;
        if (!motionAllowed()) {
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else if (lenis) {
          lenis.scrollTo(0);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      lenis?.stop();
    };
    document.addEventListener('click', onLinkClick, true);
    return () => {
      document.removeEventListener('click', onLinkClick, true);
      window.history.scrollRestoration = previous;
      window.removeEventListener('pageshow', resetRestoredPage);
    };
  }, []);

  useLayoutEffect(() => {
    // The browser already positioned a fresh document. Hydration can finish
    // after the visitor has scrolled to a link or even started pressing it.
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (window.location.hash) return;
    const reset = () =>
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    reset();
    // Next also handles scrolling after commit. Apply the page rule after that
    // pass, without delays that could pull a user back after they start reading.
    const frame = requestAnimationFrame(reset);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <span key={pathname} aria-hidden="true" data-reading-line="">
      <i />
    </span>
  );
}
