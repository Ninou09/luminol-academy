'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import styles from './mobile-menu.module.css';

type MenuLink = { href: string; label: string; match: string; group?: string };

function inertMenuBackground(opener: HTMLElement, panel: HTMLElement) {
  const changed = new Set<HTMLElement>();

  function isolate() {
    for (
      let branch: HTMLElement | null = opener;
      branch && branch !== document.body;
      branch = branch.parentElement
    ) {
      const parent: HTMLElement | null = branch.parentElement;
      if (!parent) break;
      observer.observe(parent, { childList: true });
      for (const sibling of parent.children) {
        if (
          sibling instanceof HTMLElement &&
          sibling !== branch &&
          !sibling.contains(panel) &&
          !sibling.matches('script, style, link, template') &&
          !sibling.inert
        ) {
          changed.add(sibling);
          sibling.inert = true;
        }
      }
    }
  }

  const observer = new MutationObserver(isolate);
  isolate();
  return () => {
    observer.disconnect();
    for (const element of changed) element.inert = false;
  };
}

/**
 * Phone navigation: a burger button opens a full-screen glass panel with
 * large links, direct contacts and the opening hours.
 */
export function MobileMenu({
  links,
  openLabel,
  closeLabel,
  contacts,
  hours,
  founderTheme = false,
}: {
  links: readonly MenuLink[];
  openLabel: string;
  closeLabel: string;
  contacts: readonly { href: string; label: string; external?: boolean }[];
  hours: string;
  founderTheme?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close on navigation.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const opener = buttonRef.current;
    const panel = panelRef.current;
    if (!open || !opener || !panel) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.dataset.menuOpen = 'true';
    const restoreBackground = inertMenuBackground(opener, panel);
    panel.querySelector<HTMLElement>('a')?.focus();
    let moveFocusAfterResize = false;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        const controls = [
          opener,
          ...panel.querySelectorAll<HTMLAnchorElement>('a[href]'),
        ];
        const current = controls.findIndex(
          (control) => control === document.activeElement,
        );
        const next =
          (current + (event.shiftKey ? -1 : 1) + controls.length) %
          controls.length;
        event.preventDefault();
        controls[next]?.focus();
      }
      if (event.key === 'Escape') {
        setOpen(false);
        opener.focus();
      }
    };
    const wide = window.matchMedia('(width > 1180px)');
    const closeWide = () => {
      if (wide.matches) {
        moveFocusAfterResize = true;
        setOpen(false);
      }
    };
    wide.addEventListener('change', closeWide);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      delete document.documentElement.dataset.menuOpen;
      wide.removeEventListener('change', closeWide);
      document.removeEventListener('keydown', onKey);
      restoreBackground();
      if (moveFocusAfterResize)
        document.getElementById('main-content')?.focus({ preventScroll: true });
    };
  }, [open, mounted]);

  const localPath = pathname.replace(/^\/(en|fr|ar)(?=\/|$)/, '') || '/';

  // The portal is only available after hydration. A visible but enabled
  // SSR button otherwise silently loses a visitor's first click.
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls="mobile-menu-panel"
        aria-label={open ? closeLabel : openLabel}
        disabled={!mounted}
        aria-busy={!mounted || undefined}
        data-open={open || undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
        <span />
      </button>
      {mounted
        ? createPortal(
            <div
              id="mobile-menu-panel"
              ref={panelRef}
              className={styles.panel}
              data-open={open || undefined}
              data-founder-theme={founderTheme || undefined}
              hidden={!open}
            >
              <nav aria-label={openLabel}>
                <ol>
                  {links.map((link, index) => {
                    const active =
                      link.match === '/'
                        ? localPath === '/'
                        : localPath === link.match ||
                          (localPath.startsWith(`${link.match}/`) &&
                            !links.some((other) => other.match === localPath));
                    return (
                      <li
                        key={link.href}
                        style={{ '--i': index } as React.CSSProperties}
                      >
                        {link.group ? (
                          <p className={styles.groupLabel}>{link.group}</p>
                        ) : null}
                        <Link
                          href={link.href}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => setOpen(false)}
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </nav>
              <div className={styles.footer}>
                <p>{hours}</p>
                <div className={styles.contacts}>
                  {contacts.map((contact) => (
                    <a
                      key={contact.href}
                      href={contact.href}
                      dir="ltr"
                      {...(contact.external
                        ? { target: '_blank', rel: 'noopener' }
                        : {})}
                    >
                      {contact.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
