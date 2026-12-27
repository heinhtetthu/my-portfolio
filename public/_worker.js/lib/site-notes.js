// What Gemini may know about Allen from the site itself: content.json and resume.html, as plain text.
const KEEP_FOR = 5 * 60 * 1000;
let cache = null;
let cachedAt = 0;

/** { text, places, phone }, rebuilt at most every five minutes. */
export async function siteNotes(env, origin) {
  if (cache && Date.now() - cachedAt < KEEP_FOR) return cache;
  const read = async (path) => (await env.ASSETS.fetch(new Request(origin + path))).text();
  const site = JSON.parse(await read('/content.json'));
  const resume = await read('/resume.html').then(textOf, () => '');
  const profile = site.profile || {};
  cache = {
    text: [...factsIn(site), ...(resume ? [`RESUME TEXT:\n${resume}`] : [])].join('\n'),
    places: site.places?.list || [],
    phone: profile.phoneDisplay || profile.phone,
  };
  cachedAt = Date.now();
  return cache;
}

const bullets = (items, line) => (items || []).map((item) => `- ${line(item)}`);

/** One block per part of content.json. New site content that the chat should know about goes here. */
function factsIn({ profile = {}, skills, career, more, certificates, apps, travel, chat }) {
  return [
    `Name: ${profile.name} (goes by ${profile.nickname}). Email ${profile.email}. LinkedIn ${profile.linkedin}.`,
    'SKILLS (level 3 = every day, 2 = often, 1 = learning):',
    ...bullets(skills?.list, (s) => `${s.name} [level ${s.level}]: ${s.how}${s.proof ? ` Proof: ${s.proof}` : ''}`),
    `NOT YET / GAPS (say honestly he has not done these): ${(skills?.gaps || []).map((gap) => gap.label).join(', ')}`,
    'CAREER:',
    // a job with no end date text is a placeholder for the next role
    ...bullets(
      career?.jobs?.filter((job) => job.end !== ''),
      (job) => `${job.title}, ${job.company}, ${job.dates}: ${(job.highlights || []).join(' ')}`,
    ),
    'EDUCATION:',
    ...bullets(career?.education, (e) => `${e.title}, ${e.school}, ${e.years}. ${e.note || ''}`),
    'STORIES:',
    ...bullets(more?.cards, (card) => `${card.title}: ${card.text}`),
    'CERTIFICATES:',
    ...bullets(certificates?.list, (c) => `${c.name}, ${c.issuer}${c.date ? `, ${c.date}` : ''}. ${c.note || ''}`),
    'APPS HE BUILT (screens on the site are mock-ups):',
    ...bullets(
      apps,
      (app) =>
        `${app.name}: ${app.tagline}. ${(app.bullets || []).join(' ')} Built with ${(app.tech || []).join(', ')}.`,
    ),
    'FROM YANGON, MYANMAR. COUNTRIES HE HAS BEEN TO (transit = airport transit only, so never mention those unless asked directly; he has never been anywhere else, including Dubai):',
    ...bullets(travel, (trip) => {
      const transit = /^y/i.test(trip.transit || '') ? ' (airport transit only)' : '';
      return `${trip.country}${transit}: ${(trip.cities || []).map((city) => String(city).split('|')[0].trim()).join(', ')}`;
    }),
    'ANSWERS ALLEN HAS WRITTEN HIMSELF:',
    // answers with {placeholders} are filled in by the page, so they make no sense here
    ...bullets(
      chat?.qa?.filter((qa) => !/\{/.test(qa.answer)),
      (qa) => qa.answer,
    ),
  ];
}

const textOf = (html) =>
  html
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/<(br|\/p|\/li|\/h\d|\/div)>/g, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
