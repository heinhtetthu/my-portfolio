// Made-up visits for practice mode, in the shape /api/me/insights sends.
import { addDays } from './visits.js';

const PEOPLE = [
  ['SG', 'Singapore', 'Computer', 'Chrome', 'www.linkedin.com', 'singapore'],
  ['AE', 'Dubai', 'Computer', 'Edge', '', 'dubai'],
  ['TH', 'Bangkok', 'Phone', 'Safari', 'www.linkedin.com', 'thailand'],
  ['MY', 'Kuala Lumpur', 'Computer', 'Chrome', '', 'malaysia'],
  ['MM', 'Yangon', 'Phone', 'Chrome', 'l.facebook.com', ''],
  ['SG', 'Singapore', 'Phone', 'In-app browser', 'www.linkedin.com', ''],
  ['AE', 'Abu Dhabi', 'Computer', 'Chrome', 'www.google.com', ''],
];
const ACTIONS = [[], ['open-resume'], [], ['open-resume', 'pdf-resume', 'email'], ['chat'], ['open-cover-letter'], []];

export function sampleVisits(days) {
  const today = new Date().toISOString().slice(0, 10);
  const views = Array.from({ length: Math.min(days * 2, 160) }, (_, i) => {
    const [country, city, device, browser, source, place] = PEOPLE[(i * 5) % 7];
    const day = addDays(today, -Math.floor((i * i * 7 + i * 3) % (days * 1.6)));
    const seconds = 4 + ((i * 47) % 260);
    return {
      visitor: `sample${i}`,
      day,
      at: Date.parse(day) + ((i * 37) % 600) * 60000,
      page: 'home',
      place,
      country,
      city,
      language: country === 'TH' ? 'th' : 'en',
      device,
      browser,
      source,
      tag: '',
      seconds,
      sections: {
        top: Math.ceil(seconds * 0.2),
        skills: Math.round(seconds * 0.15),
        projects: Math.round(seconds * 0.3),
        career: Math.round(seconds * 0.2),
        contact: Math.round(seconds * 0.05),
      },
      actions: ACTIONS[(i * 3) % 7],
      isHosted: false,
    };
  });
  return { days, today, since: addDays(today, -days * 2), views, isCut: false };
}
