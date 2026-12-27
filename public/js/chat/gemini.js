// Asks Gemini through our own worker (public/_worker.js/api/chat.js).
const TIMEOUT = 20000;
const SWITCHED_OFF = [404, 405, 503];

/** Returns ask(question, history), which gives { answer, followups }, or null when there is no answer. */
export function geminiChat(place) {
  let isOff = false;
  return async (question, history) => {
    if (isOff) return null;
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ q: question, history: history.slice(-8), place: place.slug || '' }),
        signal: AbortSignal.timeout(TIMEOUT),
      });
      if (SWITCHED_OFF.includes(response.status)) isOff = true;
      if (!response.ok) return null;
      const reply = await response.json();
      return reply.answer ? reply : null;
    } catch {
      return null;
    }
  };
}
