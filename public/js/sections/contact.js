// Contact section: city lights, copy buttons and fireworks.
import { $, $$, reducedMotion, svgEl } from '../core/dom.js';
import { steadyRandom as random } from '../core/random.js';

const SPARK_COLOURS = ['#f2dfd0', '#cf7f78', '#7be3d3', '#fff1e2'];

function drawLights() {
  for (let i = 0; i < 110; i++)
    svgEl($('#lights'), 'rect', {
      x: random() * 1600,
      y: 238 + random() * 54,
      width: 6,
      height: 8,
      class: random() > 0.8 ? 'blink' : '',
      style: `animation-delay:${-random() * 3}s`,
    });
}

/** Returns a function that sets off five fireworks. */
function initFireworks() {
  const canvas = $('#fx');
  const ctx = canvas.getContext('2d');
  let sparks = [];
  let frame = 0;

  const resize = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  };
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    sparks = sparks.filter((spark) => spark.life > 0);
    for (const spark of sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += 0.04;
      spark.vx *= 0.985;
      spark.life -= 0.013;
      ctx.globalAlpha = Math.max(0, spark.life);
      ctx.fillStyle = spark.colour;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, 2.6, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    frame = sparks.length ? requestAnimationFrame(draw) : 0;
  };
  const burst = (x, y) => {
    const colour = SPARK_COLOURS[Math.floor(Math.random() * SPARK_COLOURS.length)];
    for (let i = 0; i < 54; i++) {
      const angle = (i / 54) * Math.PI * 2;
      const speed = 2 + Math.random() * 3.4;
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, colour });
    }
    if (!frame) frame = requestAnimationFrame(draw);
  };

  resize();
  addEventListener('resize', resize);
  return () => {
    if (reducedMotion) return;
    for (let i = 0; i < 5; i++)
      setTimeout(
        () => burst(canvas.width * (0.12 + Math.random() * 0.76), canvas.height * (0.12 + Math.random() * 0.4)),
        i * 260,
      );
  };
}

function initCopyButtons(celebrate) {
  for (const button of $$('[data-copy]')) {
    const label = button.textContent;
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = 'Copied';
        celebrate();
      } catch {
        button.textContent = 'Select the text above to copy';
      }
      setTimeout(() => (button.textContent = label), 2200);
    };
  }
}

export function initContact() {
  drawLights();
  const celebrate = initFireworks();
  initCopyButtons(celebrate);
  // and once when the section first scrolls into view
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      celebrate();
    },
    { threshold: 0.15 },
  );
  observer.observe($('#contact'));
}
