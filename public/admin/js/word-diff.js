// Compares two texts word by word, for the publish screen.
import { h } from './ui.js';

const MAX_WORK = 160000; // above this many comparisons, just show the old text and the new one

/** lengths[i][j]: how many words before[i...] and after[j...] have in common, in order. */
function commonLengths(before, after) {
  const lengths = Array.from({ length: before.length + 1 }, () => new Uint16Array(after.length + 1));
  for (let i = before.length - 1; i >= 0; i--)
    for (let j = after.length - 1; j >= 0; j--)
      lengths[i][j] =
        before[i] === after[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
  return lengths;
}

/** Pieces in reading order: { same } or { removed, added }. */
function comparePieces(before, after) {
  const lengths = commonLengths(before, after);
  const pieces = [];
  const change = () => {
    if (!pieces.length || pieces.at(-1).same) pieces.push({ removed: '', added: '' });
    return pieces.at(-1);
  };
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    const word = before[i];
    if (i < before.length && word === after[j]) {
      // A space between two changed words joins the change, so that it reads as one phrase.
      const isGap = !word.trim() && pieces.length > 0 && !pieces.at(-1).same;
      const isNextSame = before[i + 1] === after[j + 1];
      if (isGap && !isNextSame) {
        change().removed += word;
        change().added += word;
      } else if (pieces.at(-1)?.same) pieces.at(-1).same += word;
      else pieces.push({ same: word });
      i++;
      j++;
    } else if (i >= before.length || (j < after.length && lengths[i][j + 1] > lengths[i + 1][j]))
      change().added += after[j++];
    else change().removed += before[i++];
  }
  return pieces;
}

/** Nodes that show `after`, with what was removed crossed out and what was added marked. */
export function wordDiff(before, after) {
  const [a, b] = [before, after].map((text) => text.split(/(\s+)/).filter(Boolean));
  const pieces = a.length * b.length > MAX_WORK ? [{ removed: before, added: after }] : comparePieces(a, b);
  return pieces.flatMap(({ same, removed, added }) => {
    if (same) return [same];
    const nodes = [];
    if (removed.trim()) nodes.push(h('del', {}, removed.trim()), ' ');
    if (added.trim()) nodes.push(h('ins', {}, added.trim()), ' ');
    return nodes.length ? nodes : [added];
  });
}
