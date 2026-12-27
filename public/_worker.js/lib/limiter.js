/**
 * Sliding-window limiter: `max` calls per `windowMs` for each key. Counted per running copy of the worker;
 * Cloudflare's own flood protection sits in front of it.
 */
export function limiter(max, windowMs) {
  const calls = new Map();
  return (key) => {
    const now = Date.now();
    const recent = (calls.get(key) || []).filter((time) => now - time < windowMs);
    const allowed = recent.length < max;
    if (allowed) recent.push(now);
    calls.set(key, recent);
    if (allowed && calls.size > 5000) calls.clear();
    return allowed;
  };
}
