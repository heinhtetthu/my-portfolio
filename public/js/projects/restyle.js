// Project 4: restyle a sample website with a palette, or flip its layout.
import { $, $$, press } from '../core/dom.js';

const themeColour = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function initRestyle() {
  const palettes = [
    {
      name: 'This site',
      background: themeColour('--cream'),
      text: themeColour('--plum'),
      accent: themeColour('--coral'),
    },
    { name: 'Marina', background: '#063b4a', text: '#e4fbf7', accent: '#7be3d3' },
    { name: 'Desert', background: '#f2c078', text: '#4a2311', accent: '#b3261e' },
    { name: 'Ink', background: '#ffffff', text: '#111111', accent: '#111111' },
  ];
  $('#pal').innerHTML = [...palettes.map((p) => p.name), 'Flip layout']
    .map((name) => `<button type="button">${name}</button>`)
    .join('');
  const buttons = $$('#pal button');
  const flip = buttons.pop();

  const dress = (index) => {
    const { background, text, accent } = palettes[index];
    const { style } = $('#site');
    style.setProperty('--b', background);
    style.setProperty('--f', text);
    style.setProperty('--a', accent);
    press(buttons, buttons[index]);
  };
  buttons.forEach((button, i) => (button.onclick = () => dress(i)));
  flip.onclick = () => $('#pg').classList.toggle('flip');
  dress(0);
}
