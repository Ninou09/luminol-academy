import { responseHeaders } from '../../../lib/public-request.server';

export function GET(): Response {
  return Response.json({ status: 'ok' }, { headers: responseHeaders() });
}
