// The buttons on the Ask Allen screen.
// To add a mode: add it here and add its instructions to MODES in public/_worker.js/ask-prompts.js.
// Tones work the same way. The keys must match.
import { QUESTIONS } from './scholarship-options.js';
import { scholarshipTools } from './views/scholarship.js';

/**
 * welcome and help show in an empty chat, above the ideas: groups of example questions, as { group, items }.
 * One group needs no name. An idea is asked straight away, or only filled in when the mode has `editIdeas`.
 * tools (optional) adds a mode's own controls to the question box, see views/scholarship.js.
 */
export const MODES = {
  me: {
    icon: 'me',
    name: 'Answer as me',
    welcome: 'What should I answer for you?',
    help: 'Facts and quick replies, in my voice',
    ideas: [
      {
        items: [
          'Tell me about yourself, in 60 seconds',
          'What are your biggest strengths?',
          'Why do you want to work in Singapore?',
          'What did you do in the office move?',
        ],
      },
    ],
  },
  coach: {
    icon: 'coach',
    name: 'Interview coach',
    welcome: 'Which question shall we practise?',
    help: 'Model answer, tips and the likely follow-up',
    ideas: [
      {
        items: [
          'Tell me about a time you handled an angry user',
          'How do you prioritise tickets when everything is urgent?',
          'What is your experience with Intune?',
          'Why are you leaving your current job?',
        ],
      },
    ],
  },
  write: {
    icon: 'write',
    name: 'Write for me',
    welcome: 'What should I write for you?',
    help: 'Cover letters, essays, emails, bios',
    ideas: [
      {
        items: [
          'Write a 150-word cover letter intro for an IT Support Specialist role in Dubai',
          'Write a short LinkedIn About section',
          'Draft a polite reply to a recruiter asking for my availability',
          'Write a 300-word essay on how I use AI at work',
        ],
      },
    ],
  },
  tech: {
    icon: 'tech',
    name: 'Tech help',
    welcome: 'What are we fixing?',
    help: 'Technical questions, step by step',
    ideas: [
      {
        items: [
          'How do I enrol Windows devices in Intune with Autopilot?',
          'Steps to troubleshoot a slow Wi-Fi network in an office',
          'Explain conditional access in plain English',
          'How do I reset a stuck Microsoft 365 MFA?',
        ],
      },
    ],
  },
  scholarship: {
    icon: 'education',
    name: 'Scholarships',
    welcome: 'What does the form ask?',
    help: 'Paste the question below, or start from a common one',
    ideas: QUESTIONS,
    editIdeas: true,
    tools: scholarshipTools,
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
