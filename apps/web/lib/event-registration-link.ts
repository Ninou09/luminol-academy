// A registration destination is a browser navigation, not a server fetch.
// This validates its structure; CMS publication and destination ownership
// remain the responsibility of the academy.
export function safeEventRegistrationHref(value: unknown): string | undefined {
  if (
    typeof value !== 'string' ||
    value.length > 2048 ||
    !/^https:\/\//i.test(value) ||
    /[\s\\\u202a-\u202e\u2066-\u2069]/u.test(value) ||
    [...value].some(
      (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
    )
  )
    return undefined;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !host.includes('.') ||
      /^[0-9.]+$/.test(host) ||
      host.includes(':') ||
      /\.(?:localhost|local|localdomain|internal|home|lan)$/.test(host) ||
      !host
        .split('.')
        .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    )
      return undefined;
    return value;
  } catch {
    return undefined;
  }
}
