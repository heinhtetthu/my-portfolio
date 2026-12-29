// Colour themes. To add one: add an entry here, pick it in the admin under Countries,
// and put any extra rules for it in css/themes.css.
//
// name:    shown in the admin
// palette: [hue, saturation, lightness scale (optional, .8 = 20% darker)] for each colour family.
//   deep = dark backgrounds, mid = mid tones, light = text and cards, accent = highlights, gold = warm highlights
// font:    heading font, as a Google Fonts "family" value
// scene:   true when js/country/scenes/<theme>.js draws an interactive hero
export const THEMES = {
  nova: {
    name: 'Night globe (blue and cyan)',
    palette: { deep: [222, 62], mid: [190, 72], light: [214, 36], accent: [186, 88], gold: [46, 95] },
  },
  // the original look: css/*.css as written
  dusk: { name: 'Plum sunset (original)' },
  dubai: {
    name: 'Dubai: desert, drag the sun',
    palette: { deep: [205, 28], mid: [30, 38], light: [36, 38], accent: [36, 72], gold: [38, 75] },
    font: 'DM+Serif+Display',
    scene: true,
  },
  singapore: {
    name: 'Singapore: Marina Bay light show',
    palette: {
      deep: [228, 34],
      mid: [246, 34, 0.8],
      light: [232, 18],
      accent: [248, 48, 0.82],
      gold: [256, 40, 0.85],
    },
    font: 'Space+Grotesk:wght@500;600',
    scene: true,
  },
  malaysia: {
    name: 'Malaysia: rainforest fireflies',
    palette: { deep: [162, 34], mid: [150, 22], light: [46, 34], accent: [44, 86], gold: [44, 88] },
    font: 'Plus+Jakarta+Sans:wght@600;700',
    scene: true,
  },
  thailand: {
    name: 'Thailand: lanterns and temple',
    palette: { deep: [348, 36], mid: [22, 48], light: [32, 40], accent: [40, 84], gold: [42, 88] },
    font: 'Prompt:wght@500;600',
    scene: true,
  },
};

export const fontUrl = (font) => `https://fonts.googleapis.com/css2?family=${font}&display=swap`;
export const fontName = (font) => font.split(':')[0].replaceAll('+', ' ');
