// Singapore: Marina Bay at night. Tap for the light show.
import { TAU, between, clamp, glow, randomWindows, reflect, rgb } from '../draw.js';

export const scene = {
  init(stage) {
    const { W, H } = stage;
    this.horizon = H * (W < 700 ? 0.46 : 0.7);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
    const s = this.scale;
    this.cbd = [];
    let px = -10;
    while (px < W * 0.5) {
      const w = between(26, 58) * s,
        h = between(90, 300) * s * (1 - (px / W) * 0.6);
      this.cbd.push({ x: px, w, h, win: randomWindows(60), sl: Math.random() < 0.3 });
      px += w + between(2, 8) * s;
    }
    this.stars = Array.from({ length: 90 }, () => ({
      x: between(0, W),
      y: between(0, this.horizon * 0.7),
      r: between(0.4, 1.3),
      p: between(0, TAU),
    }));
    this.fw = this.fw || [];
    this.show = this.show ?? 2.5;
    this.trees = [0.5, 0.535, 0.565, 0.6, 0.52].map((f, i) => ({
      x: W * (W < 700 ? f - 0.08 : f),
      h: [120, 165, 135, 105, 90][i] * s,
      hue: i * 70,
    }));
  },
  tap(stage) {
    this.show = stage.t + 6;
    this.burst(stage.px, Math.min(stage.py, this.horizon - 40));
  },
  burst(bx, by) {
    const cols = [
        [255, 90, 100],
        [255, 255, 255],
        [255, 200, 120],
        [120, 200, 255],
      ],
      c = cols[(Math.random() * 4) | 0];
    for (let i = 0; i < 70; i++) {
      const a = between(0, TAU),
        v = between(40, 180);
      this.fw.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c });
    }
  },
  draw(ctx, stage, dt) {
    const { W, H } = stage,
      hz = this.horizon,
      s = this.scale;
    let g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#070b1d');
    g.addColorStop(0.7, '#1a1d3e');
    g.addColorStop(1, '#46305a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz);
    for (const p of this.stars) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.35 * Math.sin(stage.t + p.p)})`;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    }
    const on = stage.t < this.show;
    // lasers from the top of Marina Bay Sands
    const mb = W * (W < 700 ? 0.7 : 0.66),
      top = hz - 250 * s;
    if (on) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + Math.sin(stage.t * 1.3 + i) * 1.1,
          col = [
            [60, 255, 160],
            [90, 170, 255],
            [255, 90, 140],
          ][i % 3];
        ctx.strokeStyle = rgb(col, 0.35);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mb - 60 * s + i * 24 * s, top - 14 * s);
        ctx.lineTo(mb - 60 * s + i * 24 * s + Math.cos(a) * W, top + Math.sin(a) * W);
        ctx.stroke();
      }
      ctx.restore();
    }
    // CBD towers with lit windows
    for (const b of this.cbd) {
      ctx.fillStyle = '#141831';
      ctx.beginPath();
      ctx.moveTo(b.x, hz);
      ctx.lineTo(b.x, hz - b.h + (b.sl ? 14 * s : 0));
      ctx.lineTo(b.x + b.w, hz - b.h);
      ctx.lineTo(b.x + b.w, hz);
      ctx.fill();
      let k = 0;
      for (let yy = hz - b.h + 16 * s; yy < hz - 6; yy += 9 * s)
        for (let xx = b.x + 4 * s; xx < b.x + b.w - 5 * s; xx += 7 * s) {
          const v = b.win[k++ % 60];
          if (v > 0.45) {
            ctx.fillStyle =
              v > 0.9
                ? 'rgba(255,120,130,.9)'
                : `rgba(255,${(210 + v * 40) | 0},${(150 + v * 80) | 0},${0.35 + v * 0.5})`;
            ctx.fillRect(xx, yy, 3 * s, 3.5 * s);
          }
        }
    }
    // Marina Bay Sands: three towers and the SkyPark
    ctx.fillStyle = '#1b2142';
    for (let i = 0; i < 3; i++) {
      const bx = mb - 90 * s + i * 70 * s;
      ctx.beginPath();
      ctx.moveTo(bx, hz);
      ctx.lineTo(bx + 8 * s, top);
      ctx.lineTo(bx + 34 * s, top);
      ctx.lineTo(bx + 40 * s, hz);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,226,170,.55)';
      for (let yy = top + 10 * s; yy < hz - 6; yy += 8 * s) ctx.fillRect(bx + 12 * s, yy, 18 * s, 1.2 * s);
      ctx.fillStyle = '#1b2142';
    }
    ctx.beginPath();
    ctx.moveTo(mb - 104 * s, top - 8 * s);
    ctx.lineTo(mb + 96 * s, top - 8 * s);
    ctx.quadraticCurveTo(mb + 124 * s, top - 6 * s, mb + 130 * s, top - 14 * s);
    ctx.lineTo(mb + 120 * s, top + 2 * s);
    ctx.lineTo(mb - 104 * s, top + 2 * s);
    ctx.fill();
    // Singapore Flyer
    const fx = W * (W < 700 ? 0.12 : 0.86),
      fy = hz - 140 * s,
      fr = 112 * s;
    ctx.strokeStyle = '#5a6aa0';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + stage.t * 0.06;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr);
      ctx.stroke();
      ctx.fillStyle = `hsl(${(i * 13 + stage.t * 40) % 360},80%,72%)`;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, 3.2 * s, 0, TAU);
      ctx.fill();
    }
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(fx - 40 * s, hz);
    ctx.lineTo(fx, fy);
    ctx.lineTo(fx + 40 * s, hz);
    ctx.stroke();
    // Supertrees glow; brighter near the pointer
    for (const tr of this.trees) {
      const near = stage.on ? clamp(1 - Math.abs(stage.px - tr.x) / 160, 0, 1) : 0,
        hu = (tr.hue + stage.t * 30) % 360;
      ctx.fillStyle = '#232a50';
      ctx.beginPath();
      ctx.moveTo(tr.x - 5 * s, hz);
      ctx.lineTo(tr.x - 3 * s, hz - tr.h * 0.6);
      ctx.lineTo(tr.x - 26 * s, hz - tr.h);
      ctx.lineTo(tr.x + 26 * s, hz - tr.h);
      ctx.lineTo(tr.x + 3 * s, hz - tr.h * 0.6);
      ctx.lineTo(tr.x + 5 * s, hz);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `hsla(${hu},90%,65%,${0.55 + near * 0.45})`;
      ctx.lineWidth = 2;
      for (let k = 0; k < 7; k++) {
        const ox = (k - 3) * 8 * s;
        ctx.beginPath();
        ctx.moveTo(tr.x + ox * 0.2, hz - tr.h * 0.62);
        ctx.lineTo(tr.x + ox, hz - tr.h);
        ctx.stroke();
      }
      ctx.fillStyle = `hsla(${hu},90%,70%,${0.5 + near * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(tr.x, hz - tr.h, 27 * s, 5 * s, 0, 0, TAU);
      ctx.fill();
      if (near > 0)
        ctx.drawImage(
          this.gl || (this.gl = glow([255, 140, 220], 128)),
          tr.x - 60 * s,
          hz - tr.h - 60 * s,
          120 * s,
          120 * s,
        );
      ctx.restore();
    }
    // fireworks
    if (on && Math.random() < dt * 0.9) this.burst(between(W * 0.1, W * 0.9), between(hz * 0.15, hz * 0.5));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.fw = this.fw.filter((p) => {
      p.vy += 50 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.l -= dt * 0.6;
      if (p.l <= 0) return false;
      ctx.fillStyle = rgb(p.c, p.l);
      ctx.fillRect(p.x, p.y, 2.2, 2.2);
      return true;
    });
    ctx.restore();
    reflect(ctx, stage.cv, stage, hz, 0.42, 'rgba(8,12,34,.45)');
    ctx.strokeStyle = 'rgba(255,220,180,.25)';
    for (let i = 0; i < 14; i++) {
      const yy = hz + 10 + (i * (H - hz)) / 14,
        ww = between(20, 90);
      ctx.beginPath();
      ctx.moveTo(mb - ww + Math.sin(stage.t + i) * 20, yy);
      ctx.lineTo(mb + ww + Math.sin(stage.t + i) * 20, yy);
      ctx.stroke();
    }
  },
};
