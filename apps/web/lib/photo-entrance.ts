export type PhotoEntrance = 'aperture' | 'lift' | 'depth' | 'glide';

/** Stable editorial sequence. Each photo gets a different neighboring effect;
 * no random changes on hydration, locale switch, or re-render. */
const styles: readonly PhotoEntrance[] = ['aperture', 'lift', 'depth', 'glide'];

export function photoEntrance(index: number, context = ''): PhotoEntrance {
  // Locale must not change the visual identity for the same route.
  const key = context.replace(/^\/(ar|en|fr)(?=\/|$)/, '');
  const seed = [...key].reduce(
    (sum, char) => (sum + char.charCodeAt(0)) % styles.length,
    0,
  );
  return styles[(Math.max(0, Math.trunc(index)) + seed) % styles.length]!;
}
