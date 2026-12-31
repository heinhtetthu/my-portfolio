// Everything the admin can edit, as data. Each entry is one link in the menu.
//
// To add a section, add an entry here (and an icon with the same key in icons.js):
//   group       heading in the menu ('' = no heading)
//   view        screen that shows it, one of VIEWS in main.js. 'list' edits an array, 'object' edits one record
//   path        where it lives in content.json, such as 'skills.list'
//   itemName    for lists: what one item is called, as in "Add a skill"
//   title       for lists: the line that names an item. subtitle is the smaller line under it
//   nameKey     for lists: the field that quick add fills in (the first field if left out)
//   fields      form fields. key is the name in content.json, type is one of TYPES in fields.js (text if left out)
//   fieldGroups splits a long form into parts that open and close
//   blank       for lists: what a new item starts with
//   onSite      where the live preview finds it. area is a CSS selector, openFirst is clicked before looking,
//               clickItem clicks the item itself so its details show
//   filterBy    for lists: the field with quick filters
//   checks      problems the dashboard points out, as { problem, test(item) }
//   extra       for lists: a special tool above or instead of the list, one of EXTRAS in views/list.js
import { CERTIFICATE_TOPICS, SKILL_GROUPS, SKILL_LEVELS } from '../../js/core/choices.js';
import { THEMES } from '../../js/core/themes.js';
import { SKYLINES } from '../../js/hero/skylines.js';

/** Options, [value, text], from { key: text } or { key: { name } }. */
const choices = (items) => Object.entries(items).map(([key, item]) => [key, item.name ?? item]);

/** [value, text, how it looks on the main site] */
export const BAR_COLOURS = [
  ['var(--plum)', 'Navy', '#122143'],
  ['var(--wine)', 'Blue', '#1b3b78'],
  ['var(--teal)', 'Teal', '#0d8691'],
  ['var(--coral)', 'Sky', '#5fcbdf'],
  ['var(--mint)', 'Cyan', '#9beef7'],
];

/** Icon beside each group name in the menu, from icons.js. A new group needs one too. */
export const GROUP_ICONS = {
  'About me': 'about',
  Work: 'work',
  Learning: 'learning',
  'Site chat': 'chat',
  Files: 'folder',
};

const isEmpty = (value) => !String(value ?? '').trim();

function hasBrokenKeywords({ match }) {
  try {
    new RegExp(match);
    return isEmpty(match);
  } catch {
    return true;
  }
}

export const SECTIONS = {
  home: { group: '', label: 'Dashboard', view: 'dashboard' },
  insights: {
    group: '',
    label: 'Visitors',
    view: 'insights',
    help: 'Who visits your site, where they come from, how long they stay and what they open.',
  },
  ask: { group: '', label: 'Ask Allen', view: 'ask' },
  kb: { group: '', label: 'Knowledge base', view: 'knowledge' },
  profile: {
    group: 'About me',
    label: 'Profile and contact',
    view: 'object',
    path: 'profile',
    help: 'Your name and contact details. The intro under your name is set per country, under Countries.',
    onSite: { area: '#contact' },
    fields: [
      { key: 'name', label: 'Full name' },
      { key: 'nickname', label: 'Nickname' },
      { key: 'contactTitle', label: 'Contact heading' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone for links', type: 'tel', hint: 'Digits only, with country code' },
      { key: 'phoneDisplay', label: 'Phone as shown' },
      { key: 'linkedin', label: 'LinkedIn link', type: 'url' },
      { key: 'linkedinLabel', label: 'LinkedIn label' },
    ],
  },
  places: {
    group: 'About me',
    label: 'Countries',
    view: 'list',
    path: 'places.list',
    itemName: 'country',
    help: 'Each country gets its own link, intro, resume line and cover letter line. The one with no link is the main site.',
    title: (item) => item.name,
    subtitle: (item) => (item.slug ? '/' + item.slug : 'heinhtetthu.pages.dev'),
    onSite: { area: '.hero' },
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'slug', label: 'Link', hint: 'Lowercase, no spaces, like singapore' },
      { key: 'heroText', label: 'Intro under your name', type: 'textarea' },
      { key: 'contactText', label: 'Contact section text', type: 'textarea' },
      { key: 'phone', label: 'Phone for this country', type: 'tel', hint: 'Leave empty to use the main phone' },
      { key: 'phoneDisplay', label: 'Phone as shown' },
      {
        key: 'skyline',
        label: 'Hero picture',
        type: 'select',
        options: [['globe', '3D globe (main site)'], ...choices(SKYLINES)],
      },
      { key: 'theme', label: 'Colours', type: 'select', options: choices(THEMES) },
      { key: 'city', label: 'City shown on the globe' },
      { key: 'lat', label: 'Where it is', type: 'pin', hint: 'Click the map to move the pin' },
      { key: 'resumeLine', label: 'Location line on resume and cover letter' },
      { key: 'coverLine', label: 'Closing line of the cover letter', type: 'textarea' },
      { key: 'moveAnswer', label: 'Chat answer to "where are you looking?"', type: 'textarea' },
      { key: 'nextLabel', label: 'Label on the next-role bar' },
      { key: 'nextCompany', label: 'Next-role place in the career detail' },
      { key: 'cGreet', label: 'Greeting on the scene' },
      { key: 'cScript', label: 'Greeting in local script' },
      { key: 'cHint', label: 'Hint on the scene' },
      { key: 'cTitle', label: 'Hello section title' },
      { key: 'cLead', label: 'Hello section intro', type: 'textarea' },
      { key: 'cWords', label: 'Local words to tap through', type: 'lines', hint: 'One per point, as word = meaning' },
      { key: 'cTies', label: 'My link to this country', type: 'lines', hint: 'Keep them true' },
    ],
    fieldGroups: [
      { label: 'Page', keys: ['name', 'slug', 'heroText', 'contactText', 'phone', 'phoneDisplay'] },
      { label: 'Look and place', keys: ['skyline', 'theme', 'city', 'lat'] },
      {
        label: 'Resume, cover letter and career',
        keys: ['resumeLine', 'coverLine', 'moveAnswer', 'nextLabel', 'nextCompany'],
      },
      { label: 'Hello section', keys: ['cGreet', 'cScript', 'cHint', 'cTitle', 'cLead', 'cWords', 'cTies'] },
    ],
    checks: [{ problem: 'still have ___ to fill in', test: (item) => /___/.test(JSON.stringify(item)) }],
    blank: {
      slug: 'new-country',
      name: 'New country',
      skyline: 'neutral',
      theme: 'dusk',
      city: '',
      lat: '',
      lon: '',
      heroText:
        "I'm Allen, an IT support specialist looking for my next role in ___. I keep people working, and build the tools that make support easier.",
      contactText:
        "I'm looking for IT support roles in ___ and happy to talk now. Copy a detail below and the sky will celebrate.",
      resumeLine: 'Open to roles in ___',
      coverLine:
        "I'm looking for my next role in ___, and I'd welcome the chance to talk about how I can support your users and employees.",
      moveAnswer:
        "I'm looking for IT support roles in ___ and happy to interview now. Email me and we can talk about dates.",
      nextLabel: '',
      nextCompany: '',
      phone: '',
      phoneDisplay: '',
    },
  },
  travel: {
    group: 'About me',
    label: "Places I've been",
    view: 'list',
    path: 'travel',
    itemName: 'country',
    help: 'The glowing spots on the main page globe, with lines from Yangon.',
    title: (item) => item.country,
    subtitle: (item) => (item.cities || []).map((c) => String(c).split('|')[0].trim()).join(', '),
    onSite: { area: '.hero' },
    fields: [
      { key: 'country', label: 'Country' },
      { key: 'cities', label: 'Cities', type: 'cities', hint: 'Name a city, then click the map to pin it' },
      {
        key: 'transit',
        label: 'Airport transit only?',
        type: 'select',
        options: [
          ['', 'No, I visited'],
          ['yes', 'Yes, transit only'],
        ],
      },
      { key: 'slug', label: 'Country page to open', hint: 'For example thailand. Leave empty if there is none' },
    ],
    checks: [{ problem: 'have no city pinned', test: (item) => !(item.cities || []).length }],
    blank: { country: '', cities: [], transit: '', slug: '' },
  },
  facts: {
    group: 'About me',
    label: 'Key numbers',
    view: 'list',
    path: 'facts',
    itemName: 'number',
    help: 'The four counters under the globe.',
    title: (item) => `${item.number}${item.suffix} ${item.label}`,
    nameKey: 'label',
    onSite: { area: '.facts' },
    fields: [
      { key: 'number', label: 'Number', type: 'number' },
      { key: 'suffix', label: 'After the number', hint: 'For example +' },
      { key: 'label', label: 'Label' },
    ],
    blank: { number: 0, suffix: '', label: '' },
  },
  skills: {
    group: 'Work',
    label: 'Skills',
    view: 'list',
    path: 'skills.list',
    itemName: 'skill',
    help: 'Drag a skill between the columns when you use it more, or less.',
    title: (item) => item.name,
    subtitle: (item) => `${SKILL_GROUPS[item.group]}, ${SKILL_LEVELS[item.level].toLowerCase()}`,
    onSite: { area: '#skills', openFirst: '#skTabs [data-k="all"]', clickItem: true },
    filterBy: { key: 'group', options: choices(SKILL_GROUPS) },
    extra: 'board',
    fields: [
      { key: 'name', label: 'Skill' },
      {
        key: 'level',
        label: 'How often I use it',
        type: 'select',
        options: choices(SKILL_LEVELS).reverse(),
        numeric: true,
      },
      { key: 'group', label: 'Group', type: 'select', options: choices(SKILL_GROUPS) },
      { key: 'how', label: 'How I use it', type: 'textarea' },
      { key: 'proof', label: 'Proof', hint: 'A certificate or a project. A language can go without' },
      {
        key: 'match',
        label: 'Job ad keywords',
        type: 'keywords',
        hint: 'If a job ad has one of these, this skill lights up',
      },
    ],
    checks: [
      { problem: 'have no proof', test: (item) => item.group !== 'lang' && isEmpty(item.proof) },
      { problem: "don't say how you use them", test: (item) => isEmpty(item.how) },
      { problem: 'have missing or broken keywords', test: hasBrokenKeywords },
    ],
    blank: { name: '', group: 'sup', level: 2, match: '', how: '', proof: '' },
  },
  roles: {
    group: 'Work',
    label: 'Job match presets',
    view: 'list',
    path: 'skills.roles',
    itemName: 'role',
    help: 'The role buttons in "Will I fit your role?".',
    title: (item) => item.name,
    subtitle: (item) => item.ad,
    onSite: { area: '#skills' },
    fields: [
      { key: 'name', label: 'Role name' },
      { key: 'ad', label: 'Sample job ad', type: 'textarea' },
    ],
    blank: { name: '', ad: '' },
  },
  gaps: {
    group: 'Work',
    label: 'Honest gaps',
    view: 'list',
    path: 'skills.gaps',
    itemName: 'gap',
    help: 'Skills you don\'t have yet. The job matcher lists them as "Not yet".',
    title: (item) => item.label,
    subtitle: (item) => item.match,
    onSite: { area: '#skills' },
    fields: [
      { key: 'label', label: 'Skill name' },
      { key: 'match', label: 'Job ad keywords', type: 'keywords' },
    ],
    checks: [{ problem: 'have missing or broken keywords', test: hasBrokenKeywords }],
    blank: { label: '', match: '' },
  },
  jobs: {
    group: 'Work',
    label: 'Career timeline',
    view: 'list',
    path: 'career.jobs',
    itemName: 'job',
    help: 'Drag the ends of a bar to change its dates.',
    title: (item) => item.title,
    subtitle: (item) =>
      /^\{/.test(item.company) ? 'Text is set per country, under Countries' : `${item.company}, ${item.dates}`,
    onSite: { area: '#career', clickItem: true },
    extra: 'timeline',
    fields: [
      { key: 'title', label: 'Job title' },
      { key: 'company', label: 'Company and place' },
      { key: 'start', label: 'Start month', type: 'month' },
      { key: 'end', label: 'End', type: 'end' },
      { key: 'dates', label: 'Dates as shown' },
      { key: 'level', label: 'Badge text', hint: 'For example Level 3' },
      { key: 'barLabel', label: 'Short label on the bar' },
      {
        key: 'lane',
        label: 'Row on the timeline',
        type: 'select',
        options: [
          ['0', 'Top'],
          ['1', 'Bottom'],
        ],
        numeric: true,
      },
      { key: 'color', label: 'Colour', type: 'colour', options: BAR_COLOURS },
      { key: 'highlights', label: 'Highlights', type: 'lines' },
      { key: 'tags', label: 'Skill tags', type: 'chips' },
    ],
    checks: [{ problem: 'have no highlights', test: (item) => item.end !== '' && !(item.highlights || []).length }],
    blank: {
      level: 'Level',
      title: '',
      company: '',
      start: '2027-01',
      end: '',
      dates: '',
      lane: 1,
      color: 'var(--teal)',
      highlights: [],
      tags: [],
      barLabel: '',
    },
  },
  apps: {
    group: 'Work',
    label: 'Apps',
    view: 'list',
    path: 'apps',
    itemName: 'app',
    help: 'The apps carousel. Use sample data only in the screens.',
    title: (item) => item.name,
    subtitle: (item) => item.tagline,
    onSite: { area: '#apps' },
    fields: [
      { key: 'name', label: 'App name' },
      { key: 'tagline', label: 'Tagline' },
      { key: 'icon', label: 'Icon', type: 'image' },
      { key: 'bullets', label: 'Features', type: 'lines' },
      { key: 'tech', label: 'Built with', type: 'chips' },
      {
        key: 'style',
        label: 'Picture style',
        type: 'select',
        options: [
          ['', 'Phone screen with rows'],
          ['wave', 'Sound wave'],
          ['photo', 'Okulus photo gallery'],
          ['screen', 'Screenshot'],
        ],
      },
      { key: 'screen', label: 'Screenshot (for the Screenshot style)', type: 'image' },
      { key: 'caption', label: 'Note under the picture' },
      { key: 'rows', label: 'Mock screen rows', type: 'rows' },
      { key: 'linkLabel', label: 'Button text', hint: 'Leave empty for no button' },
      { key: 'linkUrl', label: 'Button link', type: 'url' },
      { key: 'note', label: 'Small note' },
    ],
    checks: [
      { problem: 'have a button but no link', test: (item) => !isEmpty(item.linkLabel) && isEmpty(item.linkUrl) },
    ],
    blank: {
      name: '',
      tagline: '',
      icon: 'img/keepit.svg',
      style: '',
      bullets: [],
      tech: [],
      linkLabel: '',
      linkUrl: '',
      note: '',
      rows: [],
    },
  },
  more: {
    group: 'Work',
    label: 'Story cards',
    view: 'list',
    path: 'more.cards',
    itemName: 'story',
    help: 'The tap-to-flip cards under "More than the job title".',
    title: (item) => item.title,
    subtitle: (item) => item.text,
    onSite: { area: '#flips' },
    fields: [
      { key: 'title', label: 'Card title' },
      { key: 'text', label: 'Back of the card', type: 'textarea' },
    ],
    checks: [{ problem: 'have nothing on the back', test: (item) => isEmpty(item.text) }],
    blank: { title: '', text: '' },
  },
  certs: {
    group: 'Learning',
    label: 'Certificates',
    view: 'list',
    path: 'certificates.list',
    itemName: 'certificate',
    help: 'Keep the newest first.',
    title: (item) => item.name,
    subtitle: (item) => [item.issuer, item.date || 'on file'].filter(Boolean).join(', '),
    onSite: { area: '#certificates' },
    filterBy: { key: 'topic', options: choices(CERTIFICATE_TOPICS) },
    fields: [
      { key: 'name', label: 'Certificate' },
      { key: 'issuer', label: 'Issued by' },
      { key: 'date', label: 'Date', hint: 'YYYY-MM or YYYY. Leave empty for "On file"' },
      { key: 'topic', label: 'Topic', type: 'select', options: choices(CERTIFICATE_TOPICS) },
      { key: 'tags', label: 'Skills', type: 'csv' },
      { key: 'note', label: 'Back of the card', type: 'textarea' },
      { key: 'link', label: 'Verify link', type: 'url' },
    ],
    checks: [
      {
        problem: "have a date the site can't read",
        test: (item) => !isEmpty(item.date) && !/^\d{4}(-\d{2})?$/.test(item.date),
      },
    ],
    blank: { name: '', issuer: '', date: '', topic: 'it', tags: '', note: '', link: '' },
  },
  steps: {
    group: 'Learning',
    label: 'Google IT courses',
    view: 'list',
    path: 'certificates.steps',
    itemName: 'course',
    help: 'The six steps on the main certificate card.',
    title: (item) => item.name,
    subtitle: (item) => item.date,
    onSite: { area: '#gcert' },
    fields: [
      { key: 'name', label: 'Course' },
      { key: 'date', label: 'Passed', hint: 'For example Mar 2025' },
      { key: 'code', label: 'Coursera verify code' },
    ],
    blank: { name: '', date: '', code: '' },
  },
  education: {
    group: 'Learning',
    label: 'Education',
    view: 'list',
    path: 'career.education',
    itemName: 'qualification',
    help: 'Oldest first. The last card is highlighted.',
    title: (item) => item.title,
    subtitle: (item) => `${item.school}, ${item.years}`,
    onSite: { area: '#edu' },
    fields: [
      { key: 'title', label: 'Qualification' },
      { key: 'school', label: 'School and place' },
      { key: 'years', label: 'Years' },
      { key: 'note', label: 'Short note', type: 'textarea' },
      {
        key: 'icon',
        label: 'Icon',
        type: 'select',
        options: [
          ['cap', 'Graduation cap'],
          ['chip', 'Computer chip'],
          ['gear', 'Gear'],
        ],
      },
    ],
    blank: { years: '', title: '', school: '', note: '', icon: 'cap' },
  },
  qa: {
    group: 'Site chat',
    label: 'Chat answers',
    view: 'list',
    path: 'chat.qa',
    itemName: 'answer',
    help: 'What the chat says when a question has one of the keywords.',
    title: (item) => item.answer,
    subtitle: (item) => item.match,
    nameKey: 'answer',
    onSite: { area: '#askPanel', openWith: '#askButton' },
    extra: 'tester',
    fields: [
      { key: 'match', label: 'Keywords', type: 'keywords', hint: 'The answer with the longest match wins' },
      { key: 'answer', label: 'Answer', type: 'textarea', hint: 'Start with "Yes." and the chat varies it' },
      { key: 'followups', label: 'Suggested next questions', type: 'lines' },
    ],
    checks: [
      { problem: 'have missing or broken keywords', test: hasBrokenKeywords },
      { problem: 'have no answer', test: (item) => isEmpty(item.answer) },
    ],
    blank: { match: '', answer: '', followups: [] },
  },
  talk: {
    group: 'Site chat',
    label: 'Small talk and jokes',
    view: 'list',
    path: 'chat.smalltalk',
    itemName: 'reply',
    help: 'Short replies for greetings and jokes. One is picked at random.',
    title: (item) => (item.answers || [])[0] || item.match,
    subtitle: (item) => item.match,
    nameKey: 'match',
    onSite: { area: '#askPanel', openWith: '#askButton' },
    fields: [
      { key: 'match', label: 'Keywords', type: 'keywords' },
      { key: 'answers', label: 'Replies', type: 'lines' },
      { key: 'followups', label: 'Suggested next questions', type: 'lines' },
    ],
    checks: [{ problem: 'have missing or broken keywords', test: hasBrokenKeywords }],
    blank: { match: '', answers: [], followups: [] },
  },
  chatmisc: {
    group: 'Site chat',
    label: 'Chat buttons',
    view: 'object',
    path: 'chat',
    help: 'The opening line and question buttons of the Ask Me chat, and the stock replies.',
    onSite: { area: '#askPanel', openWith: '#askButton' },
    fields: [
      {
        key: 'hooks',
        label: 'Endings for "Can Allen ...?"',
        type: 'lines',
        hint: 'The opening line types these one by one, and a tap asks it. No question mark needed',
      },
      {
        key: 'suggestions',
        label: 'Question buttons',
        type: 'lines',
        hint: 'The first three get a button. "Surprise me" picks from all of them',
      },
      {
        key: 'openers',
        label: 'Ways to say yes',
        type: 'lines',
        hint: 'Used instead of "Yes." at the start of an answer',
      },
      { key: 'unknown', label: 'When the chat has no answer', type: 'lines' },
    ],
  },
  files: { group: 'Files', label: 'Photos and icons', view: 'files' },
};
for (const [key, section] of Object.entries(SECTIONS)) section.key = key;
