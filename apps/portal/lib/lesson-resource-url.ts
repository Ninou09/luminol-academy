/** Legacy resource links must use HTTPS and never include URL credentials.
 * This only validates transport syntax; it does not establish that the remote
 * file is private or revoke a link that was already shared.
 */
export function getSafeResourceUrl(value: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}
