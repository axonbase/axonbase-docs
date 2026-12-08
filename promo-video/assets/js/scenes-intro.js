/* Abertura: chuva de dados, cinco bancos de dados separados, a tensão, o corte e o hexágono. */
(function () {
  const AX = window.AX, E = AX.engine, P = E.pool;
  const { clamp, lerp, ease, smooth, hex } = AX;
  const TAU = Math.PI * 2;
  AX.layers = AX.layers || [];
  AX.mods = AX.mods || [];

  /* ---------- geometria dos tubos ---------- */
  const TUBE = {
    x: [360, 660, 960, 1260, 1560],
    w: 172, bottom: 810, h: 430,
    level: [0.8, 0.66, 0.88, 0.6, 0.74],
  };
  AX.TUBE = TUBE;
  const CUT = AX.bar(7); // 16.84: o único corte seco do filme
  AX.CUT = CUT;
  const FALL = { t0: 0.2, dur: 2.5, spread: 2.6, vanish: 0.93 };
  const landT = FALL.t0 + FALL.vanish * FALL.dur;

  TUBE.levelAt = (k, t) => TUBE.level[k] * clamp((t - landT) / FALL.spread);

  /* ---------- F0: nuvem de bolhas no alto ---------- */
  E.start((f) => {
    for (let i = 0; i < P.N; i++) {
      const x = P.rd[(i * 7) % P.N] * 1920, y = -800 + P.rd[(i * 13) % P.N] * 1100;
      f.set(i, x, y, P.base[i] * 1.15, P.color(i), 1, 9);
    }
  });

  /* ---------- F1: cada grupo cai no seu tubo ---------- */
  E.next(
    (f) => {
      for (let i = 0; i < P.N; i++) {
        const k = P.grp[i];
        const x = TUBE.x[k] + (P.rd[(i * 3) % P.N] - 0.5) * TUBE.w * 0.6;
        const surf = TUBE.bottom - TUBE.level[k] * TUBE.h * P.rank[i];
        f.set(i, x, surf - 4, P.base[i] * 0.55, P.color(i), 1, 0);
      }
    },
    { t0: FALL.t0, dur: FALL.dur, spread: FALL.spread, ex: ease.out3, ey: ease.in2, arc: 0.05, flow: 0.25, vanishAt: FALL.vanish }
  );

  /* ---------- F2: o hexágono do motor ---------- */
  const HEX = { cx: 960, cy: 452, pitch: 60, rings: 5 };
  AX.HEX = HEX;
  const lattice = AX.hexLattice(HEX.rings, HEX.pitch);
  const hexRing = new Int8Array(P.N).fill(-1);
  AX.hexRing = hexRing;
  const weights = [0.26, 0.2, 0.2, 0.17, 0.17];
  const pick = (u) => { let s = 0; for (let g = 0; g < 5; g++) { s += weights[g]; if (u <= s) return g; } return 0; };
  const HEXT = { t0: CUT + 0.08, dur: 2.3, spread: 1.0 };
  AX.HEXT = HEXT;
  E.next(
    (f) => {
      lattice.forEach((p, n) => {
        const i = n * 11 % P.N; // índice espalhado, sempre os mesmos pontos
        const g = pick(P.rd[(i * 5) % P.N]);
        const tint = AX.tints(AX.MODELS[g].c)[P.tint[i]];
        f.set(i, HEX.cx + p[0], HEX.cy + p[1], 22 + (P.rd[i] - 0.5) * 3, tint, 1, 1.6);
        hexRing[i] = p[2];
      });
    },
    {
      ...HEXT, order: (i) => (hexRing[i] < 0 ? 1 : hexRing[i] / HEX.rings), ex: AX.spring(0.62, 12), ey: AX.spring(0.62, 12), arc: 0.22, flow: 0.8, aIn: 0.2,
      spawn: (i) => { const a = P.rd[i] * TAU, R = 1150 + P.rd[(i * 3) % P.N] * 500; return [HEX.cx + Math.cos(a) * R, HEX.cy + Math.sin(a) * R, P.base[i]]; },
    }
  );

  /* pulso que atravessa o hexágono: do centro para fora, uma vez por compasso */
  const pulses = [AX.bar(8), AX.bar(9) + 0.0, AX.bar(10) - 0.6];
  AX.mods.push((i, s, t) => {
    const k = hexRing[i];
    if (k < 0 || t < HEXT.t0 + 2.2) return;
    let g = 0;
    for (const p of pulses) { const d = t - (p + k * 0.085); g += Math.exp(-(d * d) / 0.02); }
    s.r *= 1 + 0.38 * g;
    s.a = Math.min(1, s.a + 0.0);
  });

  /* ---------- camada: tubos, líquido e cola ---------- */
  function tubePath(ctx, cx, shake) {
    const hw = TUBE.w / 2, top = TUBE.bottom - TUBE.h, rb = TUBE.bottom - hw;
    ctx.beginPath();
    ctx.moveTo(cx - hw + shake, top);
    ctx.lineTo(cx - hw + shake, rb);
    ctx.arc(cx + shake, rb, hw, Math.PI, 0, true);
    ctx.lineTo(cx + hw + shake, top);
  }

  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 2], [1, 3], [2, 4], [0, 4], [1, 4]];
  const linkStart = (n) => 8.0 + n * 0.55;
  const mouthY = TUBE.bottom - TUBE.h - 16;
  function linkPoint(a, b, s) { // curva em arco por cima dos tubos
    const x0 = TUBE.x[a], x1 = TUBE.x[b], peak = 70 + 52 * (b - a);
    const x = lerp(x0, x1, s), y = mouthY - peak * 4 * s * (1 - s);
    return [x, y];
  }

  function drawTubes(ctx, t) {
    const appear = smooth(0, 0.9, t);
    const tension = smooth(12.6, 16.4, t);
    const hw = TUBE.w / 2;
    for (let k = 0; k < 5; k++) {
      const shake = Math.sin(t * 71 + k) * 2.4 * smooth(14.6, 16.6, t);
      const cx = TUBE.x[k];
      ctx.save();
      ctx.globalAlpha = appear;
      const lev = TUBE.levelAt(k, t), col = AX.MODELS[k].c;
      if (lev > 0.002) {
        tubePath(ctx, cx, shake); ctx.closePath(); ctx.save(); ctx.clip();
        const surf = TUBE.bottom - lev * TUBE.h;
        const act = Math.sin(Math.PI * clamp((t - landT) / FALL.spread));
        const amp = 2.4 + 6 * act + 5 * tension * (0.6 + 0.4 * Math.sin(t * 9 + k));
        ctx.beginPath();
        ctx.moveTo(cx - hw - 4 + shake, TUBE.bottom + 4);
        for (let x = cx - hw - 4; x <= cx + hw + 4; x += 6) {
          const y = surf + Math.sin(x * 0.045 + t * 2.7 + k * 1.7) * amp + Math.sin(x * 0.11 - t * 3.5 + k) * amp * 0.45;
          ctx.lineTo(x + shake, y);
        }
        ctx.lineTo(cx + hw + 4 + shake, TUBE.bottom + 4); ctx.closePath();
        ctx.fillStyle = AX.rgba(AX.mix(col, [0, 0, 0], 0.06), 0.96); ctx.fill();
        // faixa clara na superfície, como na referência
        ctx.lineWidth = 7; ctx.strokeStyle = AX.rgba(AX.mix(col, [255, 255, 255], 0.35), 0.9);
        ctx.beginPath();
        for (let x = cx - hw - 4; x <= cx + hw + 4; x += 6) {
          const y = surf + Math.sin(x * 0.045 + t * 2.7 + k * 1.7) * amp + Math.sin(x * 0.11 - t * 3.5 + k) * amp * 0.45;
          x === cx - hw - 4 ? ctx.moveTo(x + shake, y) : ctx.lineTo(x + shake, y);
        }
        ctx.stroke();
        ctx.restore();
      }
      tubePath(ctx, cx, shake);
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(150,160,172,0.9)'; ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.moveTo(cx + hw - 20 + shake, TUBE.bottom - TUBE.h + 30); ctx.lineTo(cx + hw - 20 + shake, TUBE.bottom - TUBE.h + 130); ctx.stroke();
      ctx.restore();
    }
  }

  function drawGlue(ctx, t) {
    const red = smooth(13.2, 16.2, t);
    links.forEach(([a, b], n) => {
      const p = clamp((t - linkStart(n)) / 0.6);
      if (p <= 0) return;
      const pe = ease.out3(p);
      ctx.save();
      ctx.lineWidth = 2.6; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -t * 36;
      ctx.strokeStyle = AX.rgba(AX.mix(AX.GRAY, AX.RED, red), 0.85);
      ctx.beginPath();
      const steps = 40;
      for (let s = 0; s <= steps * pe; s++) { const q = linkPoint(a, b, s / steps); s ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
      ctx.stroke(); ctx.restore();
      // pontos vermelhos de sincronização indo e voltando
      const count = Math.floor(1 + 6 * smooth(linkStart(n), 15.6, t) + 14 * smooth(15.2, 16.7, t));
      const speed = 0.28 + 0.45 * smooth(11, 16.5, t);
      for (let m = 0; m < count; m++) {
        const ph = (m * 0.6180339 + n * 0.37) % 1;
        const raw = (t * speed + ph) % 2;
        const s = raw < 1 ? raw : 2 - raw;
        if (pe < 1 && s > pe) continue;
        const q = linkPoint(a, b, ease.inOut2(s));
        const jit = 2.2 * smooth(12, 16.4, t);
        const x = q[0] + Math.sin(t * 23 + m * 5 + n) * jit, y = q[1] + Math.cos(t * 19 + m * 3) * jit;
        ctx.fillStyle = AX.rgba(AX.RED, 0.9); ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill();
      }
    });
  }

  AX.layers.push({ a: 0, b: CUT, draw: drawTubes, z: 0 });
  AX.layers.push({ a: 7.0, b: CUT, draw: drawGlue, z: 2 });
})();
