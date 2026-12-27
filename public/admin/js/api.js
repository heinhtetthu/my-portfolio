// Calls to GitHub, where the site lives, and to this site's private routes (public/_worker.js/api).
import { repoName, session } from './session.js';

/** Fetch JSON. Throws an Error with the server's message and a `status`. */
async function request(url, { headers, ...options } = {}) {
  const response = await fetch(url, { ...options, headers: { authorization: `Bearer ${session.token}`, ...headers } });
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  throw Object.assign(new Error(data.error || data.message || response.statusText), { status: response.status });
}

/** Call the repository's GitHub API, e.g. github('/actions/runs'). */
export const github = (path, options) =>
  request(`https://api.github.com/repos/${repoName()}${path}`, {
    ...options,
    headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
  });

/** Call /api/me/<route>. With a `body` it sends JSON. */
export const privateApi = (route, { method = 'GET', body } = {}) =>
  request(`/api/me/${route}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });

export const readFile = (path) => github(`/contents/${path}?ref=${session.repo.branch}`);

/** Commit one file. `sha` is the version it replaces; leave it out for a new file. */
export const writeFile = (path, bytes, message, sha) =>
  github(`/contents/${path}`, {
    method: 'PUT',
    body: JSON.stringify({ message, content: toBase64(bytes), sha, branch: session.repo.branch }),
  });

function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export const fromBase64 = (text) =>
  new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\n/g, '')), (char) => char.charCodeAt(0)));
