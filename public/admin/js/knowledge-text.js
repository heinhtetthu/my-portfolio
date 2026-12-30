// The knowledge base is one text: "## " starts a topic and "- " a fact. This turns it into topics and back.

const TOPIC = /^##\s+(.+)$/;
const FACT = /^[-*]\s+(.*)$/;

/** Returns { intro, topics: [{ title, facts }] }. Every other line of a topic is kept as a fact of its own. */
export function readTopics(text) {
  const intro = [];
  const topics = [];
  for (const line of text.split('\n')) {
    const title = line.match(TOPIC)?.[1].trim();
    if (title) topics.push({ title, facts: [] });
    else if (!topics.length) intro.push(line);
    else if (line.trim()) topics.at(-1).facts.push((line.match(FACT)?.[1] ?? line).trim());
  }
  return { intro: intro.join('\n').trim(), topics };
}

export const writeTopics = ({ intro, topics }) =>
  [intro, ...topics.map(({ title, facts }) => [`## ${title}`, ...facts.map((fact) => `- ${fact}`)].join('\n'))]
    .filter(Boolean)
    .join('\n\n') + '\n';

/** A fact is one line, and can't look like the start of a topic. */
export const oneLine = (text) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/^\s*(?:[-*#]+\s+)+/, '')
    .trim();

/**
 * Facts that "Teach it a fact" or another device added to the saved text since it was loaded here.
 * Returns `mine` with them put in, so saving it doesn't lose them.
 */
export function withNewFacts(mine, loaded, saved) {
  let hasNew = false;
  const known = new Set([loaded, mine].flatMap((text) => readTopics(text).topics.flatMap(({ facts }) => facts)));
  const base = readTopics(mine);
  for (const { title, facts } of readTopics(saved).topics) {
    const added = facts.filter((fact) => !known.has(fact));
    if (!added.length) continue;
    hasNew = true;
    const topic = base.topics.find((other) => other.title === title);
    if (topic) topic.facts.push(...added);
    else base.topics.push({ title, facts: added });
  }
  return hasNew ? writeTopics(base) : mine;
}

/** { date, label, text } of a fact: "(2026-12-27) Phone: +95..." has all three. */
export function partsOf(fact) {
  const [, date = '', rest] = fact.match(/^(?:\((\d{4}-\d{2}-\d{2})\)\s*)?(.*)$/s);
  const [, label = '', text] = rest.match(/^(?:([^:.,;()]{2,42}):\s+)?(.*)$/s);
  return { date, label, text };
}
