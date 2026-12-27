// Choices used by both the site and the admin. The key is what content.json stores, so rename the text, not the key.

/** Groups in the Skills section. */
export const SKILL_GROUPS = {
  sup: 'Help desk',
  sys: 'Microsoft and security',
  net: 'Networks and offices',
  dev: 'Apps and data',
  lead: 'Leading and projects',
  art: 'Design and marketing',
  lang: 'Languages',
};

/** How often a skill is used. */
export const SKILL_LEVELS = { 3: 'Every day', 2: 'Often', 1: 'Learning' };

/** Topics in the Certificates section. */
export const CERTIFICATE_TOPICS = {
  it: { name: 'IT and systems', colour: '#7be3d3' },
  ops: { name: 'DevOps', colour: '#0f8f86' },
  data: { name: 'Data and code', colour: '#f2dfd0' },
  web: { name: 'Design and web', colour: '#cf7f78' },
  more: { name: 'Growth', colour: '#e9bd9b' },
};
