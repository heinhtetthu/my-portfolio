// Made-up conversations for practice mode. Changes to them last until the page is closed.
const HOUR = 60 * 60 * 1000;
const SAMPLES = [
  [2, 'me', 'Tell me about yourself, in 60 seconds'],
  [5, 'write', 'Draft a polite reply to a recruiter asking for my availability'],
  [27, 'coach', 'Tell me about a time you handled an angry user'],
  [80, 'tech', 'How do I reset a stuck Microsoft 365 MFA?'],
  [600, 'coach', 'Why are you leaving your current job?'],
];

export const sampleChats = new Map(
  SAMPLES.map(([hours, mode, question], i) => {
    const id = `sample-conversation-${i}`;
    const messages = [
      { me: 1, t: question },
      { t: 'This is a **sample answer** from an earlier chat.', m: mode, tn: 'friendly' },
    ];
    return [id, { id, title: question, mode, updated: Date.now() - hours * HOUR, messages }];
  }),
);
