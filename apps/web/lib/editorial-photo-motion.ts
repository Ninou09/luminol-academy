import { photoEntrance } from './photo-entrance';

// Specialty covers, interactive diagrams, logos and moving reels already have
// their own choreography. Ordinary editorial images (including archive photos,
// catalogue cards, and streamed covers) share a single lightweight observer.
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
  '[data-flip-in]',
  'dialog',
  '[aria-hidden="true"]',
].join(', ');

export function observeEditorialPhotos(pathname: string) {
  const main = document.querySelector<HTMLElement>('main');
  if (!main || !('IntersectionObserver' in window)) return;
  const home = main.hasAttribute('data-documentary-home');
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
    observer.disconnect();
    cancelAnimationFrame(scanFrame);
    for (const [image, frame] of marked) {
      delete image.dataset.editorialPhoto;
      delete image.dataset.editorialPhotoArrived;
      if (home) delete frame.dataset.homePhotoEntrance;
    }
  };
}
