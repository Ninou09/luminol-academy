import { getSafeResourceUrl } from './lesson-resource-url';

/** The same transport rule applies on write and on both learner/reviewer reads.
 * A valid URL does not establish that the linked document is safe or private.
 */
export function getSafeProjectArtifactHref(value: string | null) {
  if (!value || /\s/.test(value)) return null;
  return getSafeResourceUrl(value);
}
