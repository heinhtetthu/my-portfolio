// The address of a screen: #/skills is a section, #/skills/3 is its fourth item.
export function currentRoute() {
  const [, key = '', index = ''] = location.hash.split('/');
  return { key: key || 'home', index: index === '' ? -1 : +index };
}

export function openScreen(key, index = -1) {
  const hash = `#/${key}${index >= 0 ? `/${index}` : ''}`;
  if (location.hash === hash) dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

let filter = null;
/** Open a list with a filter already on: { group: 'net' } or { check }. */
export function openFiltered(key, listFilter) {
  filter = listFilter;
  openScreen(key);
}
/** The filter given to openFiltered, once. */
export function takeFilter() {
  const taken = filter;
  filter = null;
  return taken;
}
