// Project 3: drag the slider and 20 users hop from the old server to the cloud, one after another.
import { $, $$, svgEl } from '../core/dom.js';

const USERS = 20;

export function initCloudMove() {
  for (let i = 0; i < USERS; i++) {
    const user = svgEl($('#us'), 'g', { class: 'u' });
    svgEl(user, 'circle', { cx: 0, cy: -9, r: 7, fill: '#fff1e2' });
    svgEl(user, 'path', { d: 'M-11 13a11 11 0 0 1 22 0z', fill: '#fff1e2' });
    user.style.transitionDelay = `${(i % 5) * 40}ms`;
  }
  const users = $$('#us .u');
  const slider = $('#mv');

  const move = () => {
    const amount = slider.value / 100;
    users.forEach((user, i) => {
      const progress = Math.max(0, Math.min(1, (amount * (USERS + 2) - i) / 3));
      const column = i % 5;
      const row = Math.floor(i / 5);
      const [fromX, fromY] = [78 + column * 21, 100 + row * 38];
      const [toX, toY] = [458 + column * 26, 136 + row * 23];
      const x = fromX + (toX - fromX) * progress;
      const y = fromY + (toY - fromY) * progress - Math.sin(progress * Math.PI) * 40;
      user.style.transform = `translate(${x}px,${y}px) scale(${1 - progress * 0.15})`;
      for (const shape of user.children) shape.setAttribute('fill', progress > 0.6 ? '#34102f' : '#fff1e2');
    });
  };
  slider.oninput = move;
  move();
}
