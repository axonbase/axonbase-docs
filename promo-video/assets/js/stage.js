/* Palco: fundo, poeira em paralaxe, câmera, camadas e grão de filme. Só função do tempo. */
(function () {
  const AX = window.AX, E = AX.engine;
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
  const { clamp, lerp, smooth } = AX;

  // grão de papel: um ladrilho de ruído fixo, deslocado a cada quadro
  const tile = document.createElement("canvas"); tile.width = tile.height = 256;
  (function () {
    const g = tile.getContext("2d"), im = g.createImageData(256, 256), r = AX.rng(777);
    for (let i = 0; i < 256 * 256; i++) { const v = (r() * 255) | 0; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
  })();
  const grain = ctx.createPattern(tile, "repeat");

  // poeira: pontos pequenos e pálidos que dão profundidade
  const dust = [], dr = AX.rng(4242);
  for (let i = 0; i < 150; i++) dust.push({ x: dr() * 1920, y: dr() * 1080, r: 1.6 + dr() * 3.6, z: 0.2 + dr() * 0.8, p: dr() * 6.28, c: dr() < 0.5 ? AX.hex("#8ab4f8") : AX.hex("#bdc1c6") });

  /* câmera: um empurrão suave por cena (zoom e deslocamento) */
  AX.camera = AX.camera || [{ t: 0, z: 1.0, x: 0, y: 0 }];
  function cam(t) {
    const k = AX.camera; let i = 0;
    while (i < k.length - 1 && t >= k[i + 1].t) i++;
    const a = k[i], b = k[Math.min(i + 1, k.length - 1)];
    const u = b.t > a.t ? AX.ease.inOut3(clamp((t - a.t) / (b.t - a.t))) : 1;
    return { z: lerp(a.z, b.z, u), x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
  }

  function mod(i, s, t) { for (const m of AX.mods) m(i, s, t); }

  function renderAt(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = AX.GROUND; ctx.fillRect(0, 0, 1920, 1080);
    const c = cam(t);
    // poeira (atrás de tudo)
    for (const d of dust) {
      const x = ((d.x + t * 6 * d.z + Math.sin(t * 0.3 + d.p) * 12 * d.z) % 2000 + 2000) % 2000 - 40;
      const y = d.y + Math.cos(t * 0.27 + d.p) * 10 * d.z - c.y * d.z * 0.5;
      ctx.fillStyle = AX.rgba(d.c, 0.16 + 0.16 * d.z); ctx.beginPath(); ctx.arc(x, y, d.r * d.z + 0.8, 0, 6.2832); ctx.fill();
    }
    ctx.save();
    ctx.translate(960 + c.x, 540 + c.y); ctx.scale(c.z, c.z); ctx.translate(-960, -540);
    const L = AX.layers.filter((l) => t >= l.a && t < l.b);
    for (const l of L) if ((l.z || 0) < 1) l.draw(ctx, t);
    E.draw(ctx, t, { mod });
    for (const l of L) if ((l.z || 0) >= 1) l.draw(ctx, t);
    ctx.restore();
    // grão
    const f = Math.floor(t * 24);
    ctx.save();
    ctx.globalAlpha = 0.032; ctx.globalCompositeOperation = "multiply";
    ctx.translate((f * 97) % 256, (f * 61) % 256); ctx.fillStyle = grain; ctx.fillRect(-256, -256, 1920 + 512, 1080 + 512);
    ctx.restore();
  }
  window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
  renderAt(0);
})();
