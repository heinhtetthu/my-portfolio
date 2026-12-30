// What a visitor's browser says about itself.
const BOTS =
  /bot\b|bot[/;]|crawl|spider|slurp|preview|scan|monitor|headless|lighthouse|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch|go-http|java\/|okhttp/i;
/** Link scanners in email systems run here. People rarely do. */
const DATA_CENTRES =
  /amazon|aws|google cloud|google llc|microsoft|azure|digitalocean|ovh|hetzner|linode|akamai|vultr|oracle|alibaba|tencent|contabo|leaseweb|proofpoint|mimecast|barracuda/i;

export const isBot = (agent) => !agent || BOTS.test(agent);
export const isDataCentre = (network) => DATA_CENTRES.test(network);

/** First match wins, as most browsers also name the ones they are built on. */
const BROWSERS = [
  ['In-app browser', /LinkedInApp|FBA[NV]|Instagram|Line\/|; wv\)/],
  ['Edge', /Edg/],
  ['Samsung Internet', /SamsungBrowser/],
  ['Opera', /OPR\/|Opera/],
  ['Firefox', /Firefox|FxiOS/],
  ['Chrome', /Chrome|CriOS/],
  ['Safari', /Safari/],
];

/** isTouch tells an iPad from a Mac, as both say they are a Mac. */
export function deviceOf(agent, isTouch) {
  const isTablet = /iPad|Tablet/.test(agent) || (/Android/.test(agent) && !/Mobile/.test(agent));
  const device =
    isTablet || (/Macintosh/.test(agent) && isTouch) ? 'Tablet' : /Mobi|iPhone/.test(agent) ? 'Phone' : 'Computer';
  return { device, browser: BROWSERS.find(([, pattern]) => pattern.test(agent))?.[0] || 'Other' };
}
