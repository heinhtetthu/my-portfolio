// Thailand: Yi Peng lanterns over the temple river. Tap to release a lantern.
import { TAU, between, clamp, glow, reflect } from '../draw.js';

export const scene = {
  init(stage) {
    const { W, H } = stage;
    this.horizon = H * (W < 700 ? 0.48 : 0.7);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
    this.ln =
      this.ln ||
      Array.from({ length: W < 700 ? 10 : 18 }, () =>
        this.lantern(between(0, W), between(H * 0.05, this.horizon), between(0.35, 0.9)),
      );
    this.kr = Array.from({ length: 5 }, () => ({
      x: between(0, W),
      y: this.horizon + between(0.25, 0.85) * (H - this.horizon),
      v: between(6, 14),
    }));
    this.stars = Array.from({ length: 100 }, () => ({
      x: between(0, W),
      y: between(0, this.horizon * 0.8),
      r: between(0.4, 1.3),
      p: between(0, TAU),
    }));
    this.next = 0;
  },
  lantern(x, y, z) {
    return { x, y, z, p: between(0, TAU), v: between(14, 30) };
  },
  tap(stage) {
    for (let i = 0; i < 3; i++)
      this.ln.push(this.lantern(stage.px + between(-30, 30), stage.py + between(-10, 20), between(0.8, 1.1)));
  },
  draw(ctx, stage, dt) {
    const { W, H } = stage,
      hz = this.horizon,
      s = this.scale;
    let g = ctx.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#0e0a26');
    g.addColorStop(0.6, '#3d1638');
    g.addColorStop(1, '#b0563a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz + 4);
    for (const p of this.stars) {
      ctx.fillStyle = `rgba(255,240,220,${0.3 + 0.3 * Math.sin(stage.t * 1.2 + p.p)})`;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    }
    ctx.drawImage(
      this.mg || (this.mg = glow([255, 230, 190], 200)),
      W * 0.2 - 90 * s,
      H * 0.18 - 90 * s,
      180 * s,
      180 * s,
    );
    ctx.fillStyle = '#fff1d8';
    ctx.beginPath();
    ctx.arc(W * 0.2, H * 0.18, 26 * s, 0, TAU);
    ctx.fill();
    // temple: Wat Arun style prangs plus a tiered roof
    const tc = W * (W < 700 ? 0.62 : 0.68),
      sil = '#1e0d1e',
      rim = 'rgba(240,180,90,.55)';
    const prang = (cx, h, w) => {
      ctx.beginPath();
      ctx.moveTo(cx - w, hz);
      const steps = 9;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps,
          ww = w * (1 - f * 0.82) * (1 + 0.06 * Math.sin(i * 1.7)),
          yy = hz - h * f * 0.86;
        ctx.lineTo(cx - ww, yy);
        ctx.lineTo(cx - ww * 0.9, yy - h * 0.04);
      }
      ctx.quadraticCurveTo(cx - w * 0.14, hz - h * 0.98, cx, hz - h);
      ctx.quadraticCurveTo(cx + w * 0.14, hz - h * 0.98, cx + w * 0.18, hz - h * 0.9);
      for (let i = steps; i >= 0; i--) {
        const f = i / steps,
          ww = w * (1 - f * 0.82) * (1 + 0.06 * Math.sin(i * 1.7)),
          yy = hz - h * f * 0.86;
        ctx.lineTo(cx + ww * 0.9, yy - h * 0.04);
        ctx.lineTo(cx + ww, yy);
      }
      ctx.closePath();
      ctx.fillStyle = sil;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillRect(cx - 1 * s, hz - h * 1.12, 2 * s, h * 0.14);
    };
    prang(tc - 150 * s, 190 * s, 34 * s);
    prang(tc + 150 * s, 190 * s, 34 * s);
    prang(tc, 330 * s, 62 * s);
    const rx = W * (W < 700 ? 0.16 : 0.3),
      rw = 120 * s;
    ctx.fillStyle = sil;
    for (let i = 0; i < 3; i++) {
      const y = hz - 40 * s - i * 34 * s,
        w = rw - i * 30 * s;
      ctx.beginPath();
      ctx.moveTo(rx - w, y + 30 * s);
      ctx.lineTo(rx, y - 24 * s);
      ctx.lineTo(rx + w, y + 30 * s);
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rx + w, y + 30 * s);
      ctx.quadraticCurveTo(rx + w + 10 * s, y + 28 * s, rx + w + 12 * s, y + 14 * s);
      ctx.moveTo(rx - w, y + 30 * s);
      ctx.quadraticCurveTo(rx - w - 10 * s, y + 28 * s, rx - w - 12 * s, y + 14 * s);
      ctx.stroke();
    }
    ctx.fillRect(rx - rw * 0.8, hz - 40 * s, rw * 1.6, 44 * s);
    ctx.fillRect(rx - 1, hz - 150 * s, 2, 50 * s);
    ctx.fillStyle = '#160a17';
    ctx.fillRect(0, hz - 6, W, 10);
    reflect(ctx, stage.cv, stage, hz, 0.4, 'rgba(30,10,30,.4)');
    // krathongs on the river
    for (const k of this.kr) {
      k.x += k.v * dt;
      if (k.x > W + 40) k.x = -40;
      const yy = k.y + Math.sin(stage.t * 2 + k.x * 0.03) * 2;
      ctx.drawImage(this.lg || (this.lg = glow([255, 190, 90], 128)), k.x - 40, yy - 48, 80, 80);
      ctx.fillStyle = '#2f6b3a';
      ctx.beginPath();
      ctx.ellipse(k.x, yy, 20, 6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#e3a3b8';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(k.x + i * 6, yy - 5, 4, 7, i * 0.3, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#fff3c0';
      ctx.fillRect(k.x - 1, yy - 16, 2, 8);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.ellipse(k.x, yy - 19 + Math.sin(stage.t * 12 + k.x) * 0.6, 2, 3.5, 0, 0, TAU);
      ctx.fill();
    }
    // lanterns rise
    this.next -= dt;
    if (this.next < 0) {
      this.next = between(0.9, 1.8);
      this.ln.push(this.lantern(between(0, W), H + 20, between(0.35, 0.9)));
    }
    const gl = this.lg;
    this.ln = this.ln.filter((l) => {
      l.p += dt;
      l.y -= l.v * dt * l.z;
      l.x += Math.sin(l.p * 0.8) * 8 * dt + 4 * dt;
      if (l.y < -40) return false;
      const z = l.z * s * 1.1,
        fl = 0.85 + 0.15 * Math.sin(l.p * 9),
        a = clamp(l.y / (H * 0.25), 0, 1);
      ctx.globalAlpha = a;
      ctx.drawImage(gl, l.x - 34 * z, l.y - 30 * z, 68 * z, 68 * z);
      const lg = ctx.createLinearGradient(0, l.y - 16 * z, 0, l.y + 14 * z);
      lg.addColorStop(0, `rgba(255,${(200 * fl) | 0},120,1)`);
      lg.addColorStop(1, 'rgba(230,90,40,1)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(l.x - 11 * z, l.y - 16 * z);
      ctx.quadraticCurveTo(l.x, l.y - 20 * z, l.x + 11 * z, l.y - 16 * z);
      ctx.lineTo(l.x + 8 * z, l.y + 12 * z);
      ctx.lineTo(l.x - 8 * z, l.y + 12 * z);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(l.x, l.y + 10 * z, 2.2 * z, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      return true;
    });
    if (this.ln.length > 90) this.ln.splice(0, this.ln.length - 90);
  },
};
