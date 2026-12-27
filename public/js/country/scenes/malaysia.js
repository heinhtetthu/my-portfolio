// Malaysia: KL skyline from the rainforest. Fireflies follow you, tap to bloom a bunga raya.
import { TAU, between, glow } from '../draw.js';

export const scene = {
  init(stage) {
    const { W, H } = stage;
    this.horizon = H * (W < 700 ? 0.52 : 0.72);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
    this.ff = Array.from({ length: W < 700 ? 70 : 140 }, () => ({
      x: between(0, W),
      y: between(H * 0.2, H),
      vx: 0,
      vy: 0,
      p: between(0, TAU),
    }));
    this.bl = this.bl || [];
    this.hills = [0, 1, 2].map(() => Array.from({ length: 40 }, () => between(0.6, 1)));
  },
  tap(stage) {
    this.bl.push({ x: stage.px, y: stage.py, t: 0, r: between(0, TAU) });
    for (const f of this.ff) {
      const dx = f.x - stage.px,
        dy = f.y - stage.py,
        d = Math.hypot(dx, dy) + 1;
      if (d < 200) {
        f.vx += (dx / d) * 120;
        f.vy += (dy / d) * 120;
      }
    }
  },
  draw(ctx, stage, dt) {
    const { W, H } = stage,
      hz = this.horizon,
      s = this.scale;
    let g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#061a1e');
    g.addColorStop(0.6, '#0f3a3a');
    g.addColorStop(1, '#d08a4e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz + 5);
    // crescent moon
    const mx = W * (W < 700 ? 0.88 : 0.7),
      my = H * 0.13;
    ctx.fillStyle = '#f6ead0';
    ctx.beginPath();
    ctx.arc(mx, my, 30 * s, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0a2629';
    ctx.beginPath();
    ctx.arc(mx + 12 * s, my - 6 * s, 27 * s, 0, TAU);
    ctx.fill();
    // KL Tower
    const kt = W * (W < 700 ? 0.86 : 0.92),
      kb = hz;
    ctx.fillStyle = '#19323a';
    ctx.fillRect(kt - 6 * s, kb - 300 * s, 12 * s, 300 * s);
    ctx.beginPath();
    ctx.ellipse(kt, kb - 300 * s, 30 * s, 18 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(kt - 1.5 * s, kb - 390 * s, 3 * s, 90 * s);
    ctx.fillStyle = 'rgba(255,220,150,.8)';
    ctx.fillRect(kt - 28 * s, kb - 302 * s, 56 * s, 3 * s);
    ctx.fillStyle = `rgba(255,70,70,${Math.sin(stage.t * 3) > 0 ? 1 : 0.2})`;
    ctx.beginPath();
    ctx.arc(kt, kb - 392 * s, 3, 0, TAU);
    ctx.fill();
    // Petronas Twin Towers
    const pt = W * (W < 700 ? 0.6 : 0.8);
    for (const side of [-1, 1]) {
      const cx = pt + side * 58 * s;
      this.petronas(ctx, cx, hz, s);
    }
    ctx.fillStyle = '#b9c8d4';
    ctx.fillRect(pt - 46 * s, hz - 235 * s, 92 * s, 7 * s);
    ctx.strokeStyle = '#9fb1bf';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(pt - 20 * s, hz - 200 * s);
    ctx.lineTo(pt, hz - 232 * s);
    ctx.lineTo(pt + 20 * s, hz - 200 * s);
    ctx.stroke();
    // rainforest hills
    ['#123c33', '#0c2e27', '#071f1a'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, H);
      const par = (stage.mx - 0.5) * (i + 1) * 14,
        b = hz + i * (H - hz) * 0.28;
      for (let k = 0; k <= 40; k++) {
        const xx = (k / 40) * W;
        ctx.lineTo(xx, b - this.hills[i][k % 40] * 30 * s - Math.sin(k * 0.9 + i + par * 0.02) * 10 * s);
      }
      ctx.lineTo(W, H);
      ctx.fill();
    });
    // big leaves at the edges, swaying
    this.leaf(ctx, -20, H * 0.92, s * 2.2, -0.9 + Math.sin(stage.t * 0.8) * 0.05);
    this.leaf(ctx, 40 * s, H + 10, s * 1.8, -0.5 + Math.sin(stage.t * 0.7 + 1) * 0.05);
    this.leaf(ctx, W + 20, H * 0.9, s * 2.1, Math.PI + 0.85 + Math.sin(stage.t * 0.9) * 0.05);
    this.leaf(ctx, W - 60 * s, H + 20, s * 1.6, Math.PI + 0.45 + Math.sin(stage.t * 0.6 + 2) * 0.05);
    // wau bulan kite drifting
    const kx = W * (0.13 + 0.05 * Math.sin(stage.t * 0.15)) + (stage.mx - 0.5) * 60,
      ky = H * (W < 700 ? 0.16 : 0.3) + Math.sin(stage.t * 0.7) * 12;
    this.wau(ctx, kx, ky, s * 1.1, Math.sin(stage.t * 0.9) * 0.12);
    ctx.strokeStyle = 'rgba(255,240,210,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(kx, ky + 40 * s);
    ctx.quadraticCurveTo(kx + 40, H * 0.6, kx + 120, H);
    ctx.stroke();
    // fireflies
    const sp = this.sp || (this.sp = glow([220, 255, 140], 48));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of this.ff) {
      f.p += dt;
      f.vx += Math.cos(f.p * 1.3 + f.y * 0.01) * 14 * dt;
      f.vy += Math.sin(f.p * 1.1 + f.x * 0.01) * 14 * dt;
      if (stage.on) {
        const dx = stage.px - f.x,
          dy = stage.py - f.y,
          d = Math.hypot(dx, dy) + 1;
        if (d < 260) {
          f.vx += (dx / d) * 60 * dt * (1 - d / 260) * 4;
          f.vy += (dy / d) * 60 * dt * (1 - d / 260) * 4;
        }
      }
      f.vx *= 0.97;
      f.vy *= 0.97;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.x < -20) f.x = W + 20;
      if (f.x > W + 20) f.x = -20;
      if (f.y < H * 0.1) f.vy += 4;
      if (f.y > H) f.vy -= 6;
      const a = 0.4 + 0.6 * Math.max(0, Math.sin(f.p * 2.4));
      ctx.globalAlpha = a;
      ctx.drawImage(sp, f.x - 12, f.y - 12, 24, 24);
    }
    ctx.restore();
    // hibiscus (bunga raya) blooms where you tap
    this.bl = this.bl.filter((b) => {
      b.t += dt;
      if (b.t > 3.2) return false;
      const k = Math.min(1, b.t / 0.6),
        a = b.t > 2.2 ? 1 - (b.t - 2.2) : 1;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r + b.t * 0.2);
      for (let i = 0; i < 5; i++) {
        ctx.rotate(TAU / 5);
        ctx.fillStyle = '#d4202f';
        ctx.beginPath();
        ctx.ellipse(0, -20 * k, 13 * k, 21 * k, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,0,20,.5)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -34 * k);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath();
      ctx.arc(0, 0, 4 * k, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffd34d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14 * k, -22 * k);
      ctx.stroke();
      ctx.restore();
      return true;
    });
  },
  petronas(ctx, cx, hz, s) {
    const tiers = [
        [30, 0],
        [27, 0.35],
        [23, 0.55],
        [19, 0.68],
        [15, 0.78],
        [10, 0.86],
        [6, 0.92],
      ],
      H = 330 * s;
    const gr = ctx.createLinearGradient(cx - 30 * s, 0, cx + 30 * s, 0);
    gr.addColorStop(0, '#5c7180');
    gr.addColorStop(0.5, '#c9d6df');
    gr.addColorStop(1, '#4a5d6b');
    ctx.fillStyle = gr;
    tiers.forEach(([w, f], i) => {
      const nf = tiers[i + 1] ? tiers[i + 1][1] : 0.95;
      ctx.fillRect(cx - w * s, hz - H * nf, w * 2 * s, H * (nf - f) + 1);
    });
    ctx.fillRect(cx - 1.2 * s, hz - H * 1.18, 2.4 * s, H * 0.24);
    ctx.fillStyle = 'rgba(255,236,190,.6)';
    for (let f = 0.05; f < 0.9; f += 0.03) {
      const w = f < 0.35 ? 26 : f < 0.55 ? 23 : f < 0.68 ? 19 : f < 0.78 ? 15 : 10;
      ctx.fillRect(cx - w * s, hz - H * f, w * 2 * s, 1.1 * s);
    }
  },
  leaf(ctx, bx, by, s, rot) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = '#04140f';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(60 * s, -60 * s, 170 * s, -10 * s);
    ctx.quadraticCurveTo(70 * s, 30 * s, 0, 0);
    ctx.fill();
    ctx.strokeStyle = '#0b2a20';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(80 * s, -20 * s, 168 * s, -10 * s);
    ctx.stroke();
    ctx.restore();
  },
  wau(ctx, cx, cy, s, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(r);
    ctx.fillStyle = '#e8b23a';
    ctx.strokeStyle = '#7a1d1d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -34 * s);
    ctx.quadraticCurveTo(10 * s, -22 * s, 4 * s, -12 * s);
    ctx.quadraticCurveTo(48 * s, -14 * s, 52 * s, 4 * s);
    ctx.quadraticCurveTo(26 * s, 0, 6 * s, 8 * s);
    ctx.lineTo(4 * s, 20 * s);
    ctx.quadraticCurveTo(30 * s, 22 * s, 34 * s, 40 * s);
    ctx.quadraticCurveTo(14 * s, 30 * s, 0, 32 * s);
    ctx.quadraticCurveTo(-14 * s, 30 * s, -34 * s, 40 * s);
    ctx.quadraticCurveTo(-30 * s, 22 * s, -4 * s, 20 * s);
    ctx.lineTo(-6 * s, 8 * s);
    ctx.quadraticCurveTo(-26 * s, 0, -52 * s, 4 * s);
    ctx.quadraticCurveTo(-48 * s, -14 * s, -4 * s, -12 * s);
    ctx.quadraticCurveTo(-10 * s, -22 * s, 0, -34 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b8282e';
    ctx.beginPath();
    ctx.arc(0, -2 * s, 5 * s, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
};
