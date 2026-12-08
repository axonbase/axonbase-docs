/* Provas 4 e 5, desfecho e cartão final: mapa, vetores, a consulta única e a marca. */
(function () {
  const AX = window.AX, E = AX.engine, P = E.pool;
  const { clamp, lerp, ease, smooth, rgba } = AX;
  const TAU = Math.PI * 2, N = P.N, SC = AX.SC;
  const LEAD = 0.3;
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  function ordered(from, salt) {
    const vis = [], rest = [];
    for (let i = 0; i < N; i++) (from.a[i] > 0.5 ? vis : rest).push(i);
    const key = (i) => P.rd[(i * 17 + salt * 31) % N];
    vis.sort((a, b) => key(a) - key(b)); rest.sort((a, b) => key(a) - key(b));
    return vis.concat(rest);
  }
  const burst = (cx, cy, rad) => (i) => { const a = P.rd[(i * 7) % N] * TAU, d = P.rd[(i * 3) % N] * rad; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2]; };
  const T = (t0, extra) => Object.assign({ t0, dur: 1.9, spread: 0.9, ex: AX.spring(0.7, 11), ey: AX.spring(0.7, 11), arc: 0.2, flow: 0.7, aIn: 0.25 }, extra);

  /* ---------- P4: mapa de hexágonos (H3) ---------- */
  const AMBER = AX.MODELS[3].c, MAPC = { x: 1330, y: 540 }, HR = 44;
  const cells = [];
  for (let r = -4; r <= 4; r++) for (let c = -5; c <= 5; c++) {
    const x = (c + (r & 1 ? 0.5 : 0)) * HR * Math.sqrt(3), y = r * HR * 1.5;
    const e = (x * x) / (330 * 330) + (y * y) / (300 * 300);
    if (e < 0.92 + (hash(c, r) - 0.5) * 0.5) {
      const hot = Math.max(0, 1 - Math.hypot(x + 40, y + 30) / 260) + 0.45 * Math.max(0, 1 - Math.hypot(x - 170, y - 150) / 170);
      cells.push({ x: MAPC.x + x, y: MAPC.y + y, d: clamp(hot * 0.9 + hash(r, c) * 0.25), k: Math.hypot(x, y) });
    }
  }
  const mapUser = { x: 1262, y: 548 };
  const STORES = [{ n: 'Centro', x: mapUser.x + 74, y: mapUser.y - 52, inside: 1 }, { n: 'Boa Viagem', x: mapUser.x - 120, y: mapUser.y + 262, inside: 0 }, { n: 'Olinda', x: mapUser.x + 215, y: mapUser.y - 190, inside: 0 }];
  const RING = 232;
  AX.geo = { user: mapUser, stores: STORES, ring: RING };
  const inMap = new Int8Array(N).fill(-1);
  E.next(
    (f, tr, from) => {
      const ord = ordered(from, 4); let n = 0;
      cells.forEach((c, k) => {
        const cnt = 2 + Math.round(c.d * 6);
        for (let m = 0; m < cnt; m++) {
          const i = ord[n++], a = hash(k, m) * TAU, d = Math.sqrt(hash(m, k)) * HR * 0.62;
          f.set(i, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 3.6 + hash(k + m, 3) * 3, AX.tints(AMBER)[(k + m) % 3], 1, 0.9);
          inMap[i] = k;
        }
      });
    },
    T(SC.p4 - LEAD, { spawn: burst(1330, 540, 90), order: (i) => (inMap[i] < 0 ? 1 : cells[inMap[i]].k / 420) })
  );
  const m0 = SC.p4, ringAt = m0 + 3.0;
  AX.layers.push({
    a: SC.p4 - 0.6, b: SC.p5 + 1.2, z: 0,
    draw(ctx, t) {
      const out = 1 - smooth(SC.p5 - 0.1, SC.p5 + 0.9, t);
      if (out <= 0) return;
      ctx.save(); ctx.globalAlpha = out;
      cells.forEach((c) => {
        const u = AX.spring(0.7, 12)(clamp((t - (m0 - 0.2 + c.k / 420 * 0.9)) / 0.9)); if (u <= 0) return;
        const pts = AX.hexPoints(c.x, c.y, HR * 0.97 * u, Math.PI / 6 + Math.PI / 6);
        ctx.beginPath(); pts.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.fillStyle = rgba(AX.mix([255, 255, 255], AMBER, 0.08 + c.d * 0.34), 1); ctx.fill();
        ctx.strokeStyle = 'rgba(205,210,216,0.9)'; ctx.lineWidth = 2; ctx.stroke();
      });
      // raio de 5 km a partir de quem pergunta
      const rr = ease.out4(clamp((t - ringAt) / 0.9)) * RING;
      if (rr > 1) {
        ctx.fillStyle = 'rgba(25,103,210,0.07)'; ctx.beginPath(); ctx.arc(mapUser.x, mapUser.y, rr, 0, TAU); ctx.fill();
        ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 22; ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(25,103,210,0.85)';
        ctx.beginPath(); ctx.arc(mapUser.x, mapUser.y, rr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      // quem pergunta + ondas
      const uIn = AX.spring(0.6, 13)(clamp((t - (m0 + 2.2)) / 0.7));
      for (let w = 0; w < 3; w++) {
        const q = ((t - (m0 + 2.4) - w * 0.55) / 1.6); if (q < 0 || q > 1) continue;
        ctx.strokeStyle = `rgba(25,103,210,${0.5 * (1 - q)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mapUser.x, mapUser.y, 14 + q * 70, 0, TAU); ctx.stroke();
      }
      if (uIn > 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mapUser.x, mapUser.y, 17 * uIn, 0, TAU); ctx.fill(); ctx.fillStyle = '#1967d2'; ctx.beginPath(); ctx.arc(mapUser.x, mapUser.y, 11 * uIn, 0, TAU); ctx.fill(); }
      // lojas
      STORES.forEach((s, k) => {
        const a = AX.spring(0.55, 14)(clamp((t - (m0 + 1.2 + k * 0.22)) / 0.8)); if (a <= 0) return;
        const hit = s.inside ? smooth(ringAt + 0.7, ringAt + 1.1, t) : 0;
        const y = s.y - (1 - a) * 60;
        ctx.save(); ctx.shadowColor = 'rgba(32,33,36,0.3)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
        ctx.fillStyle = s.inside ? rgba(AX.mix(AMBER, [0, 0, 0], 0.25), 1) : '#9aa0a6'; ctx.beginPath(); ctx.arc(s.x, y, (s.inside ? 17 + 4 * hit : 14) * a, 0, TAU); ctx.fill();
        ctx.restore(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, y, 5.5 * a, 0, TAU); ctx.fill();
        if (s.inside && hit > 0) {
          ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(32,33,36,0.7)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(mapUser.x + 14, mapUser.y - 8); ctx.lineTo(lerp(mapUser.x + 14, s.x - 14, hit), lerp(mapUser.y - 8, s.y + 8, hit)); ctx.stroke(); ctx.setLineDash([]);
        }
      });
      ctx.restore();
    },
  });

  /* ---------- P5: espaço de vetores ---------- */
  const VIO = AX.MODELS[4].c;
  const VA = [{ n: 'Graphs', x: 1448, y: 392, s: 0.999 }, { n: 'Vectors', x: 1572, y: 478, s: 0.994 }, { n: 'Maps', x: 1085, y: 690, s: 0.256 }];
  const VQ = { x: 1476, y: 444 };
  AX.vec = { arts: VA, q: VQ };
  const inVec = new Int8Array(N).fill(-1);
  E.next(
    (f, tr, from) => {
      const ord = ordered(from, 5); let n = 0;
      const g = (a, b) => { const u = Math.max(1e-6, hash(a, b)), v = hash(b + 3, a + 1); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
      VA.forEach((a, k) => { const i = ord[n++]; f.set(i, a.x, a.y, 17, AX.mix(VIO, [0, 0, 0], 0.15), 1, 1.0); inVec[i] = 10 + k; });
      VA.forEach((a, k) => { for (let m = 0; m < 64; m++) { const i = ord[n++]; f.set(i, a.x + g(m, k) * 42, a.y + g(k, m + 9) * 40, 3.6 + hash(m, k + 4) * 3.2, AX.tints(VIO)[m % 3], 1, 3); inVec[i] = k; } });
      for (let m = 0; m < 120; m++) { const i = ord[n++]; f.set(i, 990 + hash(m, 21) * 700, 280 + hash(m, 22) * 560, 2.6 + hash(m, 23) * 3, AX.tints(VIO)[m % 3], 0.7, 4); inVec[i] = 5; }
    },
    T(SC.p5 - LEAD, { spawn: burst(1340, 540, 240), order: (i) => (inVec[i] < 0 ? 1 : P.rd[i]) })
  );
  const v0 = SC.p5, qAt = v0 + 2.6;
  AX.layers.push({
    a: SC.p5 - 0.6, b: SC.p6 + 1.2, z: 0,
    draw(ctx, t) {
      const out = 1 - smooth(SC.p6 - 0.1, SC.p6 + 0.9, t);
      if (out <= 0) return;
      ctx.save(); ctx.globalAlpha = out;
      const ax = ease.out3(clamp((t - (v0 - 0.2)) / 1.0));
      ctx.strokeStyle = 'rgba(154,160,166,0.8)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(960, 250); ctx.lineTo(960, lerp(250, 840, ax)); ctx.moveTo(960, 840); ctx.lineTo(lerp(960, 1720, ax), 840); ctx.stroke();
      // consulta vermelha, ondas e linhas até os vizinhos
      const q = AX.spring(0.6, 13)(clamp((t - qAt) / 0.7));
      if (q > 0) {
        for (let w = 0; w < 4; w++) {
          const u = (t - qAt - 0.3 - w * 0.5) / 1.8; if (u < 0 || u > 1) continue;
          ctx.strokeStyle = rgba(AX.RED, 0.5 * (1 - u)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(VQ.x, VQ.y, 16 + u * 190, 0, TAU); ctx.stroke();
        }
        VA.forEach((a, k) => {
          const p = ease.out3(clamp((t - (qAt + 0.9 + k * 0.25)) / 0.7)); if (p <= 0) return;
          const far = k === 2;
          ctx.strokeStyle = far ? 'rgba(154,160,166,0.7)' : rgba(AX.RED, 0.9); ctx.lineWidth = far ? 2.4 : 4; ctx.setLineDash(far ? [4, 11] : []);
          ctx.beginPath(); ctx.moveTo(VQ.x, VQ.y); ctx.lineTo(lerp(VQ.x, a.x, p), lerp(VQ.y, a.y, p)); ctx.stroke(); ctx.setLineDash([]);
        });
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(VQ.x, VQ.y, 19 * q, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba(AX.RED, 1); ctx.beginPath(); ctx.arc(VQ.x, VQ.y, 13 * q, 0, TAU); ctx.fill();
      }
      ctx.restore();
    },
  });

  /* ---------- P6: o motor devolve tudo numa consulta ---------- */
  const OUTC = { x: 470, y: 790 }, PITCH = 34;
  const lat2 = AX.hexLattice(5, PITCH);
  const lastHex = new Int8Array(N).fill(-1);
  E.next(
    (f, tr, from) => {
      const ord = ordered(from, 6);
      lat2.forEach((p, n) => {
        const i = ord[n], g = P.grp[i] , c = AX.tints(AX.MODELS[(n * 7 + p[2]) % 5].c)[P.tint[i]];
        f.set(i, OUTC.x + p[0], OUTC.y + p[1], 12.5, c, 1, 1.0); lastHex[i] = p[2];
      });
    },
    T(SC.p6 - LEAD, { spawn: burst(OUTC.x, OUTC.y, 60), order: (i) => (lastHex[i] < 0 ? 1 : lastHex[i] / 5), spread: 0.8 })
  );
  const p6 = SC.p6;
  const FIELDS = [{ y: 664, m: 0 }, { y: 736, m: 2 }, { y: 808, m: 3 }, { y: 880, m: 4 }]; // linhas do resultado
  AX.FIELDS = FIELDS;
  AX.mods.push((i, s, t) => {
    const k = lastHex[i]; if (k < 0 || t < p6 + 1.8 || t > SC.p7) return;
    const d = t - (p6 + 3.0 + k * 0.09); s.r *= 1 + 0.4 * Math.exp(-(d * d) / 0.03);
  });
  AX.layers.push({
    a: SC.p6 - 0.4, b: SC.p7 + 1, z: 1,
    draw(ctx, t) {
      const out = 1 - smooth(SC.p7 - 0.3, SC.p7 + 0.7, t);
      if (out <= 0) return;
      ctx.save(); ctx.globalAlpha = out;
      FIELDS.forEach((f, k) => {
        const on = smooth(p6 + 3.1 + k * 0.28, p6 + 3.5 + k * 0.28, t); if (on <= 0) return;
        const col = AX.MODELS[f.m].c, x0 = OUTC.x + 175, y0 = OUTC.y, x1 = 846, y1 = f.y;
        for (let m = 0; m < 9; m++) {
          const s = ((t * 0.55 + m / 9 + k * 0.21) % 1), e = ease.inOut2(s);
          const cx = lerp(x0, x1, e), cy = lerp(y0, y1, e) + Math.sin(e * Math.PI) * (k % 2 ? -42 : 42) * (1 - Math.abs(e - 0.5) * 1.2);
          ctx.fillStyle = rgba(col, 0.8 * on * Math.sin(Math.PI * clamp(s * 1.05))); ctx.beginPath(); ctx.arc(cx, cy, 4.4, 0, TAU); ctx.fill();
        }
      });
      ctx.restore();
    },
  });

  /* ---------- P7: a marca ---------- */
  const MARK = { x: 960, y: 392, s: 168 };
  AX.MARK = MARK;
  const fin = SC.p7;
  E.next(
    (f, tr, from) => {
      for (let i = 0; i < N; i++) if (from.a[i] > 0.5) f.set(i, MARK.x, MARK.y, 6, null, 1, 0);
    },
    T(fin - 0.2, { dur: 1.5, spread: 0.7, ex: ease.inOut3, ey: ease.inOut3, arc: 0.5, flow: 0.4, vanishAt: 0.86, order: (i, a) => (lastHex[i] < 0 ? 1 : lastHex[i] / 5) })
  );
  const landAt = fin + 1.7;
  AX.layers.push({
    a: SC.p7 - 0.2, b: SC.end + 1, z: 1,
    draw(ctx, t) {
      const u = AX.spring(0.5, 14)(clamp((t - landAt) / 0.9)); if (u <= 0) return;
      const s = MARK.s * u, x = MARK.x - s / 2, y = MARK.y - s / 2;
      for (let r = 0; r < 3; r++) {
        const q = (t - landAt - r * 0.16) / 1.2; if (q < 0 || q > 1) continue;
        ctx.strokeStyle = `rgba(25,103,210,${0.45 * (1 - q)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(MARK.x, MARK.y, s * 0.55 + q * 240, 0, TAU); ctx.stroke();
      }
      ctx.save(); ctx.shadowColor = 'rgba(25,103,210,0.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#1967d2'; AX.roundRect(ctx, x, y, s, s, s * 0.22); ctx.fill(); ctx.restore();
      // o "A" da marca (path do favicon, viewBox 32)
      const k = s / 32; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(16, 6); ctx.lineTo(7, 26); ctx.lineTo(11.4, 26); ctx.lineTo(16, 15.8); ctx.lineTo(20.6, 26); ctx.lineTo(25, 26); ctx.closePath(); ctx.fill(); ctx.restore();
    },
  });

  /* ---------- câmera: um empurrão lento por cena, alternando entrar e sair ---------- */
  const starts = [0, SC.p1, SC.p2, SC.p3, SC.p4, SC.p5, SC.p6, SC.p7, SC.end];
  AX.camera = starts.map((t, k) => ({ t, z: k % 2 ? 1.045 : 1.0, x: 0, y: k % 2 ? -8 : 0 }));
  AX.camera[0].z = 1.0; AX.camera[1].z = 1.0;
})();
