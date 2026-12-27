// Who is signed in and which repository they edit. The token stays in this browser.
const TOKEN_KEY = 'admTok';
const REPO_KEY = 'admCfg';

export const CONTENT_PATH = 'public/content.json';

export const session = {
  token: localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '',
  repo: {
    owner: 'heinhtetthu',
    repo: 'my-portfolio',
    branch: 'main',
    ...JSON.parse(localStorage.getItem(REPO_KEY) || '{}'),
  },
};

export const repoName = () => `${session.repo.owner}/${session.repo.repo}`;

export function setRepo(changes) {
  Object.assign(session.repo, changes);
  localStorage.setItem(REPO_KEY, JSON.stringify(session.repo));
}

/** Keep the token for next time (`remember`), or only until this tab closes. */
export function keepToken(remember) {
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, session.token);
}

export function forgetToken() {
  session.token = '';
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}
