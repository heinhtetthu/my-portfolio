// Turns the simple markdown in Ask Allen's answers into HTML. The text is escaped first, so it is safe to show.
import { esc } from '../../js/core/dom.js';

const LINES = [
  { pattern: /^\s*[-*•]\s+(.*)/, tag: 'li', list: 'ul' },
  { pattern: /^\s*\d+[.)]\s+(.*)/, tag: 'li', list: 'ol' },
  { pattern: /^#{1,4}\s+(.*)/, tag: 'h4' },
  { pattern: /^(.*\S.*)$/, tag: 'p' },
];

export function markdown(text) {
  const lines = esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$|[.,!?])/g, '$1<i>$2</i>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .split('\n');
  let html = '';
  let openList = '';
  for (const line of lines) {
    const kind = LINES.find(({ pattern }) => pattern.test(line));
    const list = kind?.list || '';
    if (list !== openList) {
      if (openList) html += `</${openList}>`;
      if (list) html += `<${list}>`;
      openList = list;
    }
    if (kind) html += `<${kind.tag}>${line.match(kind.pattern)[1]}</${kind.tag}>`;
  }
  return openList ? `${html}</${openList}>` : html;
}
