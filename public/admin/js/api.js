// Calls to GitHub, where the site lives, and to this site's private routes (public/_worker.js/api).
import { repoName, session } from './session.js';

/** Fetch JSON. Throws an Error with the server's message and a `status`. */
async function request(url, { headers, ...options } = {}) {
  if (session.isPractice) throw new Error('this is switched off in practice mode');
  const response = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: { authorization: `Bearer ${session.token}`, ...headers },
  });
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

export const readFile = (path, version = session.repo.branch) =>
  github(`/contents/${path}?ref=${encodeURIComponent(version)}`);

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

/** The last commits that changed a file, newest first: { version, date, message }. */
export async function fileHistory(path, count) {
  const commits = await github(`/commits?path=${path}&sha=${session.repo.branch}&per_page=${count}`);
  return commits.map(({ sha, commit }) => ({
    version: sha,
    date: commit.committer.date,
    message: commit.message.split('\n')[0],
  }));
}

/** The latest deploy, or the one for `commit`: { isDone, isOk, url, date }. null when there is none to see. */
export async function deployStatus(commit) {
  try {
    const { workflow_runs: runs } = await github(`/actions/runs?per_page=1${commit ? `&head_sha=${commit}` : ''}`);
    if (!runs.length) return null;
    const [run] = runs;
    return {
      isDone: run.status === 'completed',
      isOk: run.conclusion === 'success',
      url: run.html_url,
      date: run.updated_at,
    };
  } catch {
    return null;
  }
}
