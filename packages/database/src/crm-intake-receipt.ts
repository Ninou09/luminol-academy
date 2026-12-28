const MAX_RECEIPT_BYTES = 2048;

/** Invalid or oversized complete receipts require review. Reader failures
 * propagate because a lost transport response may be safely replayed.
 */
type IntakeReceiptBody =
  | { kind: 'body'; value: unknown }
  | { kind: 'invalid' };

export async function readCrmIntakeReceipt(
  response: Response,
): Promise<IntakeReceiptBody> {
  const invalid = { kind: 'invalid' } as const;
  const length = response.headers.get('content-length');
  if (
    length !== null &&
    (!/^\d+$/.test(length) || Number(length) > MAX_RECEIPT_BYTES)
  ) {
    void response.body?.cancel().catch(() => undefined);
    return invalid;
  }
  if (!response.body) return invalid;
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let raw = '';
  let received = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > MAX_RECEIPT_BYTES) return invalid;
      try {
        raw += decoder.decode(value, { stream: true });
      } catch {
        return invalid;
      }
    }
    try {
      raw += decoder.decode();
      return { kind: 'body', value: JSON.parse(raw) as unknown };
    } catch (error) {
      // Preserve the established retry classification for malformed JSON.
      if (error instanceof SyntaxError) throw error;
      return invalid;
    }
  } finally {
    void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
