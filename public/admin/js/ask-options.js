// The buttons on the Ask Allen screen.
// To add a mode: add it here and add its instructions to MODES in public/_worker.js/ask-prompts.js.
// Tones work the same way. The keys must match.
import { scholarshipPanel } from './views/scholarship.js';

/** icon is a name from icons.js. starters are the example questions.
 * panel (optional) draws extra controls above the chat: panel(element, { ask, setDraft }) returns { fields },
 * and fields() is sent along with each question. */
export const MODES = {
  me: {
    icon: 'me',
    name: 'Answer as me',
    help: 'Facts and quick replies, in my voice',
    starters: [
      'Tell me about yourself, in 60 seconds',
      'What are your biggest strengths?',
      'Why do you want to work in Singapore?',
      'What did you do in the office move?',
    ],
  },
  coach: {
    icon: 'coach',
    name: 'Interview coach',
    help: 'Model answer, tips and the likely follow-up',
    starters: [
      'Tell me about a time you handled an angry user',
      'How do you prioritise tickets when everything is urgent?',
      'What is your experience with Intune?',
      'Why are you leaving your current job?',
    ],
  },
  write: {
    icon: 'write',
    name: 'Write for me',
    help: 'Cover letters, essays, emails, bios',
    starters: [
      'Write a 150-word cover letter intro for an IT Support Specialist role in Dubai',
      'Write a short LinkedIn About section',
      'Draft a polite reply to a recruiter asking for my availability',
      'Write a 300-word essay on how I use AI at work',
    ],
  },
  tech: {
    icon: 'tech',
    name: 'Tech help',
    help: 'Technical questions, step by step',
    starters: [
      'How do I enrol Windows devices in Intune with Autopilot?',
      'Steps to troubleshoot a slow Wi-Fi network in an office',
      'Explain conditional access in plain English',
      'How do I reset a stuck Microsoft 365 MFA?',
    ],
  },
  scholarship: {
    icon: 'education',
    name: 'Scholarships',
    help: 'Answers, essays and interview practice',
    starters: [],
    panel: scholarshipPanel,
  },
};

export const TONES = {
  friendly: 'Friendly',
  professional: 'Professional',
  confident: 'Confident',
  warm: 'Warm',
  witty: 'Witty',
  formal: 'Formal',
  concise: 'Short and sharp',
};
