/** Decorative generated learning reward artwork, never a currency symbol. */
export function StudentCoinIcon({ size = 32 }: { size?: number }) {
  return (
    // This small, already optimized local WebP needs no runtime image service.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="student-coin"
      src="/media/luminol-coin-v2.webp"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      decoding="async"
    />
  );
}
