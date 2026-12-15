export const FRIENDLY_AI_BUSY_MESSAGE =
  'Hệ thống AI đang bận, vui lòng đợi vài giây rồi thử lại nhé!';

export function normalizeClientAiErrorMessage(
  rawError: unknown,
  status?: number,
  fallbackMessage: string = FRIENDLY_AI_BUSY_MESSAGE
): string {
  if (status && [429, 500, 502, 503, 504].includes(status)) {
    return fallbackMessage;
  }

  const msg =
    typeof rawError === 'string'
      ? rawError.trim()
      : rawError instanceof Error
        ? rawError.message.trim()
        : '';

  if (!msg) return fallbackMessage;

  const lower = msg.toLowerCase();
  if (
    msg.startsWith('{') ||
    msg.startsWith('[') ||
    msg.startsWith('<') ||
    lower.includes('"error"') ||
    lower.includes('"status":') ||
    lower.includes('503') ||
    lower.includes('429') ||
    lower.includes('unavailable') ||
    lower.includes('resource_exhausted') ||
    lower.includes('deadline_exceeded') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('rate limit') ||
    lower.includes('googleapis') ||
    lower.includes('generatecontent') ||
    lower.includes('syntaxerror') ||
    lower.includes('unexpected token') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed')
  ) {
    return fallbackMessage;
  }

  return msg;
}
