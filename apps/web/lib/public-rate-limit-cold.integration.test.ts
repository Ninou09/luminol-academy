import { createHmac, randomUUID } from 'node:crypto';
import { connect, createServer, type Socket } from 'node:net';
import { once } from 'node:events';
import { db } from '@luminol/database';
import { expect, test, vi } from 'vitest';
import { consumePublicRateLimit } from './public-rate-limit.server';

// A delay is introduced only on a disposable, loopback TEST_DATABASE_URL.
// TLS-enabled and remote DSNs are never redirected through this test proxy.
function localTestDatabase() {
  try {
    const url = new URL(process.env.TEST_DATABASE_URL || '');
    return ['localhost', '127.0.0.1'].includes(url.hostname) &&
      ['postgresql:', 'postgres:'].includes(url.protocol) &&
      [null, 'disable'].includes(url.searchParams.get('sslmode'))
      ? url
      : null;
  } catch {
    return null;
  }
}
const origin = localTestDatabase();

test.skipIf(!origin)(
  'a cold connection taking 800ms can acquire the limiter and persist its first bucket',
  async () => {
    if (!origin) throw new Error('Loopback test database required');
    const peers = new Set<Socket>();
    const proxy = createServer((client) => {
      peers.add(client);
      client.on('error', () => client.destroy());
      const timer = setTimeout(() => {
        const upstream = connect(Number(origin.port || 5432), origin.hostname);
        peers.add(upstream);
        upstream.on('error', () => client.destroy());
        upstream.on('close', () => {
          peers.delete(upstream);
          client.destroy();
        });
        client.on('close', () => upstream.destroy());
        client.pipe(upstream);
        upstream.pipe(client);
      }, 800);
      client.on('close', () => {
        clearTimeout(timer);
        peers.delete(client);
      });
    });
    proxy.listen(0, '127.0.0.1');
    await once(proxy, 'listening');
    const listening = proxy.address();
    if (!listening || typeof listening === 'string')
      throw new Error('Missing local port');
    const endpoint = new URL(origin);
    endpoint.hostname = '127.0.0.1';
    endpoint.port = String(listening.port);
    vi.stubEnv('DATABASE_URL', endpoint.href);
    vi.stubEnv('VERCEL', '1');
    const secret = randomUUID();
    vi.stubEnv('PUBLIC_API_RATE_LIMIT_SECRET', secret);
    const ip = '192.0.2.17';
    const key = `public:assistant:${createHmac('sha256', secret).update(ip).digest('hex')}`;
    try {
      expect(await consumePublicRateLimit('assistant', ip, null)).toBeNull();
      expect(
        await db.rateLimitBucket.findUniqueOrThrow({ where: { key } }),
      ).toMatchObject({ count: 1 });
    } finally {
      try {
        await db.rateLimitBucket.deleteMany({ where: { key } });
      } finally {
        try {
          await db.$disconnect();
        } finally {
          vi.unstubAllEnvs();
          for (const peer of peers) peer.destroy();
          await new Promise<void>((resolve) => proxy.close(() => resolve()));
        }
      }
    }
  },
);
