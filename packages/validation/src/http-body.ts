type BodyFailure = { status: 400 | 413; error: string };

export async function readBoundedBody(
  request: Request,
  maxBytes: number,
): Promise<{ text: string } | BodyFailure> {
  const tooLarge = { status: 413, error: 'Request is too large' } as const;
  const invalid = { status: 400, error: 'Invalid request' } as const;
  if (Number(request.headers.get('content-length')) > maxBytes) return tooLarge;
  if (!request.body) return invalid;

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  let bytes = 0;
  let text = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return { text: text + decoder.decode() };

      bytes += value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => undefined);
        return tooLarge;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    void reader.cancel().catch(() => undefined);
    return invalid;
  } finally {
    reader.releaseLock();
  }
}

export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<{ body: unknown } | BodyFailure> {
  const result = await readBoundedBody(request, maxBytes);
  if ('status' in result) return result;
  try {
    return { body: JSON.parse(result.text) as unknown };
  } catch {
    return { status: 400, error: 'Invalid request' };
  }
}
