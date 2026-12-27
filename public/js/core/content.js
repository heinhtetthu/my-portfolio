// Loads content.json and works out which version of the site to show (main, /dubai, /singapore ...).

/** The admin portal keeps unsaved work under this key and opens the site with ?preview=1. */
const DRAFT_KEY = 'siteDraft';

export const placesOf = (site) => site.places?.list || [];

/** Find a place by its link. An unknown link gives the main site, which is the place with an empty link. */
export function findPlace(site, slug) {
  const places = placesOf(site);
  return places.find((p) => p.slug && p.slug.toLowerCase() === slug) || places.find((p) => !p.slug) || {};
}

export async function fetchContent() {
  const response = await fetch('/content.json', { cache: 'no-cache' });
  return response.json();
}

function readDraft() {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY));
  } catch {
    return null;
  }
}

function slugFromUrl(query) {
  const slug = (location.pathname.split('/')[1] || query.get('for') || '').toLowerCase().replace(/\.html$/, '');
  return slug === 'index' ? '' : slug;
}

/** Replace {name}, {city}, {moveAnswer} ... in every text with this place's own values. */
function fillTokens(node, tokens) {
  for (const [key, value] of Object.entries(node)) {
    if (typeof value === 'string') {
      node[key] = value.replace(/\{(\w+)\}/g, (match, name) =>
        tokens[name] != null && typeof tokens[name] !== 'object' ? tokens[name] : match,
      );
    } else if (value && typeof value === 'object' && key !== 'places') fillTokens(value, tokens);
  }
}

/** Returns { site, place, places, isPreview }. This is the object every section's init function receives. */
export async function loadSite() {
  const query = new URLSearchParams(location.search);
  const draft = query.has('preview') ? readDraft() : null;
  const site = draft || (await fetchContent());
  const place = findPlace(site, slugFromUrl(query));

  // The place's own intro, contact text and phone replace the ones in the profile.
  const profile = (site.profile ||= {});
  for (const key of ['heroText', 'contactText']) if (place[key]) profile[key] = place[key];
  if (place.phone) {
    profile.phone = place.phone;
    profile.phoneDisplay = place.phoneDisplay || place.phone;
  }
  fillTokens(site, { ...profile, ...place, phoneDisplay: profile.phoneDisplay || profile.phone || '' });

  return { site, place, places: placesOf(site).filter((p) => p.slug), isPreview: Boolean(draft) };
}
