/** Plain text only: no control or invisible characters, capped length. */
export const clean = (text, max) =>
  String(text ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, '')
    .slice(0, max)
    .trim();

export const withoutTags = (text) => text.replace(/<\/?[a-z!][^>]*>/gi, '');
