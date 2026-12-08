/* Provas 1 a 3: documentos, tabelas e grafo. Cada cena nasce dos mesmos pontos do hexágono. */
(function () {
  const AX = window.AX, E = AX.engine, P = E.pool;
  const { clamp, lerp, ease, smooth, hex, rgba } = AX;
  const TAU = Math.PI * 2, N = P.N;

  /* ---------- tempos: um compasso = 2,4 s ---------- */
  const SC = (AX.SC = {
    p1: AX.bar(10), p2: AX.bar(13), p3: AX.bar(16), p4: AX.bar(19), p5: AX.bar(22), p6: AX.bar(25), p7: AX.bar(28), end: AX.bar(31),
  });
  const LEAD = 0.3; // as formações começam um pouco antes da cena
  AX.scAlpha = (a0, a1, b0, b1, t) => smooth(a0, a1, t) * (1 - smooth(b0, b1, t));

  /* ---------- utilidades ---------- */
  function ordered(from, salt) {
    const vis = [], rest = [];
    for (let i = 0; i < N; i++) (from.a[i] > 0.5 ? vis : rest).push(i);
    const key = (i) => P.rd[(i * 17 + salt * 31) % N];
    vis.sort((a, b) => key(a) - key(b)); rest.sort((a, b) => key(a) - key(b));
    return vis.concat(rest);
  }
  const burst = (cx, cy, rad) => (i) => { const a = P.rd[(i * 7) % N] * TAU, d = P.rd[(i * 3) % N] * rad; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2]; };
  const T = (t0, extra) => Object.assign({ t0, dur: 1.9, spread: 0.9, ex: AX.spring(0.7, 11), ey: AX.spring(0.7, 11), arc: 0.2, flow: 0.7, aIn: 0.25 }, extra);

  /* ---------- P1: documentos ---------- */
  const DOC = AX.MODELS[0].c;
  const cards = [
    { cx: 1085, cy: 585, rot: -0.1, at: 0.0, rows: [[3, [4]], [4, [6]], [4, [3, 5]], [5, [4, 2]]] },
    { cx: 1325, cy: 520, rot: 0.02, at: 0.22, rows: [[3, [3]], [4, [5]], [4, [3]], [7, [4]], [6, [5, 3]], [5, [7]]] },
    { cx: 1565, cy: 590, rot: 0.1, at: 0.44, rows: [[3, [5]], [4, [6]], [4, [4, 3, 2]], [5, [6]], [4, [3]]] },
  ];
  AX.cards = cards;
  const CW = 268, CH = 392;
  const cardDots = [];
  cards.forEach((c, ci) => {
    const dots = []; let y = -CH / 2 + 64;
    for (let k = 0; k < 6; k++) dots.push({ x: -CW / 2 + 36 + k * 15, y: -CH / 2 + 38, r: k < 2 ? 7 : 5, hdr: 1 });
    c.rows.forEach(([key, vals]) => {
      for (let k = 0; k < key; k++) dots.push({ x: -CW / 2 + 36 + k * 11, y, r: 3.4, key: 1 });
      let x = -CW / 2 + 36 + 60;
      vals.forEach((n) => { for (let k = 0; k < n; k++) dots.push({ x: x + k * 13, y, r: 4.8 }); x += n * 13 + 16; });
      y += 44;
    });
    cardDots.push(dots);
  });
  const cardOf = new Int8Array(N).fill(-1);
  const docEnd = SC.p2 - LEAD;
  E.next(
    (f, tr, from) => {
      const ord = ordered(from, 1); let n = 0;
      cards.forEach((c, ci) => {
        const cs = Math.cos(c.rot), sn = Math.sin(c.rot);
        cardDots[ci].forEach((d) => {
          const i = ord[n++];
          const col = d.key ? AX.mix(DOC, [255, 255, 255], 0.55) : d.hdr ? AX.mix(DOC, [0, 0, 0], 0.12) : AX.tints(DOC)[(n % 3)];
          f.set(i, c.cx + d.x * cs - d.y * sn, c.cy + d.x * sn + d.y * cs, d.r, col, 1, 0.5);
          cardOf[i] = ci;
        });
      });
    },
    T(SC.p1 - LEAD, { spawn: burst(AX.HEX.cx, AX.HEX.cy, 60), order: (i) => (cardOf[i] < 0 ? 1 : cards[cardOf[i]].at / 0.6) })
  );
  AX.layers.push({
    a: SC.p1 - 0.6, b: SC.p2 + 1.2, z: 0,
    draw(ctx, t) {
      const out = 1 - smooth(SC.p2 - 0.1, SC.p2 + 0.9, t);
      cards.forEach((c, ci) => {
        const u = AX.spring(0.6, 13)(clamp((t - (SC.p1 + c.at - 0.1)) / 1.1));
        const pop = ci === 0 ? 1 + 0.045 * Math.exp(-Math.pow((t - (SC.p1 + 3.3)) / 0.22, 2)) : 1;
        const s = (0.7 + 0.3 * u) * pop;
        if (u <= 0.001 || out <= 0) return;
        ctx.save(); ctx.translate(c.cx, c.cy); ctx.rotate(c.rot); ctx.scale(s, s); ctx.globalAlpha = clamp(u * 1.4) * out;
        ctx.shadowColor = 'rgba(32,33,36,0.16)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
        ctx.fillStyle = '#ffffff'; roundRect(ctx, -CW / 2, -CH / 2, CW, CH, 16); ctx.fill();
        ctx.shadowColor = 'transparent'; ctx.fillStyle = rgba(DOC, 1); roundRect(ctx, -CW / 2, -CH / 2 + 16, 7, CH - 32, 3.5); ctx.fill();
        ctx.restore();
      });
    },
  });

  /* ---------- P2: tabelas ---------- */
  const TEAL = AX.MODELS[1].c;
  const TB = { x: 1330, y: 540, w: 760, h: 560 };
  AX.TB = TB;
  const cols = [-270, -110, 70, 235];
  const colLen = [3, 5, 6, 4];
  const rowsData = [ // 7 linhas; as que casam com city = 'Recife' ficam destacadas
    { m: 1, lens: [3, 3, 6, 4] }, { m: 0, lens: [3, 4, 5, 3] }, { m: 0, lens: [3, 5, 7, 5] }, { m: 1, lens: [3, 4, 6, 2] },
    { m: 0, lens: [3, 3, 4, 4] }, { m: 1, lens: [3, 5, 6, 3] }, { m: 0, lens: [3, 4, 5, 4] },
  ];
  AX.rowsData = rowsData;
  const tRow = new Int8Array(N).fill(-2); // -2 fora da tabela, -1 cabeçalho
  const rowY = (r) => TB.y - TB.h / 2 + 144 + r * 56;
  AX.rowY = rowY;
  E.next(
    (f, tr, from) => {
      const ord = ordered(from, 2); let n = 0;
      const put = (x, y, r, col, row) => { const i = ord[n++]; f.set(i, x, y, r, col, 1, 0.45); tRow[i] = row; };
      for (let c = 0; c < 4; c++) for (let k = 0; k < colLen[c] + 1; k++) put(TB.x + cols[c] + k * 15, TB.y - TB.h / 2 + 64, 6.2, AX.mix(TEAL, [0, 0, 0], 0.2), -1);
      rowsData.forEach((row, r) => {
        for (let c = 0; c < 4; c++) for (let k = 0; k < row.lens[c]; k++) put(TB.x + cols[c] + k * 15, rowY(r), 4.8, AX.tints(TEAL)[(r + c + k) % 3], r);
      });
    },
    T(SC.p2 - LEAD, { spawn: burst(1330, 540, 160), order: (i) => (tRow[i] < 0 ? 0 : (tRow[i] + 1) / 8), spread: 1.1 })
  );
  const hiAt = SC.p2 + 3.6;
  AX.mods.push((i, s, t) => {
    const r = tRow[i];
    if (r < 0 || t < SC.p2 || t > SC.p3 + 1.5) return;
    const k = smooth(hiAt, hiAt + 0.7, t);
    if (!k) return;
    if (!rowsData[r].m) { s.a *= 1 - 0.8 * k; s.r *= 1 - 0.12 * k; } else { s.r *= 1 + 0.2 * k; }
  });
  AX.layers.push({
    a: SC.p2 - 0.6, b: SC.p3 + 1.2, z: 0,
    draw(ctx, t) {
      const u = AX.spring(0.7, 12)(clamp((t - (SC.p2 - 0.2)) / 1.0));
      const out = 1 - smooth(SC.p3 - 0.1, SC.p3 + 0.9, t);
      if (u <= 0.001 || out <= 0) return;
      ctx.save(); ctx.globalAlpha = clamp(u * 1.5) * out; ctx.translate(TB.x, TB.y); const s = 0.92 + 0.08 * u; ctx.scale(s, s);
      ctx.shadowColor = 'rgba(32,33,36,0.14)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 20;
      ctx.fillStyle = '#fff'; roundRect(ctx, -TB.w / 2, -TB.h / 2, TB.w, TB.h, 18); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = rgba(AX.mix(TEAL, [255, 255, 255], 0.86), 1); roundRectTop(ctx, -TB.w / 2, -TB.h / 2, TB.w, 104, 18); ctx.fill();
      const k = smooth(hiAt, hiAt + 0.7, t);
      rowsData.forEach((row, r) => {
        const y = rowY(r) - TB.y;
        if (row.m) { ctx.fillStyle = rgba(TEAL, 0.14 * k); roundRect(ctx, -TB.w / 2 + 18, y - 25, TB.w - 36, 50, 12); ctx.fill(); }
        else if (r) { ctx.strokeStyle = 'rgba(218,220,224,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-TB.w / 2 + 30, y - 29); ctx.lineTo(TB.w / 2 - 30, y - 29); ctx.stroke(); }
      });
      ctx.restore();
    },
  });

  /* ---------- P3: grafo ---------- */
  const GREEN = AX.MODELS[2].c;
  const nodes = [
    { n: 'ana', x: 1085, y: 650, r: 46 }, { n: 'bob', x: 1290, y: 430, r: 46 }, { n: 'carol', x: 1520, y: 610, r: 46 },
    { n: 'dan', x: 1180, y: 830, r: 22 }, { n: 'eva', x: 1500, y: 300, r: 24 }, { n: 'fay', x: 1700, y: 440, r: 22 },
    { n: 'gus', x: 1650, y: 800, r: 24 }, { n: 'hal', x: 1070, y: 380, r: 22 }, { n: 'ivy', x: 1330, y: 720, r: 26 },
  ];
  const edges = [[0, 1], [1, 2], [0, 8], [1, 4], [2, 5], [2, 6], [7, 0], [8, 2], [4, 5], [3, 8]];
  AX.nodes = nodes;
  const nodeOf = new Int8Array(N).fill(-1);
  E.next(
    (f, tr, from) => {
      const ord = ordered(from, 3); let n = 0;
      nodes.forEach((nd, k) => { const i = ord[n++]; f.set(i, nd.x, nd.y, nd.r, AX.tints(GREEN)[1], 1, 1.2); nodeOf[i] = k; });
      // satélites que orbitam cada nó: a vida do grafo
      for (let k = 0; k < nodes.length; k++) {
        const cnt = k < 3 ? 22 : 12;
        for (let m = 0; m < cnt; m++) {
          const i = ord[n++], a = (m / cnt) * TAU + k, rr = nodes[k].r + 20 + (m % 3) * 14;
          f.set(i, nodes[k].x + Math.cos(a) * rr, nodes[k].y + Math.sin(a) * rr, 3 + (m % 4) * 0.9, AX.tints(GREEN)[m % 3], 0.9, 4 + (m % 3) * 2);
        }
      }
    },
    T(SC.p3 - LEAD, { spawn: burst(1330, 540, 200), order: (i) => (nodeOf[i] >= 0 ? 0 : 0.5 + P.rd[i] * 0.5) })
  );
  const g0 = SC.p3;
  const edgeAt = (n) => g0 + 0.7 + n * 0.16;
  const pathA = [[0, 1], [1, 2]]; // ana -> bob -> carol
  const pulseT = g0 + 3.5;
  function edgePt(e, s) { const a = nodes[e[0]], b = nodes[e[1]]; return [lerp(a.x, b.x, s), lerp(a.y, b.y, s)]; }
  AX.layers.push({
    a: SC.p3 - 0.6, b: SC.p4 + 1.0, z: 0,
    draw(ctx, t) {
      const out = 1 - smooth(SC.p4 - 0.1, SC.p4 + 0.8, t);
      if (out <= 0) return;
      ctx.save(); ctx.globalAlpha = out;
      edges.forEach((e, n) => {
        const p = ease.out3(clamp((t - edgeAt(n)) / 0.7)); if (p <= 0) return;
        const a = nodes[e[0]], b = nodes[e[1]], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        const sx = a.x + ux * a.r, sy = a.y + uy * a.r, ex = b.x - ux * (b.r + 8), ey = b.y - uy * (b.r + 8);
        ctx.strokeStyle = rgba(AX.mix(GREEN, [255, 255, 255], 0.35), 0.9); ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(lerp(sx, ex, p), lerp(sy, ey, p)); ctx.stroke();
        if (p > 0.95) { ctx.fillStyle = rgba(AX.mix(GREEN, [255, 255, 255], 0.2), 1); ctx.beginPath(); ctx.moveTo(ex + ux * 10, ey + uy * 10); ctx.lineTo(ex - uy * 7, ey + ux * 7); ctx.lineTo(ex + uy * 7, ey - ux * 7); ctx.fill(); }
        // dados correndo pela aresta
        for (let m = 0; m < 4; m++) {
          const s = ((t * 0.22 + m / 4 + n * 0.13) % 1);
          const x = lerp(sx, ex, s), y = lerp(sy, ey, s);
          ctx.fillStyle = rgba(GREEN, 0.75 * p); ctx.beginPath(); ctx.arc(x, y, 3.8, 0, TAU); ctx.fill();
        }
      });
      // o pulso da consulta: ana -> bob -> carol
      const q = clamp((t - pulseT) / 1.7);
      if (q > 0 && q < 1.0001) {
        const seg = Math.min(1, q * 2) , second = clamp(q * 2 - 1);
        pathA.forEach((e, k) => {
          const pp = k === 0 ? seg : second; if (pp <= 0) return;
          const a = edgePt(e, 0), b = edgePt(e, ease.inOut2(pp));
          ctx.strokeStyle = rgba(AX.hex('#0b6b2a'), 0.95); ctx.lineWidth = 6.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          ctx.fillStyle = rgba(AX.hex('#0b6b2a'), 1); ctx.beginPath(); ctx.arc(b[0], b[1], 10, 0, TAU); ctx.fill();
        });
      }
      // anéis de chegada em Carol
      const arr = t - (pulseT + 1.7);
      if (arr > 0 && arr < 1.6) {
        const c = nodes[2];
        for (let r = 0; r < 3; r++) {
          const u = clamp(arr / 1.3 - r * 0.18); if (u <= 0) continue;
          ctx.strokeStyle = rgba(GREEN, 0.7 * (1 - u)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 10 + u * 120, 0, TAU); ctx.stroke();
        }
      }
      ctx.restore();
    },
  });
  AX.mods.push((i, s, t) => {
    const k = nodeOf[i];
    if (k < 0 || t < g0 || t > SC.p4 + 1) return;
    const hot = (k === 0 || k === 1) ? smooth(pulseT, pulseT + 0.5, t) : k === 2 ? smooth(pulseT + 1.6, pulseT + 2.0, t) : 0;
    s.r *= 1 + 0.18 * hot;
    if (k === 2) { const b = Math.exp(-Math.pow((t - (pulseT + 1.8)) / 0.2, 2)); s.r *= 1 + 0.35 * b; s.cr = lerp(s.cr, 11, hot * 0.7); s.cg = lerp(s.cg, 107, hot * 0.7); s.cb = lerp(s.cb, 42, hot * 0.7); }
  });

  /* ---------- helpers de desenho ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function roundRectTop(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  AX.roundRect = roundRect;
})();
