// Field types that hold a list: chips, bullet points, and the rows of an app's mock screen.
import { $, $$ } from '../../js/core/dom.js';
import { button, fitHeight, h, iconButton, iconNode, sortable } from './ui.js';

/**
 * Words as chips. Typing one of `addKeys` adds the text, a click on a chip edits it, Backspace removes the last one.
 * split(text) breaks pasted text into words. isBad(word) marks a word that won't work.
 */
export function chipsField(words, save, { split, addKeys = ['Enter', ','], isBad = () => false }) {
  let list = [...words];
  const input = h('input', { placeholder: 'Type and press Enter', 'aria-label': 'Add a word', enterkeyhint: 'enter' });
  const box = h('div', { class: 'chips' }, input);

  const update = (newList) => {
    list = newList;
    draw();
    save(list);
  };
  const without = (word) => list.filter((other) => other !== word);
  const addTyped = () => {
    const added = [...new Set(split(input.value))].filter((word) => word.trim() && !list.includes(word));
    input.value = '';
    if (added.length) update([...list, ...added]);
  };
  const editWord = (word) => {
    addTyped();
    input.value = word;
    update(without(word));
    input.focus();
  };
  const chip = (word) =>
    h(
      'span',
      { class: isBad(word) ? 'chip bad' : 'chip' },
      h('button', { type: 'button', title: 'Edit', onclick: () => editWord(word) }, word),
      h(
        'button',
        { type: 'button', class: 'x', 'aria-label': `Remove ${word}`, onclick: () => update(without(word)) },
        iconNode('close'),
      ),
    );
  function draw() {
    $$('.chip', box).forEach((node) => node.remove());
    input.before(...list.map(chip));
  }

  input.addEventListener('keydown', (e) => {
    if (addKeys.includes(e.key) && !e.isComposing) {
      e.preventDefault();
      addTyped();
    } else if (e.key === 'Backspace' && !input.value && list.length) update(list.slice(0, -1));
  });
  input.addEventListener('blur', addTyped);
  box.addEventListener('click', (e) => {
    if (e.target === box) input.focus();
  });
  draw();
  return box;
}

/** Bullet points. Enter splits a point in two, pasted lines become points, and they can be dragged. */
export function pointsField(points, save) {
  const box = h('div', { class: 'points' });
  const boxes = () => $$('textarea', box);
  const saveAll = () =>
    save(
      boxes()
        .map((area) => area.value.trim())
        .filter(Boolean),
    );

  function point(text) {
    const oninput = () => {
      fitHeight(area);
      saveAll();
    };
    const area = h('textarea', { value: text, rows: 1, 'aria-label': 'Point', oninput });
    const remove = () => {
      row.remove();
      saveAll();
    };
    const row = h(
      'div',
      { class: 'point' },
      h('span', { class: 'grip' }, iconNode('grip')),
      area,
      iconButton('Remove this point', 'close', remove),
    );

    const splitAtCursor = () => {
      const rest = point(area.value.slice(area.selectionEnd));
      area.value = area.value.slice(0, area.selectionStart);
      row.after(rest);
      fitHeight(area);
      const restArea = $('textarea', rest);
      fitHeight(restArea);
      restArea.focus();
      restArea.setSelectionRange(0, 0);
      saveAll();
    };
    area.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        splitAtCursor();
      } else if (e.key === 'Backspace' && !area.value) {
        const neighbour = row.previousElementSibling || row.nextElementSibling;
        if (!neighbour) return;
        e.preventDefault();
        remove();
        $('textarea', neighbour).focus();
      }
    });
    area.addEventListener('paste', (e) => {
      const lines = e.clipboardData
        .getData('text')
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*[-•*]\s*/, '').trim())
        .filter(Boolean);
      if (lines.length < 2) return;
      e.preventDefault();
      if (!area.value) area.value = lines.shift();
      row.after(...lines.map(point));
      boxes().forEach(fitHeight);
      saveAll();
    });
    return row;
  }

  const addPoint = () => {
    const row = point('');
    box.append(row);
    $('textarea', row).focus();
  };
  box.append(...points.map(point));
  requestAnimationFrame(() => boxes().forEach(fitHeight));
  sortable(box, { list: '.points', item: '.point', onDrop: saveAll });
  return h('div', { class: 'stack' }, box, button('Add a point', addPoint, { class: 'soft', icon: 'plus' }));
}

const NEXT_TONE = { g: 'y', y: 'r', r: 'g' };

/** Rows of an app's mock screen: { label, value, tone }. A click on the dot changes its colour. */
export function rowsField(rows, save) {
  const list = h('div', { class: 'rows' });
  const saveAll = () =>
    save(
      [...list.children]
        .map((row) => {
          const [label, value] = $$('input', row).map((input) => input.value);
          return { label, value, tone: $('.tone', row).dataset.tone };
        })
        .filter((row) => row.label || row.value),
    );
  const row = ({ label = '', value = '', tone = 'g' }) => {
    const changeTone = () => {
      dot.dataset.tone = NEXT_TONE[dot.dataset.tone];
      saveAll();
    };
    const remove = () => {
      node.remove();
      saveAll();
    };
    const dot = h('button', {
      type: 'button',
      class: 'tone',
      'data-tone': tone in NEXT_TONE ? tone : 'g',
      title: 'Change colour',
      'aria-label': 'Change colour',
      onclick: changeTone,
    });
    const node = h(
      'div',
      { class: 'mrow' },
      dot,
      h('input', { value: label, placeholder: 'Item', 'aria-label': 'Item', oninput: saveAll }),
      h('input', { value, placeholder: 'Status', 'aria-label': 'Status', oninput: saveAll }),
      iconButton('Remove row', 'close', remove),
    );
    return node;
  };
  const addRow = () => {
    list.append(row({}));
    $('input', list.lastChild).focus();
  };
  list.append(...rows.map(row));
  return h('div', { class: 'stack' }, list, button('Add a row', addRow, { class: 'soft', icon: 'plus' }));
}
