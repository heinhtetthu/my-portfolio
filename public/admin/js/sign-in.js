// The sign-in page. Allen's GitHub token is the only key, and it stays in this browser.
import { $ } from '../../js/core/dom.js';
import { canPractise, forgetToken, keepToken, repoName, session, setRepo } from './session.js';
import { isDirty, loadContent } from './store.js';
import { confirmBox } from './ui.js';

const REPO_INPUTS = { owner: '#cfgOwner', repo: '#cfgRepo', branch: '#cfgBranch' };
let onSignedIn;

/** The signs in index.html and frame.css that the admin is still loading. */
const stopOpening = () => delete document.documentElement.dataset.opening;

function showSignIn(message = '') {
  stopOpening();
  $('#app').hidden = true;
  $('#login').hidden = false;
  $('#repoName').textContent = repoName();
  $('#loginErr').textContent = message;
  $('#practise').hidden = !canPractise;
  for (const [key, input] of Object.entries(REPO_INPUTS)) $(input).value = session.repo[key];
}

function problemText({ status, message }) {
  if (status === 401) return "GitHub didn't accept that token. Check it, or make a new one.";
  if (status === 404) return `That token can't open ${repoName()}. Give it access to that repository.`;
  return `Couldn't connect: ${message}`;
}

/** Load the site and open the admin. */
async function enter() {
  const hasDraft = await loadContent();
  stopOpening();
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#practiceNote').hidden = !session.isPractice;
  onSignedIn(hasDraft);
}

async function signIn() {
  const typedToken = $('#tok').value.trim();
  session.token = typedToken || session.token;
  if (!session.token) return;
  const typed = Object.entries(REPO_INPUTS).map(([key, input]) => [key, $(input).value.trim()]);
  setRepo(Object.fromEntries(typed.filter(([, value]) => value)));
  $('#loginErr').textContent = '';
  $('#loginBtn').disabled = true;
  try {
    await enter();
    if (typedToken) keepToken($('#remember').checked);
  } catch (e) {
    if (e.status === 401) forgetToken();
    showSignIn(problemText(e));
  } finally {
    $('#loginBtn').disabled = false;
  }
}

function practise() {
  session.isPractice = true;
  return enter();
}

export async function signOut() {
  const question = 'They stay on this device, and come back the next time you sign in here.';
  if (isDirty() && !(await confirmBox('Sign out with changes not published?', question, 'Sign out'))) return;
  forgetToken();
  session.isPractice = false;
  $('#tok').value = '';
  showSignIn();
}

/** onSignedIn(hasDraft) runs each time the site is loaded. */
export function startSignIn(handleSignedIn) {
  onSignedIn = handleSignedIn;
  $('#practise').onclick = practise;
  $('#loginF').onsubmit = (e) => {
    e.preventDefault();
    signIn();
  };
  if (canPractise && new URLSearchParams(location.search).has('practice')) practise();
  else if (session.token) signIn();
  else showSignIn();
}
