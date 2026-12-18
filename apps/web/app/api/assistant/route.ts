import { readJsonBody } from '@luminol/validation/http-body';
import {
  responseHeaders,
  trustedClientAddress,
  validateJsonRequest,
} from '../../../lib/public-request.server';
import { consumePublicRateLimit } from '../../../lib/public-rate-limit.server';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';

import { buildAssistantSystemPrompt } from '../../../lib/assistant-knowledge.server';
import { getPublicProgrammes } from '../../../lib/sanity';
import {
  answerFromSite,
  assistantPages,
  medicalBoundary,
} from '../../../lib/assistant-offline';
import { crisisReply, looksLikeCrisis } from '../../../lib/assistant-safety';

/**
 * Luminol Assistant: answers questions about the academy from the site's
 * own facts and hands visitors over to a person. With ANTHROPIC_API_KEY set it answers with Claude;
 * otherwise, or if Claude fails, it answers from built-in site facts.
 */
export const runtime = 'nodejs';

const MAX_BODY_BYTES = 72_000;
const MODEL = process.env.LUMINOL_ASSISTANT_MODEL?.trim() || 'claude-haiku-5-5';
const requestSchema = z.object({
  locale: z.enum(['en', 'fr', 'ar']).default('en'),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(1_200),
      }),
    )
    .min(1)
    .max(16)
    .refine(
      (messages) => messages[0]?.role === 'user',
      'Must start with the visitor',
    )
    .refine(
      (messages) => messages.at(-1)?.role === 'user',
      'Must end with the visitor',
    ),
});

const unavailable: Record<'en' | 'fr' | 'ar', string> = {
  en: 'The assistant is not available right now. Please message us on WhatsApp (+213 553 14 02 93) or call reception (+213 777 07 71 97).',
  fr: 'L’assistant n’est pas disponible pour le moment. Écrivez-nous sur WhatsApp (+213 553 14 02 93) ou appelez l’accueil (+213 777 07 71 97).',
  ar: 'المساعد غير متاح حاليًا. راسلنا على واتساب ‎(+213 553 14 02 93) أو اتصل بالاستقبال ‎(+213 777 07 71 97).',
};

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY?.trim()) return null;
  client ??= new Anthropic({ maxRetries: 0, timeout: 15_000 });
  return client;
}

export async function POST(request: Request): Promise<Response> {
  const headers = responseHeaders();
  headers.set('Content-Type', 'text/plain; charset=utf-8');
  const textStream = (text: string, status = 200) =>
    new Response(text, { status, headers });

  const failure = validateJsonRequest(request);
  if (failure) return textStream(failure.error, failure.status);

  const payload = await readJsonBody(request, MAX_BODY_BYTES);
  if ('status' in payload) return textStream(payload.error, payload.status);

  const result = requestSchema.safeParse(payload.body);
  if (!result.success) return textStream('Invalid request', 400);
  const { locale, messages } = result.data;

  // Safety first: crisis messages get human contacts without the model.
  if (looksLikeCrisis(messages.at(-1)!.content)) {
    return textStream(crisisReply[locale]);
  }

  const limit = await consumePublicRateLimit(
    'assistant',
    trustedClientAddress(request),
    headers.get('X-Request-Id'),
  );
  if (limit && 'retryAfter' in limit) {
    headers.set('Retry-After', String(limit.retryAfter));
    return textStream(
      'Too many messages. Please try again in a few minutes.',
      429,
    );
  }

  const question = messages.at(-1)!.content;
  const boundary = medicalBoundary(question, locale);
  if (boundary) {
    headers.set('X-Luminol-Pages', '/consultations');
    return textStream(boundary);
  }
  headers.set('X-Luminol-Pages', assistantPages(question).join(','));
  const programmes = await getPublicProgrammes();
  const offline = () => answerFromSite(question, locale, programmes);
  const anthropic = limit ? null : getClient();
  if (!anthropic) return textStream(offline());

  const stream = anthropic.messages.stream(
    {
      model: MODEL,
      max_tokens: 1_024,
      output_config: { effort: 'low' },
      system: [
        {
          type: 'text',
          text: buildAssistantSystemPrompt(programmes),
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages,
    },
    { signal: AbortSignal.any([request.signal, AbortSignal.timeout(17_000)]) },
  );

  const encoder = new TextEncoder();
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let wrote = false;
      try {
        for await (const event of stream) {
          if (
            !cancelled &&
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            wrote = true;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (cancelled) return;
        if (final.stop_reason === 'refusal' || !wrote) {
          controller.enqueue(
            encoder.encode(wrote ? `\n\n${unavailable[locale]}` : offline()),
          );
        }
      } catch (error) {
        if (cancelled || request.signal.aborted) return;
        console.error(
          JSON.stringify({
            event: 'assistant_provider_failed',
            requestId: headers.get('X-Request-Id'),
            status:
              error instanceof Anthropic.APIError ? error.status : undefined,
          }),
        );
        controller.enqueue(
          encoder.encode(wrote ? `\n\n${unavailable[locale]}` : offline()),
        );
      } finally {
        if (!cancelled) controller.close();
      }
    },
    cancel() {
      cancelled = true;
      stream.abort();
    },
  });

  return new Response(body, { headers });
}
