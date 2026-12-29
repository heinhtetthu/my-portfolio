// Answers from the lists in content.json (admin: Chat answers, Small talk). They need no server, so they are
// the backup when Gemini is off or busy. Matching is by keyword, and forgives typos.
const NOT_YET = /^Not (yet|in production)/;
const FOLLOW_UP = /^\s*(more|tell me more|go on|and\??|example|why|how)\s*$/;

/** Number of edits (add, drop, change or swap a letter) between two words. 9 means "too different". */
function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = [];
  for (let i = 0; i <= a.length; i++) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      if (!i) {
        d[i][j] = j;
        continue;
      }
      const isSwap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        isSwap ? d[i - 2][j - 2] + 1 : 9,
      );
    }
  }
  return d[a.length][b.length];
}

/** Every plain word of 5+ letters used in the keyword patterns. */
function keywordsIn(patterns) {
  const words = patterns.flatMap((pattern) =>
    pattern.source.replace(/\\b|\(|\)|\?|\.|\*|\+|\[[^\]]*\]|\^|\$/g, ' ').split(/[|\s]+/),
  );
  return [...new Set(words)].filter((word) => /^[a-z]{5,}$/.test(word));
}

/** "Can Allen do this?" means "Can you do this?", which is what the keywords look for. text is in lower case. */
export const allenIsYou = (text) => text.replace(/\ballen's\b/g, 'your').replace(/\ballen\b/g, 'you');

/** Returns a picker that never gives the same option twice in a row for the same key. */
export function makePicker() {
  const last = {};
  return (key, options) => {
    if (options.length < 2) return options[0];
    let index;
    do index = Math.floor(Math.random() * options.length);
    while (index === last[key]);
    last[key] = index;
    return options[index];
  };
}

/** Returns answer(question), which gives { answer, followups }. */
export function writtenAnswers({ qa, smalltalk, openers, unknown }, pick) {
  const compile = (entries) => entries.map((entry) => ({ followups: [], ...entry, pattern: new RegExp(entry.match) }));
  const topics = compile(qa);
  const chatter = compile(smalltalk);
  const keywords = keywordsIn(topics.map((topic) => topic.pattern));
  let lastTopic = null;

  const fixTypos = (text) =>
    text.replace(/[a-z]{5,}/g, (word) => {
      if (keywords.some((keyword) => word.startsWith(keyword))) return word;
      let best = word;
      let fewest = word.length > 7 ? 3 : 2;
      for (const keyword of keywords) {
        const edits = editDistance(word, keyword);
        if (edits < fewest) {
          best = keyword;
          fewest = edits;
        }
      }
      return best;
    });

  const clean = (question) => {
    const text = question
      .toLowerCase()
      .replace(/\u2019/g, "'")
      .replace(/[^a-z0-9+#'.\- ]/g, ' ');
    const fixed = fixTypos(` ${allenIsYou(text)} `);
    return /another joke|one more joke/.test(fixed) ? ' joke ' : fixed;
  };

  /** Topics that match, best first: the more of the question their keywords cover, the better. */
  const rank = (text) =>
    topics
      .map((topic) => ({
        topic,
        score: (text.match(new RegExp(topic.pattern.source, 'g')) || []).join('').length,
      }))
      .filter(({ score }) => score)
      .sort((a, b) => b.score - a.score);

  /** Usually the best match alone. Two when they are about equal. An honest "Not yet" always comes first. */
  const choose = (ranked) => {
    const notYet = topics.find((topic) => NOT_YET.test(topic.answer) && ranked.some((r) => r.topic === topic));
    if (notYet) {
      const other = ranked.find(({ topic }) => topic !== notYet);
      return other ? [notYet, other.topic] : [notYet];
    }
    const [first, second] = ranked;
    return second && second.score >= first.score * 0.8 ? [first.topic, second.topic] : [first.topic];
  };

  return (question) => {
    const text = clean(question);

    if (lastTopic && FOLLOW_UP.test(text)) {
      const { followups } = lastTopic;
      const invite = [
        'Happy to. Pick one below, or ask me anything.',
        'Sure. Where should we dig in?',
        "Let's go deeper. Pick a thread below.",
      ];
      return {
        answer: followups.length ? pick('more', invite) : "That's the main part. Ask me anything else.",
        followups,
      };
    }

    const small = chatter.find(({ pattern }) => pattern.test(text));
    const smallAnswer = () => ({ answer: pick(small.match, small.answers), followups: small.followups });
    if (small && text.trim().split(/\s+/).length <= 9) {
      lastTopic = null;
      return smallAnswer();
    }

    const ranked = rank(text);
    if (!ranked.length) {
      if (small) return smallAnswer();
      lastTopic = null;
      return { answer: pick('unknown', unknown), followups: ['What do you do day to day?', 'Tell me a joke'] };
    }

    const chosen = choose(ranked);
    lastTopic = chosen[0];
    return {
      answer: chosen.map(({ answer }) => answer.replace(/^Yes\. /, () => `${pick('yes', openers)} `)).join('\n\n'),
      followups: lastTopic.followups,
    };
  };
}
