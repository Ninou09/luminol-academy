import { describe, expect, it } from 'vitest';
import { readPublicSubmissionReceipt } from './public-submission-feedback';

describe('public submission receipt', () => {
  for (const flag of ['submitted', 'subscribed'] as const) {
    it.each([true, false, 'true', 'false', 1, null])(
      `confirms ${flag} only for a boolean true (value %s)`,
      async (value) => {
        expect(
          (
            await readPublicSubmissionReceipt(
              Response.json({ [flag]: value }),
              flag,
            )
          ).confirmed,
        ).toBe(value === true);
      },
    );
    it(`rejects malformed, contradictory or unsuccessful ${flag} responses`, async () => {
      for (const response of [
        new Response('<html>gateway</html>', { status: 200 }),
        Response.json(null),
        Response.json([{ [flag]: true }]),
        Response.json({ [flag]: true, error: 'failed' }),
        Response.json({ [flag]: true, code: 'unavailable' }),
        Response.json({ [flag]: true }, { status: 503 }),
      ]) {
        expect(
          (await readPublicSubmissionReceipt(response, flag)).confirmed,
        ).toBe(false);
      }
    });
  }
  it('preserves a specific error code without treating it as confirmation', async () => {
    expect(
      await readPublicSubmissionReceipt(
        Response.json({ code: 'programme_retired' }, { status: 410 }),
        'submitted',
      ),
    ).toEqual({ confirmed: false, code: 'programme_retired' });
  });
});
