/* Motor de partículas: N pontos, uma lista de formações e transições entre elas.
   A posição de cada ponto em qualquer instante t é calculada em forma fechada. */
(function () {
  const AX = window.AX;
  const { clamp, lerp, ease, smooth } = AX;
  const N = 1100;

  // ---- população fixa (semente fixa: todo render é igual) ----
  const rnd = AX.rng(20260207);
  const pool = {
    N,
    base: new Float32Array(N), // tamanho natural
    grp: new Uint8Array(N), // modelo de dados (0 a 4)
    tint: new Uint8Array(N),
    rank: new Float32Array(N), // ordem aleatória estável, 0 a 1
    ph1: new Float32Array(N), ph2: new Float32Array(N),
    w1: new Float32Array(N), w2: new Float32Array(N),
    rd: new Float32Array(N), // sorteio fixo por ponto
    order: [],
  };
  for (let i = 0; i < N; i++) {
    const u = rnd();
    pool.base[i] = u < 0.66 ? 4 + rnd() * 5 : u < 0.94 ? 9 + rnd() * 8 : 17 + rnd() * 13;
    pool.grp[i] = i % 5;
    pool.tint[i] = (rnd() * 3) | 0;
    pool.rank[i] = rnd();
    pool.ph1[i] = rnd() * 6.283; pool.ph2[i] = rnd() * 6.283;
    pool.w1[i] = 0.5 + rnd() * 1.3; pool.w2[i] = 0.5 + rnd() * 1.3;
    pool.rd[i] = rnd();
    pool.order.push(i);
  }
  pool.order.sort((a, b) => pool.base[a] - pool.base[b]); // pequenos atrás, grandes na frente
  pool.color = (i, grpOverride) => {
    const g = grpOverride == null ? pool.grp[i] : grpOverride;
    return AX.tints(AX.MODELS[g].c)[pool.tint[i]];
  };

  class Form {
    constructor(prev) {
      this.x = new Float32Array(N); this.y = new Float32Array(N); this.r = new Float32Array(N);
      this.a = new Float32Array(N); this.wob = new Float32Array(N);
      this.cr = new Float32Array(N); this.cg = new Float32Array(N); this.cb = new Float32Array(N);
      if (prev) {
        this.x.set(prev.x); this.y.set(prev.y); this.r.set(prev.r); this.wob.set(prev.wob);
        this.cr.set(prev.cr); this.cg.set(prev.cg); this.cb.set(prev.cb);
        // a = 0: quem não é usado nesta formação some no lugar onde estava
      }
    }
    set(i, x, y, r, col, a = 1, wob = 0) {
      this.x[i] = x; this.y[i] = y; this.r[i] = r; this.a[i] = a; this.wob[i] = wob;
      if (col) { this.cr[i] = col[0]; this.cg[i] = col[1]; this.cb[i] = col[2]; }
    }
  }

  const E = (AX.engine = { N, pool, forms: [], trans: [], Form });

  E.start = function (build) {
    const f = new Form(null);
    build(f);
    E.forms.push(f);
    return f;
  };

  /* Nova formação a partir da anterior.
     opts: t0, dur, spread, order ('rank' | fn(i, from, to) -> 0..1), ex/ey (curvas),
           arc (curvatura), flow (turbulência), spawn(i) -> [x,y,r] para quem surge do nada,
           vanishAt (u em que o ponto some ao chegar), aIn (u em que termina de aparecer). */
  E.next = function (build, opts) {
    const from = E.forms[E.forms.length - 1];
    const to = new Form(from);
    const tr = Object.assign(
      { dur: 1.6, spread: 0.8, order: 'rank', ex: ease.inOut3, ey: null, arc: 0.18, flow: 0.6, spawn: null, vanishAt: 2, aIn: 0.3 },
      opts
    );
    tr.ey = tr.ey || tr.ex;
    tr.delay = new Float32Array(N);
    const mkDelay = () => {
      for (let i = 0; i < N; i++) {
        const o = tr.order === 'rank' ? pool.rank[i] : tr.order(i, from, to);
        tr.delay[i] = clamp(o) * tr.spread;
      }
    };
    if (tr.order === 'rank') mkDelay();
    build(to, tr, from);
    if (tr.order !== 'rank') mkDelay();
    // origem de quem estava invisível: ou fica onde estava, ou nasce em spawn(i)
    tr.fx = Float32Array.from(from.x); tr.fy = Float32Array.from(from.y); tr.fr = Float32Array.from(from.r);
    tr.fa = Float32Array.from(from.a);
    for (let i = 0; i < N; i++) {
      if (from.a[i] < 0.01 && to.a[i] > 0.01 && tr.spawn) {
        const s = tr.spawn(i);
        tr.fx[i] = s[0]; tr.fy[i] = s[1]; tr.fr[i] = s[2] == null ? to.r[i] : s[2];
      }
    }
    tr.ga = Float32Array.from(to.a); // alfa de destino usado na transição
    if (tr.vanishAt < 2) to.a.fill(0); // quem some ao chegar fica invisível depois
    tr.from = from; tr.to = to;
    E.trans.push(tr);
    E.forms.push(to);
    return to;
  };

  const tmp = { x: 0, y: 0, r: 0, a: 0, cr: 0, cg: 0, cb: 0 };

  function state(i, t, o) {
    let k = -1;
    for (let j = E.trans.length - 1; j >= 0; j--) if (t >= E.trans[j].t0) { k = j; break; }
    let x, y, r, a, cr, cg, cb, wob;
    if (k < 0) {
      const f = E.forms[0];
      x = f.x[i]; y = f.y[i]; r = f.r[i]; a = f.a[i]; cr = f.cr[i]; cg = f.cg[i]; cb = f.cb[i]; wob = f.wob[i];
    } else {
      const tr = E.trans[k], g = tr.to, f = tr.from;
      const u = clamp((t - tr.t0 - tr.delay[i]) / tr.dur);
      const ex = tr.ex(u), ey = tr.ey(u);
      const fx = tr.fx[i], fy = tr.fy[i];
      x = fx + (g.x[i] - fx) * ex; y = fy + (g.y[i] - fy) * ey;
      const dx = g.x[i] - fx, dy = g.y[i] - fy, len = Math.hypot(dx, dy) + 1e-6;
      const bell = Math.sin(Math.PI * clamp(u));
      if (tr.arc) {
        const amp = tr.arc * len * (pool.rd[i] - 0.5) * 2 * bell;
        x += (-dy / len) * amp; y += (dx / len) * amp;
      }
      if (tr.flow) {
        const fl = AX.flow(x, y, t) * tr.flow * 22 * bell;
        x += fl; y += fl * 0.6;
      }
      r = lerp(tr.fr[i], g.r[i], ease.out3(u));
      const fa = tr.fa[i], ga = tr.ga[i];
      if (ga >= fa) a = fa + (ga - fa) * smooth(0, tr.aIn, u);
      else a = fa + (ga - fa) * smooth(0.08, 0.6, u);
      if (u > tr.vanishAt) a *= 1 - smooth(tr.vanishAt, 1, u);
      const cm = ease.out3(u);
      cr = lerp(f.cr[i], g.cr[i], cm); cg = lerp(f.cg[i], g.cg[i], cm); cb = lerp(f.cb[i], g.cb[i], cm);
      wob = lerp(f.wob[i], g.wob[i], ex);
    }
    if (wob) {
      x += Math.sin(t * pool.w1[i] + pool.ph1[i]) * wob;
      y += Math.cos(t * pool.w2[i] + pool.ph2[i]) * wob * 0.85;
    }
    o.x = x; o.y = y; o.r = r; o.a = a; o.cr = cr; o.cg = cg; o.cb = cb;
    return o;
  }
  E.state = state;

  const s0 = { x: 0, y: 0, r: 0, a: 0, cr: 0, cg: 0, cb: 0 };
  const s1 = { x: 0, y: 0, r: 0, a: 0, cr: 0, cg: 0, cb: 0 };
  const SHUTTER = 1 / 70;

  /* Desenha todos os pontos. opts.blur liga o rastro de movimento (cápsula entre t - obturador e t). */
  E.draw = function (ctx, t, opts = {}) {
    const blur = opts.blur !== false;
    const hide = opts.hide; // fn(i) -> true para pular o ponto
    const mod = opts.mod; // fn(i, estado, t): ajusta o ponto antes de desenhar
    for (let n = 0; n < N; n++) {
      const i = pool.order[n];
      if (hide && hide(i)) continue;
      state(i, t, s1);
      if (mod) mod(i, s1, t);
      if (s1.a < 0.012 || s1.r < 0.3) continue;
      const col = `rgba(${s1.cr | 0},${s1.cg | 0},${s1.cb | 0},${(s1.a * (opts.alpha == null ? 1 : opts.alpha)).toFixed(3)})`;
      if (blur) {
        state(i, t - SHUTTER, s0);
        const d = Math.hypot(s1.x - s0.x, s1.y - s0.y);
        if (d > Math.max(1.2, s1.r * 0.35)) {
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(1, s1.r * 2 * 0.92);
          ctx.strokeStyle = `rgba(${s1.cr | 0},${s1.cg | 0},${s1.cb | 0},${(s1.a * 0.34).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.stroke();
        }
      }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(s1.x, s1.y, s1.r, 0, 6.2832); ctx.fill();
    }
  };
})();
