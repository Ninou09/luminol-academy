import { describe, expect, it } from 'vitest';
import { publicRateLimitFailure } from './public-rate-limit-failure';

describe('public rate-limit diagnostics', () => {
  it.each([
    [{ code: 'P2010', meta: { code: '42P01' } }, 'table_missing'],
    [
      {
        code: 'P2010',
        meta: { driverAdapterError: { cause: { originalCode: '42501' } } },
      },
      'database_permission',
    ],
    [{ code: 'P2010', meta: { code: '25006' } }, 'database_read_only'],
    [{ code: 'P2022' }, 'schema_incompatible'],
    [{ code: 'P2028' }, 'transaction_unavailable'],
    [{ cause: { code: 'ECONNREFUSED' } }, 'database_connection'],
    [{ errorCode: 'P1000' }, 'database_authentication'],
    [{ code: 'P1011' }, 'database_tls'],
    [{ name: 'ZodError' }, 'database_url_invalid'],
    [{ code: 'SENSITIVE_VALUE', message: 'A secret is here' }, 'unknown'],
    [null, 'unknown'],
  ])('emits only an allow-listed category for %j', (error, expected) => {
    expect(publicRateLimitFailure(error)).toBe(expected);
  });
});
