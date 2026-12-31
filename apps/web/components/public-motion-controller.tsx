'use client';

import { useMotionAllowed } from '../lib/calm-mode';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { getProgrammeSlugFromPathname } from '../lib/programme-enquiry';
import { observeEditorialPhotos } from '../lib/editorial-photo-motion';

type MotionMode = 'full' | 'reduced';

const localizedContactPath = /^\/(?:ar|fr|en)\/contact\/?$/;

function revealImmediately(elements: Iterable<HTMLElement>) {
  for (const element of elements) {
    element.dataset.revealState = 'visible';
  }
}

function addProgrammeContext(anchor: HTMLAnchorElement, slug: string) {
  const href = anchor.getAttribute('href');
  if (!href) return;

  const url = new URL(href, window.location.origin);
  if (
    url.origin !== window.location.origin ||
    !localizedContactPath.test(url.pathname)
  ) {
    return;
  }

  url.searchParams.set('programme', slug);
  anchor.setAttribute('href', `${url.pathname}${url.search}${url.hash}`);
  anchor.dataset.programmeEnquiry = 'true';
}

function decorateProgrammeEnquiryLinks(pathname: string) {
  const detailSlug = getProgrammeSlugFromPathname(pathname);
  if (detailSlug) {
    for (const anchor of document.querySelectorAll<HTMLAnchorElement>(
      'main a[href]',
    )) {
      addProgrammeContext(anchor, detailSlug);
    }
  }

  for (const card of document.querySelectorAll<HTMLElement>(
    '[data-programme-card]',
  )) {
    const programmeLink = Array.from(
      card.querySelectorAll<HTMLAnchorElement>('a[href]'),
    ).find((anchor) => {
      const href = anchor.getAttribute('href');
      if (!href) return false;
      const url = new URL(href, window.location.origin);
      return getProgrammeSlugFromPathname(url.pathname) !== null;
    });

    if (!programmeLink) continue;
    const programmeUrl = new URL(programmeLink.href, window.location.origin);
    const slug = getProgrammeSlugFromPathname(programmeUrl.pathname);
    if (!slug) continue;

    for (const anchor of card.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      addProgrammeContext(anchor, slug);
    }
  }
}

export function PublicMotionController() {
  const pathname = usePathname();

  const allowMotion = useMotionAllowed();
  useEffect(() => {
    const root = document.documentElement;
    let observer: IntersectionObserver | null = null;

    decorateProgrammeEnquiryLinks(pathname);

    const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
    // Animate the entire heading so ascenders, descenders and Arabic marks
    // have their natural space at every line break.
    const headings = document.querySelectorAll<HTMLElement>('main h1, main h2');

    const disconnectObserver = () => {
      observer?.disconnect();
      observer = null;
    };

    const applyMode = (mode: MotionMode) => {
      disconnectObserver();
      root.dataset.motion = mode;

      if (mode === 'reduced' || !('IntersectionObserver' in window)) {
        revealImmediately(elements);
        root.dataset.motionReady = 'true';
        return;
      }

      for (const element of elements) {
        // Never hide already-readable content when hydration completes.
        element.dataset.revealState =
          element.getBoundingClientRect().top < window.innerHeight
            ? 'visible'
            : 'pending';
      }
      root.dataset.motionReady = 'true';

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target as HTMLElement;
            if (target.matches('[data-reveal]')) {
              target.dataset.revealState = 'visible';
            }
            if (target.matches('h1, h2')) target.dataset.titleArrived = '';
            observer?.unobserve(target);
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
      );

      for (const element of elements) {
        if (element.dataset.revealState === 'pending')
          observer.observe(element);
      }
      for (const heading of headings) observer.observe(heading);
    };

    applyMode(allowMotion ? 'full' : 'reduced');

    return () => {
      disconnectObserver();
      delete root.dataset.motion;
      delete root.dataset.motionReady;
      for (const element of elements) delete element.dataset.revealState;
      for (const heading of headings) delete heading.dataset.titleArrived;
    };
  }, [allowMotion, pathname]);

  useEffect(() => {
    if (!allowMotion) return;
    return observeEditorialPhotos(pathname);
  }, [allowMotion, pathname]);

  return null;
}
