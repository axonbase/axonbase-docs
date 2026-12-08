/* Núcleo do vídeo: números, curvas e o motor de partículas.
   Tudo é função pura do tempo: nenhuma simulação, nenhum estado entre quadros. */
(function () {
  const AX = (window.AX = window.AX || {});

  AX.W = 1920;
  AX.H = 1080;
  AX.BAR = 2.4; // 100 BPM, compasso de 4 tempos
  AX.T0 = 0.04; // primeiro tempo da música
  AX.bar = (k) => AX.T0 + AX.BAR * k;

  AX.rng = function (seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  AX.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  AX.lerp = (a, b, t) => a + (b - a) * t;
  AX.sm = (t) => t * t * (3 - 2 * t);
  AX.smooth = (a, b, t) => AX.sm(AX.clamp((t - a) / (b - a)));

  const pow = Math.pow;
  AX.ease = {
    lin: (t) => t,
    in2: (t) => t * t,
    in3: (t) => t * t * t,
    out2: (t) => 1 - (1 - t) * (1 - t),
    out3: (t) => 1 - pow(1 - t, 3),
    out4: (t) => 1 - pow(1 - t, 4),
    out5: (t) => 1 - pow(1 - t, 5),
    inOut2: (t) => (t < 0.5 ? 2 * t * t : 1 - pow(-2 * t + 2, 2) / 2),
    inOut3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2),
    inOut4: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - pow(-2 * t + 2, 4) / 2),
    outExpo: (t) => (t >= 1 ? 1 : 1 - pow(2, -10 * t)),
    outBack: (t) => {
      const c1 = 1.2, c3 = c1 + 1;
      return 1 + c3 * pow(t - 1, 3) + c1 * pow(t - 1, 2);
    },
  };

  /* Resposta ao degrau de uma mola amortecida, de 0 a 1, em u de 0 a 1.
     z = razão de amortecimento, w = frequência (rad por unidade de u). */
  AX.spring = function (z, w) {
    const wd = w * Math.sqrt(1 - z * z);
    return (u) => {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      const e = Math.exp(-z * w * u);
      const s = 1 - e * (Math.cos(wd * u) + ((z * w) / wd) * Math.sin(wd * u));
      return s + (1 - s) * AX.smooth(0.86, 1, u); // fecha em exatamente 1
    };
  };

  // Cores
  AX.hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  AX.mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  AX.rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  /* Paleta do filme: tons do site (azul) + um tom por modelo de dados. */
  AX.INK = AX.hex("#202124");
  AX.GROUND = "#f4f6f8";
  AX.MODELS = [
    { key: "doc", name: "documents", c: AX.hex("#1967d2") },
    { key: "table", name: "tables", c: AX.hex("#129eaf") },
    { key: "graph", name: "graph", c: AX.hex("#1e8e3e") },
    { key: "geo", name: "maps", c: AX.hex("#f9ab00") },
    { key: "vec", name: "vectors", c: AX.hex("#8e5bd9") },
  ];
  AX.RED = AX.hex("#d93025");
  AX.GRAY = AX.hex("#9aa0a6");
  // Três tintas por modelo, como nas bolhas da referência.
  AX.tints = (c) => [AX.mix(c, [255, 255, 255], 0.38), c, AX.mix(c, [0, 0, 0], 0.18)];

  /* Ruído suave de fluxo, só função de (x, y, t). */
  AX.flow = (x, y, t) => Math.sin(x * 0.0041 + t * 0.55) + Math.cos(y * 0.0053 - t * 0.43) + Math.sin((x + y) * 0.0027 + t * 0.31);

  // Geometria útil
  AX.hexPoints = function (cx, cy, r, rot = Math.PI / 6) {
    const p = [];
    for (let i = 0; i < 6; i++) p.push([cx + r * Math.cos(rot + (i * Math.PI) / 3), cy + r * Math.sin(rot + (i * Math.PI) / 3)]);
    return p;
  };
  /* Números hexagonais centrados: anel k tem 6k pontos. */
  AX.hexLattice = function (rings, pitch) {
    const pts = [[0, 0, 0]];
    for (let k = 1; k <= rings; k++) {
      for (let s = 0; s < 6; s++) {
        const a0 = (Math.PI / 3) * s, a1 = (Math.PI / 3) * (s + 1);
        const ax = Math.cos(a0) * k * pitch, ay = Math.sin(a0) * k * pitch;
        const bx = Math.cos(a1) * k * pitch, by = Math.sin(a1) * k * pitch;
        for (let j = 0; j < k; j++) pts.push([ax + ((bx - ax) * j) / k, ay + ((by - ay) * j) / k, k]);
      }
    }
    return pts;
  };
})();
