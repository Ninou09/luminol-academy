'use client';

import type { Locale } from '@luminol/localization';
import { useEffect, useRef } from 'react';

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
type Widget = {
  render: (
    node: HTMLElement,
    options: { sitekey: string; language: Locale; theme: 'auto' },
  ) => string;
  remove: (id: string) => void;
};
type TurnstileWindow = Window & { turnstile?: Widget };

export function TurnstileField({ locale }: { locale: Locale }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = host.current;
    const key = siteKey;
    if (!node || !key) return;
    let id: string | undefined;
    const win = window as TurnstileWindow;
    let script = document.querySelector<HTMLScriptElement>(
      'script[data-turnstile]',
    );
    const render = () => {
      if (id === undefined)
        id = win.turnstile?.render(node, {
          sitekey: key,
          language: locale,
          theme: 'auto',
        });
    };
    if (!script) {
      script = document.createElement('script');
      script.dataset.turnstile = 'true';
      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      document.head.append(script);
    }
    script.addEventListener('load', render);
    render();
    return () => {
      script.removeEventListener('load', render);
      if (id !== undefined) win.turnstile?.remove(id);
    };
  }, [locale]);
  return siteKey ? <div ref={host} /> : null;
}
