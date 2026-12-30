// Ask Allen's conversations. They are saved in Allen's own Cloudflare storage (/api/me/chats), so they are the same on
// every device. The open one is also kept in this browser, so it shows at once and survives a lost connection.
//
// A chat is { id, title, mode, updated, messages }. Its messages are { me: 1, t: text } from Allen, and
// { t: text, m: mode, tn: tone, s: scholarship } from the clone. failed marks an answer that didn't come.
import { privateApi } from './api.js';
import { sampleChats } from './chats-sample.js';
import { session } from './session.js';

const OPEN_KEY = 'askChat';
const OLD_KEY = 'askHist'; // where the one conversation was kept before there was a history
const TITLE_LENGTH = 70;
const MAX_SIZE = 300000; // characters. The oldest messages go when a chat gets longer

const emptyChat = () => ({ id: crypto.randomUUID(), title: '', mode: '', updated: 0, messages: [] });

let open = readOpen();
let list = []; // { id, title, mode, updated }, newest first
/** Chats used since the page opened, by id: an answer may still be on its way, or a save may have failed. */
const recent = new Map([[open.id, open]]);
const deleted = new Set();
let problem = ''; // why the history can't be shown or saved
let onChange = () => {};

function readOpen() {
  try {
    const chat = JSON.parse(localStorage.getItem(OPEN_KEY));
    if (chat?.id) return chat;
    const messages = JSON.parse(localStorage.getItem(OLD_KEY)) || [];
    if (!messages.length) return emptyChat();
    const { m: mode = 'me' } = messages.findLast((message) => message.m) || {};
    return { ...emptyChat(), title: titleFrom(messages), mode, updated: Date.now(), messages, isUnsaved: true };
  } catch {
    return emptyChat();
  }
}

export function titleFrom(messages) {
  const text = (messages.find((message) => message.me)?.t || 'Chat').replace(/\s+/g, ' ').trim();
  if (text.length <= TITLE_LENGTH) return text;
  return `${text.slice(0, TITLE_LENGTH).replace(/\s\S*$/, '')}…`;
}

export const openChat = () => open;
export const savedChats = () => list;
export const historyProblem = () => problem;
/** handler() runs when the list or the open chat changed in the background. */
export const watchChats = (handler) => (onChange = handler);

function keepOpen() {
  if (session.isPractice) return;
  localStorage.setItem(OPEN_KEY, JSON.stringify(open));
  localStorage.removeItem(OLD_KEY);
}

const summary = ({ id, title, mode, updated }) => ({ id, title, mode, updated });
function putInList(chat) {
  list = [summary(chat), ...list.filter(({ id }) => id !== chat.id)].sort((a, b) => b.updated - a.updated);
}

async function send(chat) {
  putInList(chat);
  if (session.isPractice) {
    sampleChats.set(chat.id, structuredClone(chat));
    return;
  }
  const { isUnsaved, ...body } = chat;
  try {
    await privateApi('chats', { method: 'PUT', body });
    delete chat.isUnsaved;
    problem = '';
  } catch (e) {
    chat.isUnsaved = true; // tried again the next time the history loads
    problem = `This chat is only on this device for now: ${e.message}`;
  }
  if (chat === open) keepOpen();
  onChange();
}

/** Change a chat's messages and save it. It may no longer be the open one, when an answer comes late. */
export function setMessages(chat, messages) {
  const isOwnTitle = chat.title && chat.title !== titleFrom(chat.messages);
  chat.messages = messages;
  while (chat.messages.length > 2 && JSON.stringify(chat.messages).length > MAX_SIZE)
    chat.messages = chat.messages.slice(2);
  if (!isOwnTitle && messages.length) chat.title = titleFrom(messages);
  chat.updated = Math.max(Date.now(), chat.updated + 1); // this device's clock may be behind
  recent.set(chat.id, chat);
  if (messages.length && !deleted.has(chat.id)) putInList(chat);
  if (chat === open) keepOpen();
}

/** Save it to the history. Not while a question waits for its answer. */
export async function saveChat(chat) {
  if (chat.messages.length && !deleted.has(chat.id)) await send(chat);
}

export function startChat() {
  open = emptyChat();
  keepOpen();
}

/** Open an earlier chat. */
export async function switchChat(id) {
  if (id === open.id) return;
  open = await newestChat(id);
  recent.set(id, open);
  keepOpen();
}

export async function renameChat(id, title) {
  const chat = await newestChat(id);
  chat.title = title;
  await send(chat);
}

const fetchChat = (id) =>
  session.isPractice ? Promise.resolve(structuredClone(sampleChats.get(id))) : privateApi(`chats?id=${id}`);

/** The chat as used here, unless it went on on another device. */
async function newestChat(id) {
  const inUse = recent.get(id);
  const saved = list.find((chat) => chat.id === id);
  return inUse && inUse.updated >= (saved?.updated ?? 0) ? inUse : fetchChat(id);
}

/** Delete a chat. Returns a function that brings it back. */
export async function deleteChat(id) {
  const chat = await newestChat(id);
  if (session.isPractice) sampleChats.delete(id);
  else await privateApi(`chats?id=${id}`, { method: 'DELETE' });
  deleted.add(id);
  list = list.filter((other) => other.id !== id);
  if (id === open.id) startChat();
  return () => {
    deleted.delete(id);
    return send(chat);
  };
}

/** Load the list, and the open chat when it went on on another device. canReplace() is false while it is in use. */
export async function loadChats(canReplace) {
  if (session.isPractice) {
    list = [...sampleChats.values()].map(summary).sort((a, b) => b.updated - a.updated);
    onChange();
    return;
  }
  try {
    for (const chat of recent.values()) if (chat.isUnsaved) await saveChat(chat);
    ({ chats: list } = await privateApi('chats'));
    if (![...recent.values()].some((chat) => chat.isUnsaved)) problem = '';
    const saved = list.find(({ id }) => id === open.id);
    if (saved?.updated > open.updated && canReplace()) {
      const newer = await fetchChat(open.id);
      if (newer.id === open.id && canReplace()) {
        open = newer;
        recent.set(open.id, open);
        keepOpen();
      }
    }
  } catch (e) {
    problem = e.status === 401 ? 'Sign in again to see your history.' : `Couldn't load your history: ${e.message}`;
  }
  onChange();
}
