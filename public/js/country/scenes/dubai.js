// Dubai: desert at golden hour. Drag to move the sun.
import { TAU, between, clamp, glow, mix, randomWindows, rgb } from '../draw.js';

export const scene = {
  init(stage) {
    const { W, H } = stage;
    this.horizon = H * (W < 700 ? 0.5 : 0.62);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.25;
    this.sunT = this.sunT ?? 0.42;
    this.sand = Array.from({ length: W < 700 ? 70 : 150 }, () => ({
      x: between(0, W),
      y: between(this.horizon, H),
      v: between(20, 60),
      a: between(0.2, 0.7),
      r: between(0.6, 1.8),
    }));
    this.stars = Array.from({ length: 120 }, () => ({
      x: between(0, W),
      y: between(0, this.horizon * 0.9),
      r: between(0.4, 1.4),
      p: between(0, TAU),
    }));
    this.towers = [];
    const s = this.scale;
    let px = W * (W < 700 ? 0.25 : 0.5);
    while (px < W * 1.02) {
      const w = between(22, 46) * s,
        h = between(60, 190) * s;
      this.towers.push({ x: px, w, h, win: randomWindows(40) });
      px += w + between(4, 14) * s;
    }
    this.camels = [0, 1, 2].map((i) => ({ x: W * (W < 700 ? 0.5 : 0.62) - i * 60 * s, ph: i * 1.3 }));
  },
  drag(stage) {
    this.sunT = clamp((stage.px / stage.W - 0.12) / 0.76, 0, 1);
  },
  dune(i, xx, stage) {
    const { H } = stage,
      hz = this.horizon,
      base = [hz + 12, hz + (H - hz) * 0.38, hz + (H - hz) * 0.7][i],
      amp = [16, 28, 34][i],
      par = (stage.mx - 0.5) * [10, 24, 46][i];
    return (
      base +
      Math.sin((xx + par) * [0.004, 0.0032, 0.0026][i] + i * 2) * amp +
      Math.sin((xx + par) * [0.011, 0.008, 0.006][i] + i) * amp * 0.35
    );
  },
  draw(ctx, stage, dt) {
    const { W, H } = stage,
      hz = this.horizon,
      s = this.scale,
      t = this.sunT;
    const night = clamp((t - 0.62) / 0.3, 0, 1),
      gold = 1 - Math.abs(t - 0.6) / 0.35;
    const top =
      t < 0.6 ? mix([96, 150, 200], [58, 70, 118], t / 0.6) : mix([58, 70, 118], [8, 12, 32], (t - 0.6) / 0.4);
    const low =
      t < 0.6 ? mix([236, 214, 180], [248, 168, 96], t / 0.6) : mix([248, 168, 96], [44, 36, 66], (t - 0.6) / 0.4);
    let g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, rgb(top));
    g.addColorStop(1, rgb(low));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz + 40);
    if (night > 0)
      for (const p of this.stars) {
        ctx.fillStyle = `rgba(255,246,225,${night * (0.5 + 0.5 * Math.sin(stage.t * 1.5 + p.p))})`;
        ctx.fillRect(p.x, p.y, p.r, p.r);
      }
    // sun / moon on an arc
    const sx = W * (0.12 + 0.76 * t),
      sy = hz - hz * 0.78 * Math.sin(Math.PI * clamp(1 - t * 0.92, 0, 1) * 0.55 + 0.15) + night * hz * 0.5,
      sr = 46 * s;
    ctx.drawImage(this.sg || (this.sg = glow([255, 214, 150], 256)), sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
    ctx.fillStyle = rgb(mix([255, 246, 220], [255, 196, 120], clamp(gold, 0, 1)));
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fill();
    if (stage.on) {
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(sx, sy, sr + 12 + Math.sin(stage.t * 3) * 3, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // skyline: towers, Burj Khalifa, Burj Al Arab, Museum of the Future
    const sil = rgb(mix(mix([150, 130, 130], [96, 70, 80], clamp(t / 0.6, 0, 1)), [18, 18, 38], night));
    ctx.fillStyle = sil;
    for (const b of this.towers) {
      ctx.fillRect(b.x, hz - b.h, b.w, b.h + 20);
      if (night > 0.05) {
        ctx.fillStyle = `rgba(255,214,140,${night * 0.85})`;
        let k = 0;
        for (let yy = hz - b.h + 8 * s; yy < hz - 6; yy += 11 * s)
          for (let xx = b.x + 5 * s; xx < b.x + b.w - 6 * s; xx += 9 * s) {
            if (b.win[k++ % 40] > 0.55) ctx.fillRect(xx, yy, 3 * s, 4 * s);
          }
        ctx.fillStyle = sil;
      }
    }
    const bk = W * (W < 700 ? 0.55 : 0.7),
      bh = Math.min(hz * 0.86, 560 * s);
    ctx.beginPath();
    ctx.moveTo(bk - 46 * s, hz + 20);
    [
      [-46, 0.0],
      [-40, 0.22],
      [-32, 0.22],
      [-30, 0.42],
      [-22, 0.42],
      [-20, 0.6],
      [-13, 0.6],
      [-11, 0.75],
      [-6, 0.75],
      [-4, 0.88],
      [-1.5, 0.88],
      [0, 1],
    ].forEach(([dx, f]) => ctx.lineTo(bk + dx * s, hz - bh * f));
    [
      [1.5, 0.88],
      [4, 0.88],
      [6, 0.78],
      [11, 0.78],
      [13, 0.64],
      [20, 0.64],
      [22, 0.48],
      [30, 0.48],
      [32, 0.3],
      [40, 0.3],
      [46, 0.0],
    ].forEach(([dx, f]) => ctx.lineTo(bk + dx * s, hz - bh * f));
    ctx.lineTo(bk + 46 * s, hz + 20);
    ctx.fill();
    if (night > 0.05) {
      ctx.fillStyle = `rgba(255,240,210,${night})`;
      for (let f = 0.05; f < 0.86; f += 0.035) ctx.fillRect(bk - 2 * s, hz - bh * f, 4 * s, 1.6 * s);
      ctx.fillStyle = `rgba(255,80,80,${(Math.sin(stage.t * 4) > 0.2) * night})`;
      ctx.beginPath();
      ctx.arc(bk, hz - bh - 2, 2.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = sil;
    }
    const ba = W * 0.88;
    ctx.beginPath();
    ctx.moveTo(ba - 30 * s, hz + 10);
    ctx.lineTo(ba - 30 * s, hz - 210 * s);
    ctx.quadraticCurveTo(ba + 40 * s, hz - 150 * s, ba + 44 * s, hz + 10);
    ctx.fill();
    ctx.fillRect(ba - 36 * s, hz - 232 * s, 4 * s, 240 * s);
    const mf = W * (W < 700 ? 0.32 : 0.56);
    ctx.save();
    ctx.translate(mf, hz - 44 * s);
    ctx.scale(1, 0.8);
    ctx.beginPath();
    ctx.ellipse(0, 0, 46 * s, 40 * s, 0, 0, TAU);
    ctx.ellipse(-4 * s, 0, 26 * s, 20 * s, 0, 0, TAU, true);
    ctx.fill('evenodd');
    ctx.restore();
    // dunes
    const dc = [
      [0, [226, 186, 128]],
      [1, [208, 150, 92]],
      [2, [178, 112, 70]],
    ];
    dc.forEach(([i, col], k) => {
      const c = mix(mix(col, mix(col, [255, 150, 80], 0.25), clamp(gold, 0, 1)), [34 + k * 4, 28, 46], night * 0.9);
      ctx.fillStyle = rgb(c);
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let xx = 0; xx <= W + 10; xx += 10) ctx.lineTo(xx, this.dune(i, xx, stage));
      ctx.lineTo(W, H);
      ctx.fill();
      // camels walk along the middle ridge
      if (i === 1) {
        for (const m of this.camels) {
          m.x += dt * 14 * s;
          if (m.x > W + 80 * s) m.x = -80 * s;
          this.camel(
            ctx,
            m.x,
            this.dune(1, m.x, stage),
            s * 0.9,
            stage.t + m.ph,
            rgb(mix([70, 44, 36], [14, 12, 26], night)),
          );
        }
      }
    });
    // blowing sand; the pointer pushes it away
    ctx.fillStyle = `rgba(255,236,200,1)`;
    for (const p of this.sand) {
      p.x += p.v * dt;
      if (p.x > W) p.x = 0;
      if (stage.on) {
        const dx = p.x - stage.px,
          dy = p.y - stage.py,
          d = dx * dx + dy * dy;
        if (d < 9000) {
          p.x += dx * 0.06;
          p.y += dy * 0.06;
        }
      }
      p.y += Math.sin(stage.t * 2 + p.x * 0.02) * 0.2;
      if (p.y < hz - 20 || p.y > H) p.y = between(hz, H);
      ctx.globalAlpha = p.a * (1 - night * 0.6);
      ctx.fillRect(p.x, p.y, p.r * 2, p.r);
    }
    ctx.globalAlpha = 1;
  },
  camel(ctx, cx, cy, s, t, col) {
    ctx.save();
    ctx.translate(cx, cy - 30 * s);
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.2 * s;
    ctx.lineCap = 'round';
    const sw = Math.sin(t * 5) * 5 * s;
    [
      [-12, sw],
      [-6, -sw],
      [10, -sw],
      [15, sw],
    ].forEach(([lx, o]) => {
      ctx.beginPath();
      ctx.moveTo(lx * s, 4 * s);
      ctx.lineTo(lx * s + o, 30 * s);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.ellipse(0, 0, 20 * s, 9 * s, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-2 * s, -8 * s, 10 * s, 8 * s, 0, Math.PI, TAU);
    ctx.fill();
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(17 * s, -2 * s);
    ctx.quadraticCurveTo(26 * s, -4 * s, 27 * s, -18 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(31 * s, -19 * s, 6 * s, 3.4 * s, 0.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
};
