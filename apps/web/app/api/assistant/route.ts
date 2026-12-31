import { readJsonBody } from '@luminol/validation/http-body';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';

import {
  responseHeaders,
  trustedClientAddress,
  validateJsonRequest,
} from '../../../lib/public-request.server';
import { consumePublicRateLimit } from '../../../lib/public-rate-limit.server';
import { buildAssistantSystemPrompt } from '../../../lib/assistant-knowledge.server';
import {
  resolveAssistantSkill,
  resolveAssistantFollowUp,
} from '../../../lib/assistant-skills';
import { getPublicProgrammes } from '../../../lib/sanity';
import { getVerifiedEventSchedule } from '../../../lib/public-events';
import {
  eventScheduleAnswer,
  isEventScheduleQuestion,
} from '../../../lib/assistant-event-schedule';
import {
  assistantPriceReply,
  assistantProviderDailyLimit,
  assistantProviderInputFitsBudget,
  hasProviderMonetaryAmount,
  isAcademyPriceQuestion,
} from '../../../lib/assistant-provider-policy';
import { reserveAssistantProviderCall } from '../../../lib/assistant-provider-quota.server';
import {
  answerFromSite,
  assistantPages,
  founderTeachingLanguageAnswer,
  medicalBoundary,
} from '../../../lib/assistant-offline';
import {
  crisisReply,
  disclosureReply,
  looksLikeCrisis,
  looksLikeSensitiveDisclosure,
  asksForInternalSecrets,
  internalSecretReply,
} from '../../../lib/assistant-safety';

/**
 * Luminol Assistant: academy facts plus general educational guidance.
 * If the provider or abuse protection is unavailable, the deterministic
 * academy fallback still works without sending visitor data to a provider.
 */
export const runtime = 'nodejs';

const MAX_BODY_BYTES = 72_000;
const CMS_TIMEOUT_MS = 2_500;
const PROVIDER_TIMEOUT_MS = 17_000;
const requestSchema = z.object({
  locale: z.enum(['en', 'fr', 'ar']).default('en'),
  allowExternalProvider: z.boolean().default(false),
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
      (messages) =>
        messages.length % 2 === 1 &&
        messages.every(
          ({ role }, index) =>
            role === (index % 2 === 0 ? 'user' : 'assistant'),
        ),
      'Messages must alternate and end on the visitor turn',
    ),
});

type AssistantRequest = z.infer<typeof requestSchema>;

function safeHistory({
  messages,
  locale,
}: AssistantRequest): AssistantRequest['messages'] {
  // Do not resend a previous crisis, personal medical disclosure or explicit
  // credential disclosure. Discard its associated assistant turn as well.
  let start = 0;
  for (let index = 0; index < messages.length - 1; index += 2) {
    const turn = messages.slice(index, index + 2);
    if (
      turn.some(
        ({ content }) =>
          looksLikeCrisis(content) ||
          looksLikeSensitiveDisclosure(content) ||
          asksForInternalSecrets(content) ||
          medicalBoundary(content, locale),
      )
    ) {
      start = index + 2;
    }
  }
  return messages.slice(start);
}

function hasUnapprovedLink(text: string): boolean {
  // Only server-selected routes may become navigation links. Reject provider
  // responses that contain URLs instead of exposing an unverified destination.
  return /(?:(?:https?|ftp):\/\/|www\.|(?:^|\s)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|dz|fr|edu|io|invalid)\b|\]\(|(?:^|\s)\/(?:[a-z][\w-]*\/)*[a-z][\w-]*(?:\b|$))/i.test(
    text,
  );
}

export async function POST(request: Request): Promise<Response> {
  const headers = responseHeaders();
  headers.set('Content-Type', 'text/plain; charset=utf-8');
  const textResponse = (text: string, status = 200) =>
    new Response(text, { status, headers });

  const replyWith = (mode: 'local' | 'provider', text: string) => {
    // Distinguishes a working provider from a graceful local HTTP 200 without
    // revealing keys, storage state, model names, or visitor content.
    headers.set('X-Luminol-Assistant-Mode', mode);
    return textResponse(text);
  };
  if (process.env.LUMINOL_ASSISTANT_DISABLED === '1') {
    return textResponse('Not found', 404);
  }

  const failure = validateJsonRequest(request);
  if (failure) return textResponse(failure.error, failure.status);

  const payload = await readJsonBody(request, MAX_BODY_BYTES);
  if ('status' in payload) return textResponse(payload.error, payload.status);

  const result = requestSchema.safeParse(payload.body);
  if (!result.success) return textResponse('Invalid request', 400);
  const { locale, messages } = result.data;
  const question = messages.at(-1)!.content;

  // Safety first: these requests do not go to CMS, rate-limit storage or AI.
  if (looksLikeCrisis(question)) {
    return replyWith('local', crisisReply[locale]);
  }
  if (looksLikeSensitiveDisclosure(question)) {
    headers.set('X-Luminol-Pages', '/contact');
    return replyWith('local', disclosureReply[locale]);
  }
  if (asksForInternalSecrets(question))
    return replyWith('local', internalSecretReply[locale]);
  const boundary = medicalBoundary(question, locale);
  if (boundary) {
    headers.set('X-Luminol-Pages', '/consultations');
    return replyWith('local', boundary);
  }

  const limit = await consumePublicRateLimit(
    'assistant',
    trustedClientAddress(request),
    headers.get('X-Request-Id'),
  );
  if (limit && 'retryAfter' in limit) {
    headers.set('Retry-After', String(limit.retryAfter));
    return textResponse(
      'Too many messages. Please try again in a few minutes.',
      429,
    );
  }

  const pages = assistantPages(question);
  if (pages.length) headers.set('X-Luminol-Pages', pages.join(','));
  // The founder’s teaching languages are an exact published fact, so the
  // answer never depends on model guessing or temporary CMS availability.
  const teachingLanguage = founderTeachingLanguageAnswer(question, locale);
  if (teachingLanguage) {
    headers.set('X-Luminol-Assistant-Skill', 'founder-teaching-language');
    return replyWith('local', teachingLanguage);
  }
  if (isEventScheduleQuestion(question)) {
    headers.set('X-Luminol-Pages', '/events,/contact');
    // No external call without a working shared rate limit. Only the public
    // event CMS is queried, never the paid model or a private student record.
    const snapshot =
      limit || request.signal.aborted
        ? null
        : await getVerifiedEventSchedule(
            new Date(),
            AbortSignal.any([
              request.signal,
              AbortSignal.timeout(CMS_TIMEOUT_MS),
            ]),
          ).catch(() => null);
    if (snapshot) headers.set('X-Luminol-Assistant-Skill', 'event-schedule');
    return replyWith('local', eventScheduleAnswer(snapshot, locale));
  }
  const directSkill = resolveAssistantSkill(question, locale);
  // The immediate previous visitor turn is the only context eligible for a
  // deterministic follow-up. Never trust a client-supplied assistant answer.
  const previous = messages.at(-3);
  const safePrevious =
    previous?.role === 'user' &&
    !looksLikeCrisis(previous.content) &&
    !looksLikeSensitiveDisclosure(previous.content) &&
    !asksForInternalSecrets(previous.content) &&
    !medicalBoundary(previous.content, locale)
      ? previous.content
      : undefined;
  const contextualSkill =
    !directSkill && safePrevious
      ? resolveAssistantFollowUp(question, safePrevious, locale)
      : null;
  const skill = directSkill ?? contextualSkill;
  if (skill) {
    headers.set('X-Luminol-Assistant-Skill', skill.id);
    headers.set('X-Luminol-Pages', skill.pages.join(','));
    return replyWith('local', skill.text);
  }
  if (isAcademyPriceQuestion(question, safePrevious)) {
    headers.set('X-Luminol-Pages', '/contact');
    return replyWith('local', assistantPriceReply[locale]);
  }
  // An unavailable guard must not cause unmetered calls to either external
  // service. The static academy guide still works without the CMS or model.
  if (limit || request.signal.aborted) {
    return replyWith('local', answerFromSite(question, locale, null));
  }
  const programmes = await getPublicProgrammes(
    AbortSignal.any([request.signal, AbortSignal.timeout(CMS_TIMEOUT_MS)]),
  ).catch(() => null);
  const offline = () => answerFromSite(question, locale, programmes);

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  // A browser choice alone is not a safety or legal approval. The provider
  // remains off until the independent server switch and finite cap are set.
  if (!result.data.allowExternalProvider || !apiKey || request.signal.aborted) {
    return replyWith('local', offline());
  }
  const dailyLimit = assistantProviderDailyLimit(process.env);
  if (dailyLimit === null) {
    if (process.env.LUMINOL_ASSISTANT_PROVIDER_ENABLED === '1') {
      console.info(
        JSON.stringify({
          event: 'assistant_provider_fallback',
          requestId: headers.get('X-Request-Id'),
          reason: 'invalid_configuration',
        }),
      );
    }
    return replyWith('local', offline());
  }
  const history = safeHistory(result.data);
  let prompt: string;
  try {
    prompt = buildAssistantSystemPrompt(programmes);
  } catch {
    console.info(
      JSON.stringify({
        event: 'assistant_provider_fallback',
        requestId: headers.get('X-Request-Id'),
        reason: 'prompt_unavailable',
      }),
    );
    return replyWith('local', offline());
  }
  if (!assistantProviderInputFitsBudget(prompt, history)) {
    console.info(
      JSON.stringify({
        event: 'assistant_provider_fallback',
        requestId: headers.get('X-Request-Id'),
        reason: 'input_budget',
      }),
    );
    return replyWith('local', offline());
  }
  const reservation = await reserveAssistantProviderCall(
    dailyLimit,
    headers.get('X-Request-Id'),
  );
  if (!reservation.allowed || request.signal.aborted) {
    if (!reservation.allowed) {
      console.info(
        JSON.stringify({
          event: 'assistant_provider_fallback',
          requestId: headers.get('X-Request-Id'),
          reason: reservation.reason,
        }),
      );
    }
    return replyWith('local', offline());
  }
  // Count every reserved attempt, including aborts, rejected outputs and
  // upstream timeouts. Never refund a call because billing may still occur.
  const startedAt = Date.now();
  try {
    const anthropic = new Anthropic({
      apiKey,
      maxRetries: 0,
      timeout: PROVIDER_TIMEOUT_MS,
    });
    const answer = await anthropic.messages.create(
      {
        model:
          process.env.LUMINOL_ASSISTANT_MODEL?.trim() || 'claude-haiku-5-5',
        max_tokens: 1_024,
        system: [
          {
            type: 'text',
            text: prompt,
            cache_control: { type: 'ephemeral' },
          },
          {
            type: 'text',
            text: `The selected interface locale is ${locale}. Reply in the visitor's language, using that locale when the language is ambiguous.`,
          },
        ],
        messages: history,
      },
      {
        signal: AbortSignal.any([
          request.signal,
          AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
        ]),
      },
    );
    const reply = answer.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('\n')
      .trim();
    // Return only a complete reply. In particular, a failed/refused or
    // truncated generation must not leave a partial answer in the chat.
    if (
      answer.stop_reason !== 'end_turn' ||
      !reply ||
      hasUnapprovedLink(reply) ||
      hasProviderMonetaryAmount(reply)
    ) {
      // Only a fixed reason, never provider-generated text.
      console.info(
        JSON.stringify({
          event: 'assistant_provider_fallback',
          requestId: headers.get('X-Request-Id'),
          reason: 'output_rejected',
          durationMs: Date.now() - startedAt,
        }),
      );
      return replyWith('local', offline());
    }
    console.info(
      JSON.stringify({
        event: 'assistant_provider_succeeded',
        requestId: headers.get('X-Request-Id'),
        durationMs: Date.now() - startedAt,
        inputTokens: answer.usage?.input_tokens,
        outputTokens: answer.usage?.output_tokens,
        cacheCreationInputTokens: answer.usage?.cache_creation_input_tokens,
        cacheReadInputTokens: answer.usage?.cache_read_input_tokens,
      }),
    );
    return replyWith('provider', reply);
  } catch (error) {
    if (!request.signal.aborted) {
      console.error(
        JSON.stringify({
          event: 'assistant_provider_failed',
          requestId: headers.get('X-Request-Id'),
          durationMs: Date.now() - startedAt,
          status:
            error instanceof Anthropic.APIError ? error.status : undefined,
        }),
      );
    }
    return replyWith('local', offline());
  }
}
