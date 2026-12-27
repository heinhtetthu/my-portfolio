// What the scholarship helper in Ask Allen lists. Its instructions are in public/_worker.js/scholarship.js.
// To add a task: add it to TASKS in both files, with the same key.

/** writes: it produces text to submit, so it is off for funders that ban AI-written answers. */
export const TASKS = {
  answer: { label: 'Answer a question', hint: 'Paste the question from the form', writes: true },
  essay: { label: 'Write an essay', hint: 'Paste the essay topic', writes: true },
  statement: { label: 'Personal statement', hint: 'Say what it is for, or paste the instructions', writes: true },
  outline: { label: 'Plan it with me', hint: 'Paste the question, and I will plan it with you' },
  review: { label: 'Check my draft', hint: 'Paste the question and your draft' },
  interview: { label: 'Practise interview', hint: 'Start the interview, or paste a question to practise' },
};

/** Funders that ban AI-written answers. Keep it the same as NO_AI in the server file, which has the last word. */
export const NO_AI = /chevening/i;

/** Common questions, by group. task: also switches to that task. */
export const QUESTIONS = [
  {
    group: 'About you',
    items: [
      'Tell us about yourself.',
      'Who has influenced you the most, and how?',
      'Which three words describe you best?',
      'Is there anything else you would like the panel to know?',
    ],
  },
  {
    group: 'What',
    items: [
      'What are your short-term and long-term career goals?',
      'What is your greatest achievement so far?',
      'What are your strengths and weaknesses?',
      'What is the biggest challenge you have overcome?',
      'What does leadership mean to you?',
      'What problem in your community or country do you want to help solve?',
      'What have you learned from a failure or setback?',
      'What will you bring to our scholar community?',
    ],
  },
  {
    group: 'Why',
    items: [
      'Why do you deserve this scholarship?',
      'Why did you choose this course?',
      'Why did you choose this university?',
      'Why do you want to study in this country?',
      'Why do you need this scholarship?',
      'Why is now the right time for you to study?',
      'Why should we choose you over other candidates?',
    ],
  },
  {
    group: 'How',
    items: [
      'How will this scholarship help you reach your goals?',
      'How will you use what you learn after you graduate?',
      'How have you shown leadership and influenced others?',
      'How do you build and use professional relationships?',
      'How have you helped your community?',
      'How have you contributed to solving a challenge or bringing in a change at work?',
      'How does your work experience prepare you for this course?',
      'How will you handle living and studying in a new country?',
    ],
  },
  {
    group: 'Where',
    items: [
      'Where do you see yourself in five years?',
      'Where do you see yourself in ten years?',
      'Where do you plan to live and work after your studies?',
      'Where else have you applied, and why?',
      'Where have you studied or worked abroad, and what did you learn there?',
    ],
  },
  {
    group: 'When',
    items: [
      'When did you decide on this field?',
      'When did you have to lead a team through something difficult?',
      'When did you work with people from a different culture?',
      'When did you have to make a decision without all the information?',
      'When did you change your mind about something important?',
    ],
  },
  {
    group: 'Longer pieces',
    task: 'statement',
    items: [
      'Write my personal statement for this scholarship.',
      'Write my study plan: goals, what I will study and how, and what I will do after.',
      'Write a motivation letter for this scholarship.',
      'Write a short bio for a scholarship application.',
    ],
  },
];
