// Only fixed categories may leave the process. Prisma, pg and TLS messages can
// contain connection URLs, SQL, query parameters, identifiers or hostnames.
// A P2010 wrapper is deliberately less informative than its nested SQLSTATE.
export function publicRateLimitFailure(error: unknown) {
  const object = (value: unknown): Record<string, unknown> =>
    value !== null && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {};
  const root = object(error);
  const meta = object(root.meta);
  const driver = object(meta.driverAdapterError);
  const cause = object(driver.cause);
  const codes = [
    cause.originalCode,
    cause.code,
    driver.code,
    meta.code,
    object(root.cause).code,
    root.errorCode,
    root.code,
  ];
  for (const code of codes) {
    switch (code) {
      case '42P01':
      case 'P2021':
        return 'table_missing';
      case '42703':
      case '42P10':
      case 'P2022':
        return 'schema_incompatible';
      case '28P01':
      case '28000':
      case 'P1000':
        return 'database_authentication';
      case '42501':
      case 'P1010':
        return 'database_permission';
      case '25006':
        return 'database_read_only';
      case '3D000':
      case 'P1003':
        return 'database_missing';
      case '57014':
        return 'query_cancelled';
      case '55P03':
        return 'lock_unavailable';
      case '53300':
      case 'P2024':
      case 'P2037':
        return 'connection_capacity';
      case 'P2028':
        // Transaction start, deadline, and other transaction failures share this code.
        return 'transaction_unavailable';
      case 'P1011':
      case 'CERT_HAS_EXPIRED':
      case 'ERR_TLS_CERT_ALTNAME_INVALID':
      case 'UNABLE_TO_VERIFY_LEAF_SIGNATURE':
      case 'SELF_SIGNED_CERT_IN_CHAIN':
        return 'database_tls';
      case 'P1001':
      case 'P1002':
      case 'P1017':
      case 'ECONNREFUSED':
      case 'ECONNRESET':
      case 'ETIMEDOUT':
      case 'EAI_AGAIN':
      case 'ENOTFOUND':
        return 'database_connection';
      case 'P1013':
      case 'ERR_INVALID_URL':
        return 'database_url_invalid';
    }
  }
  return root.name === 'ZodError' ? 'database_url_invalid' : 'unknown';
}
