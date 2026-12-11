import { readBoundedBody } from '@luminol/validation/http-body';
import { isValidSignature, SIGNATURE_HEADER_NAME } from '@sanity/webhook';
import { revalidateTag } from 'next/cache';
import { responseHeaders } from '../../../../lib/public-request.server';
import { SANITY_PUBLIC_CONTENT_TAG } from '../../../../lib/sanity';

export async function POST(request: Request) {
  const headers = responseHeaders();
  const respond = (status: number) => new Response(null, { status, headers });
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) return respond(503);

  const signature = request.headers.get(SIGNATURE_HEADER_NAME);
  if (!signature) return respond(401);

  const body = await readBoundedBody(request, 64 * 1024);
  if ('status' in body) return respond(body.status);

  const valid = await isValidSignature(body.text, signature, secret).catch(
    () => false,
  );
  if (!valid) return respond(401);

  revalidateTag(SANITY_PUBLIC_CONTENT_TAG, { expire: 0 });
  return respond(204);
}
