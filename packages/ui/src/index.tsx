import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
} from 'react';

function classes(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'secondary' | 'quiet';
type ButtonSize = 'sm' | 'md' | 'lg';

// `luminol-button` lets each app layer its own brand motion on the shared control.
const buttonBase =
  'luminol-button inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:opacity-50';
const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'luminol-button--primary bg-brand-ink text-brand-canvas hover:bg-brand-gold hover:text-brand-ink',
  secondary:
    'luminol-button--secondary border border-brand-ink bg-transparent text-brand-ink hover:bg-brand-ink hover:text-brand-canvas',
  quiet: 'bg-transparent text-brand-ink hover:bg-brand-line/50',
};
const buttonSizes: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 py-2 text-sm',
  md: 'min-h-11 px-5 py-2.5 text-sm',
  lg: 'min-h-12 px-6 py-3 text-base',
};

interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  children,
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonStyleProps & { children: ReactNode }) {
  return (
    <button
      className={classes(
        buttonBase,
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  children,
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> &
  ButtonStyleProps & { children: ReactNode }) {
  return (
    <a
      className={classes(
        buttonBase,
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export function Container({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={classes(
        'mx-auto w-full max-w-[var(--luminol-content-width)] px-[var(--luminol-page-gutter)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Section({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={classes('py-[var(--luminol-section-space)]', className)}
      {...props}
    >
      {children}
    </section>
  );
}

export function Stack({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={classes('flex flex-col gap-6', className)} {...props}>
      {children}
    </div>
  );
}

export function Card({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <article
      className={classes(
        'rounded-card border-brand-line bg-brand-surface shadow-elevated border p-6 text-start',
        className,
      )}
      {...props}
    >
      {children}
    </article>
  );
}

export function Badge({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={classes(
        'rounded-pill border-brand-gold text-brand-gold-strong inline-flex border px-3 py-1 text-xs font-semibold tracking-wide',
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={classes(
        'font-display text-brand-ink text-2xl tracking-wide',
        className,
      )}
    >
      Luminol <span className="text-brand-gold-strong">Academy</span>
    </span>
  );
}

export function RecoveryScreen({
  title,
  body,
  homeHref,
  homeLabel,
  retry,
}: {
  title: string;
  body: string;
  homeHref: string;
  homeLabel: string;
  retry?: { label: string; action: () => void };
}) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8 text-start">
      <section
        aria-labelledby="recovery-title"
        className="rounded-card border-brand-line bg-brand-surface shadow-elevated w-full max-w-xl border p-5 sm:p-8"
      >
        <p className="text-brand-gold-dark mb-3 text-sm font-semibold">
          Luminol Academy
        </p>
        <h1
          id="recovery-title"
          className="text-2xl leading-tight font-semibold break-words sm:text-3xl"
        >
          {title}
        </h1>
        <p
          className="text-brand-ink-soft mt-4 leading-relaxed"
          role={retry ? 'alert' : undefined}
        >
          {body}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {retry && (
            <Button type="button" onClick={retry.action}>
              {retry.label}
            </Button>
          )}
          <ButtonLink href={homeHref} variant={retry ? 'secondary' : 'primary'}>
            {homeLabel}
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
