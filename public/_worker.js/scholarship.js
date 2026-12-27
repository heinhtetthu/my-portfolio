// Scholarship helper: the prompt side of Ask Allen's "scholarship" mode.
// To add a task: add it to TASKS here and to TASKS in public/admin/js/scholarship-options.js, with the same key.

import { clean } from './lib/text.js';

const TASKS = {
  answer:
    'Answer the scholarship question as Allen, in the first person, ready to paste into a form. Open with a direct answer, then prove it with one specific example (what the situation was, what he did, what changed). Finish by linking it to the course or his goal when that fits.',
  essay:
    'Write the essay Allen asked for, in the first person. Build it around one clear idea and one or two real stories told in detail, not a list of achievements. Open with a real moment from the notes, not a quote or a definition. End by looking ahead.',
  statement:
    'Write a personal statement or study plan in the first person. Cover, in a natural order: what led him here, what he has done, why this course and place, what he wants to do afterwards, and what others gain from it. If he asks for a study plan, cover goals, what he will study, how, and what he will do after.',
  outline:
    'Do not write the answer. Give Allen a plan he can write from himself: what the question is really testing, which of his real stories fits best and why, a short bullet structure with rough word counts, and 3 to 5 questions that will draw out details only he knows.',
  review:
    'Allen has pasted his own draft. Do not rewrite the whole thing. Say what works, then list the most important fixes in order, quoting the words you mean: does it answer the question, is there proof, is it specific, is it clear, does any claim not match the notes. Then give one next step.',
  interview:
    'Run a scholarship interview. If Allen asks to start, ask one realistic question and stop. When he answers, give short feedback (one strength, one fix, and which real example would make it stronger), then ask the next question. One question at a time.',
};

// Tasks that produce text Allen could submit as his own.
const WRITES = new Set(['answer', 'essay', 'statement']);
// Funders that ban AI-written answers. Checked on the funder's own site, 27 Dec 2026:
// https://www.chevening.org/faqs/can-i-use-ai-to-help-me-write-my-application/
const NO_AI = /chevening/i;
const LIMIT_MAX = { words: 3000, characters: 20000 };

/** Safe values from the request's `scholarship` field. earlier: what Allen already asked in this chat. */
export function readScholarship(raw, question = '', earlier = '') {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const name = clean(s.name, 120).replace(/\s+/g, ' ');
  const course = clean(s.course, 160).replace(/\s+/g, ' ');
  const unit = s.unit === 'characters' ? 'characters' : 'words';
  const n = Math.floor(Number(s.limit));
  const limit = n > 0 ? Math.min(n, LIMIT_MAX[unit]) : 0;
  // With no scholarship named, a follow-up like "now write it" still counts as the one asked about before.
  const banned = s.ownWords === true || NO_AI.test(name) || NO_AI.test(question) || (!name && NO_AI.test(earlier));
  const wanted = Object.hasOwn(TASKS, s.task) ? s.task : 'answer';
  return { name, course, unit, limit, banned, task: banned && WRITES.has(wanted) ? 'outline' : wanted };
}

/** The scholarship part of the instructions in ask-prompts.js. */
export function scholarshipPrompt(s) {
  const lines = [TASKS[s.task]];
  if (s.name) lines.push(`The scholarship: ${s.name}.`);
  if (s.course) lines.push(`The course or university: ${s.course}.`);
  if (s.limit && WRITES.has(s.task))
    lines.push(
      `Hard limit: ${s.limit} ${s.unit}${s.unit === 'characters' ? ', counting spaces' : ''}. Aim for about 90% of it and never go over.`,
    );
  else if (s.limit)
    lines.push(`The finished answer must fit in ${s.limit} ${s.unit}, so plan and comment with that in mind.`);
  if (s.banned)
    lines.push(
      'This application does not accept AI-written answers. Help Allen think, plan and improve, but do not write sentences for him to submit, even if he asks. Say so in one line if he does.',
    );
  lines.push(
    'Never invent hardship, financial need, grades, awards, dates, family details, research, modules, professors or reasons for choosing a course. If the answer needs one that is not in the notes, put a short [bracketed gap] where it goes and name it in the "Missing from my notes:" line.',
    'Allen keeps his exact grades and degree dates private. Never ask for them, list them as missing or guess them. If a form needs them, leave a [fill in yourself] gap. "One of the top students in my class" is as far as you can go.',
    'Big motives (growing his skills, his career, giving back) sound empty on their own. Back each one with something real he has already done, or leave it out. Earning more is a private reason: mention it only if he asks for it.',
    "Do not state a scholarship's rules, deadlines or eligibility as fact. If they matter, tell Allen to check the official page.",
    'If a scholarship expects him to go back home afterwards and the notes show he is planning to work abroad, point that out to him in one line. Never promise a return on his behalf.',
    'Write like a person: concrete details, varied sentences, no cliches such as "since I was a child", "passionate about" or "make the world a better place".',
  );
  return lines.join('\n- ');
}
