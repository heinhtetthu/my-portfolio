// Site worker (Cloudflare Pages advanced mode). This folder is bundled on deploy and is not served.
// It serves the static site with security headers and answers the /api routes below.
// Cloudflare settings it needs: secret GEMINI_API_KEY (optional GEMINI_MODEL for the public chat), KV binding KB.
import { ask } from './api/ask.js';
import { chat } from './api/chat.js';
import { knowledge } from './api/knowledge.js';
import { json } from './lib/http.js';
import { ADMIN_HEADERS, withSecurity } from './lib/security.js';

const ROUTES = {
  '/api/chat': chat,
  '/api/me/ask': ask,
  '/api/me/kb': knowledge,
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      const handler = Object.hasOwn(ROUTES, pathname) && ROUTES[pathname];
      if (!handler) return json({ error: 'Not found' }, 404);
      try {
        return await handler(request, env);
      } catch {
        return json({ error: 'Something went wrong.' }, 500);
      }
    }
    if (!['GET', 'HEAD'].includes(request.method))
      return withSecurity(new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } }));
    const response = await env.ASSETS.fetch(request);
    return withSecurity(response, pathname.startsWith('/admin') ? ADMIN_HEADERS : {});
  },
};
