/**
 * Turn raw SDK / network failures into something the user can act on.
 * The original error still goes to the console — this string is display-only.
 */
export function toFriendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  const raw = message.toLowerCase();

  if (
    raw.includes('api key') ||
    raw.includes('api_key') ||
    raw.includes('unauthenticated') ||
    raw.includes('permission_denied')
  ) {
    return 'No valid API key. Put API_KEY=... in .env, then restart the dev server.';
  }
  if (raw.includes('resource_exhausted') || raw.includes('quota') || raw.includes('429')) {
    return 'The oracle is out of quota for now. Wait a bit and try again.';
  }
  if (raw.includes('fetch failed') || raw.includes('failed to fetch') || raw.includes('network error')) {
    return 'Could not reach Gemini. Check your network connection or proxy.';
  }
  if (raw.includes('not found') || raw.includes('not_found') || raw.includes('not supported')) {
    return 'That model is unavailable — it may have been retired. Check the model constants in services/geminiService.ts.';
  }
  if (raw.includes('safety') || raw.includes('blocked')) {
    return 'The photo was blocked by safety filters. Try a clearer, well-lit photo.';
  }
  if (raw.includes('timeout') || raw.includes('aborted')) {
    return 'The request timed out. This happens on slow connections — try again.';
  }
  if (error instanceof SyntaxError || raw.includes('json')) {
    return 'The oracle returned malformed JSON. Retrying usually fixes it.';
  }

  return message ? `Something went wrong: ${message}` : 'Something went wrong. Please try again.';
}
