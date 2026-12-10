import { isValidSignature, SIGNATURE_HEADER_NAME } from '@sanity/webhook';
import { revalidateTag } from 'next/cache';
import { SANITY_PUBLIC_CONTENT_TAG } from '../../../../lib/sanity';

export async function POST(request: Request) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const signature = request.headers.get(SIGNATURE_HEADER_NAME);
  const body = await request.text();
  if (!signature || !(await isValidSignature(body, signature, secret))) {
    return new Response(null, { status: 401 });
  }

  revalidateTag(SANITY_PUBLIC_CONTENT_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
}
