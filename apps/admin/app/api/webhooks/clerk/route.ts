import { readBoundedBody } from '@luminol/validation/http-body';
import { synchronizeClerkUser, verifyClerkWebhook } from '@luminol/auth';
import { randomUUID } from 'node:crypto';

export async function POST(request: Request): Promise<Response> {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Request-Id': randomUUID(),
  };
  const json = (body: Record<string, unknown>, status: number) =>
    Response.json(body, { status, headers });

  const id = request.headers.get('svix-id');
  const timestamp = request.headers.get('svix-timestamp');
  const signature = request.headers.get('svix-signature');
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) return json({ error: 'Webhook temporarily unavailable' }, 503);
  if (!id || !timestamp || !signature) {
    return json({ error: 'Invalid webhook headers' }, 400);
  }

  const body = await readBoundedBody(request, 128 * 1024);
  if ('status' in body) return json({ error: body.error }, body.status);

  let event;
  try {
    event = verifyClerkWebhook(body.text, { id, timestamp, signature }, secret);
  } catch {
    return json({ error: 'Invalid webhook' }, 400);
  }
  try {
    await synchronizeClerkUser(event);
    return json({ received: true }, 200);
  } catch {
    console.error(
      JSON.stringify({
        event: 'clerk_webhook_sync_failed',
        requestId: headers['X-Request-Id'],
      }),
    );
    return json({ error: 'Synchronization failed' }, 500);
  }
}
