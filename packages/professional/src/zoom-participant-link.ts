const MAX_PARTICIPANT_URL_LENGTH = 2048;
export const ZOOM_PARTICIPANT_JOIN_EARLY_MINUTES = 15;

/** Explicitly opt in only after additive database migration and staff setup. */
export function isZoomParticipantLinksEnabled(
  environment: Record<string, string | undefined>,
): boolean {
  return environment.LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED === '1';
}

/** Latest allowed start at click time, including the early-entry allowance. */
export function zoomParticipantJoinWindowEnd(now: Date): Date {
  return new Date(now.getTime() + ZOOM_PARTICIPANT_JOIN_EARLY_MINUTES * 60_000);
}

/**
 * Conservative participant-only contract for direct HTTPS /j/ links.
 * Reject every other URL path, destination, parameter, credential and token,
 * including organizer start links. Return canonical text without raw input.
 */
export function normalizeZoomParticipantUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const input = value.trim();
  if (
    input.length === 0 ||
    input.length > MAX_PARTICIPANT_URL_LENGTH ||
    !input.startsWith('https://') ||
    /[\s\\]/u.test(input) ||
    [...input].some(
      (character) =>
        character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
    )
  ) {
    return null;
  }

  try {
    const url = new URL(input);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      input.includes('#') ||
      !/^(?:[a-z0-9-]+\.)*zoom\.us$/u.test(url.hostname) ||
      !/^\/j\/[0-9]{9,11}$/u.test(url.pathname)
    ) {
      return null;
    }
    const parameters = [...url.searchParams.entries()];
    if (parameters.length === 0)
      return `https://${url.hostname}${url.pathname}`;
    if (parameters.length !== 1 || parameters[0]?.[0] !== 'pwd') return null;
    const password = parameters[0][1];
    if (!/^[A-Za-z0-9._~+/=-]{1,512}$/u.test(password)) return null;
    return `https://${url.hostname}${url.pathname}?pwd=${encodeURIComponent(password)}`;
  } catch {
    return null;
  }
}
