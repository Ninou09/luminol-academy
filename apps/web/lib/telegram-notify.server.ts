import 'server-only';

/**
 * Instant team alert for a new enquiry, sent to a private Telegram chat.
 * Switched on only when TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set.
 * The alert carries a reference and routing details. Contact information and
 * free-text messages stay in the protected enquiry desk.
 */
export type TelegramEnquiryAlert = {
  id: string;
  school: string;
  programmeTitle: string | null;
  locale: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function buildTelegramEnquiryText(alert: TelegramEnquiryAlert): string {
  const lines = [
    '<b>New Luminol enquiry</b>',
    `Area: ${escapeHtml(alert.school)}`,
    alert.programmeTitle
      ? `Programme: ${escapeHtml(alert.programmeTitle)}`
      : null,
    `Language: ${escapeHtml(alert.locale)}`,
    `Ref: ${escapeHtml(alert.id)}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export async function sendTelegramEnquiryAlert(
  alert: TelegramEnquiryAlert,
  fetchImpl: typeof fetch = fetch,
): Promise<'sent' | 'skipped' | 'failed'> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return 'skipped';
  try {
    const response = await fetchImpl(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: buildTelegramEnquiryText(alert),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(8_000),
      },
    );
    return response.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}
