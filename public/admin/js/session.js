// Who is signed in and which repository they edit. The token stays in this browser.
const TOKEN_KEY = 'admTok'; // index.html looks for it too
const REPO_KEY = 'admCfg';
const OWN_DEVICE_KEY = 'ownDevice'; // js/core/visit-counter.js doesn't count visits from here

export const CONTENT_PATH = 'public/content.json';

/** Off the live site, the admin can be tried without signing in. Then nothing is ever sent to GitHub. */
export const canPractise = location.hostname !== 'heinhtetthu.pages.dev';

export const session = {
  isPractice: false,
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
  localStorage.setItem(OWN_DEVICE_KEY, 1);
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, session.token);
}

export function forgetToken() {
  session.token = '';
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}
