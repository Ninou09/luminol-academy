import { photoEntrance } from './photo-entrance';

// Specialty covers, interactive diagrams, logos and moving reels already have
// their own choreography. Ordinary editorial images (including other archive
// photos, catalogue cards, and streamed covers) share a single lightweight observer.
const dedicated = [
  '[data-academy-logo]',
  '[data-diagram]',
  '[data-home-hero]',
  '#top',
  '[data-programme-detail-region="hero"]',
  '[data-act-cover]',
  '[data-band-reveal]:not([data-band-reveal="editorial"])',
  '[data-zoom]',
  '[data-founder-photo-reveal]',
  '[data-academy-reviews]',
  '[data-documentary-home] [data-gallery-staggered]',
  '[data-flip-in]',
  'dialog',
  '[aria-hidden="true"]',
].join(', ');

// Restore the original Learning presentation on the whole framed photo:
// left/overhead/right trajectories, stagger, and replay when returning from above.
function observeArchivePresentation(main: HTMLElement) {
  const frames = Array.from(
    main.querySelectorAll<HTMLElement>('[data-gallery-staggered] figure'),
  );
  if (!frames.length) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const frame = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          frame.dataset.archivePresentation = 'arrived';
        }
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.02 },
  );
  // Reset only after a frame has moved well below the viewport. The extra
  // margin prevents the animated upward trajectory from resetting itself.
  const reset = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (
          !entry.isIntersecting &&
          entry.boundingClientRect.top >=
            (entry.rootBounds?.bottom ?? window.innerHeight)
        ) {
          (entry.target as HTMLElement).dataset.archivePresentation = 'pending';
        }
      }
    },
    { rootMargin: '0px 0px 160px 0px' },
  );
  for (const frame of frames) {
    // Deep links/restored scroll position should not hide photos already passed.
    frame.dataset.archivePresentation =
      frame.getBoundingClientRect().top < window.innerHeight * 0.94
        ? 'arrived'
        : 'pending';
    observer.observe(frame);
    reset.observe(frame);
  }
  return () => {
    observer.disconnect();
    reset.disconnect();
    for (const frame of frames) delete frame.dataset.archivePresentation;
  };
}

export function observeEditorialPhotos(pathname: string) {
  const main = document.querySelector<HTMLElement>('main');
  if (!main || !('IntersectionObserver' in window)) return;
  const home = main.hasAttribute('data-documentary-home');
  const stopArchive = home ? observeArchivePresentation(main) : undefined;
  const course = main.hasAttribute('data-programme-theme');
  const marked = new Map<HTMLImageElement, HTMLElement>();
  let index = 0;
  let scanFrame = 0;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        const image = target as HTMLImageElement;
        image.dataset.editorialPhotoArrived = '';
        observer.unobserve(image);
      }
    },
    { threshold: 0.12 },
  );

  const scan = () => {
    scanFrame = 0;
    for (const [image, frame] of marked) {
      if (main.contains(image)) continue;
      observer.unobserve(image);
      delete image.dataset.editorialPhoto;
      delete image.dataset.editorialPhotoArrived;
      if (home) delete frame.dataset.homePhotoEntrance;
      marked.delete(image);
    }
    for (const image of main.querySelectorAll<HTMLImageElement>('img')) {
      if (marked.has(image) || !image.alt.trim() || image.closest(dedicated))
        continue;
      if (
        course &&
        image.closest(
          '[data-programme-photo-reveal], [aria-labelledby="child-psychology-gallery"] figure',
        )
      )
        continue;
      const frame =
        image.closest<HTMLElement>(
          'figure, [data-media-source], [data-programme-card]',
        ) ?? image;
      // Brand icons and small avatars are not presentation photographs.
      if (frame === image && image.width > 0 && image.width < 100) continue;
      const style = photoEntrance(index++, pathname);
      image.dataset.editorialPhoto = style;
      if (home) frame.dataset.homePhotoEntrance = style;
      marked.set(image, frame);
      observer.observe(image);
    }
  };
  scan();
  // Streamed home events and catalogue filters can introduce new images after
  // hydration. Batch DOM additions into a single frame, without a scroll loop.
  const changes = new MutationObserver(() => {
    if (!scanFrame) scanFrame = requestAnimationFrame(scan);
  });
  changes.observe(main, { childList: true, subtree: true });
  return () => {
    changes.disconnect();
    stopArchive?.();
    observer.disconnect();
    cancelAnimationFrame(scanFrame);
    for (const [image, frame] of marked) {
      delete image.dataset.editorialPhoto;
      delete image.dataset.editorialPhotoArrived;
      if (home) delete frame.dataset.homePhotoEntrance;
    }
  };
}
