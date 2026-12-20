// Piromaníaco: o fogo (chamas, a frente que queima o papel em cima da letra, faíscas, cinza e a
// brasa das bordas). Tudo em unidades da cena. Na folha clara o fogo é tinta por cima (somar luz
// num papel claro dá branco e a chama some); na folha escura ele soma luz, como fogo de verdade.

var FOGO = (function () {
  // core = o miolo, hot = a chama, mid = o corpo, cool = a ponta que some, glow = o brilho em volta
  const PALETTES = {
    fogo: { core: "#fff6cf", hot: "#ffc23d", mid: "#ff6a1a", cool: "#c42a0a", glow: "#ff8a2a" },
    brasa: { core: "#ffe2b0", hot: "#ff8c2e", mid: "#e0380f", cool: "#7d1206", glow: "#ff5a1a" },
    azul: { core: "#effcff", hot: "#8fdcff", mid: "#2f86ff", cool: "#1a3aa8", glow: "#4aa8ff" },
    verde: { core: "#f4ffdc", hot: "#a8ff6e", mid: "#2fd14a", cool: "#0c7a2a", glow: "#5aff7a" },
    roxo: { core: "#fdeaff", hot: "#e69aff", mid: "#9a3dff", cool: "#4a1599", glow: "#c070ff" },
  };

  function rgb(hex) {
    const h = (hex || "#000000").replace("#", "");
    return [parseInt(h.substr(0, 2), 16) || 0, parseInt(h.substr(2, 2), 16) || 0, parseInt(h.substr(4, 2), 16) || 0];
  }
  function rgba(hex, a) {
    const c = rgb(hex);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")";
  }
  function luma(hex) {
    const c = rgb(hex);
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  }
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

  // Uma língua de fogo: base em (x, yb), larga w, alta h, a ponta balança sway pro lado.
  function tongue(ctx, x, yb, w, h, sway, pal, alpha, add) {
    if (h <= 0.3 || w <= 0.2 || alpha <= 0.01) return;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, yb);
      ctx.bezierCurveTo(x - w * 0.62, yb - h * 0.42, x + sway * 0.35 - w * 0.2, yb - h * 0.72, x + sway, yb - h);
      ctx.bezierCurveTo(x + sway * 0.35 + w * 0.26, yb - h * 0.66, x + w * 0.62, yb - h * 0.38, x + w / 2, yb);
      ctx.quadraticCurveTo(x, yb + w * 0.32, x - w / 2, yb);
      ctx.closePath();
    };
    ctx.globalCompositeOperation = add ? "lighter" : "source-over";
    let gr = ctx.createLinearGradient(0, yb, 0, yb - h);
    gr.addColorStop(0, rgba(pal.hot, alpha));
    gr.addColorStop(0.35, rgba(pal.mid, alpha * 0.92));
    gr.addColorStop(0.75, rgba(pal.cool, alpha * 0.55));
    gr.addColorStop(1, rgba(pal.cool, 0));
    ctx.fillStyle = gr;
    path();
    ctx.fill();
    // o miolo, menor e mais claro
    const cw = w * 0.5, ch = h * 0.55;
    gr = ctx.createLinearGradient(0, yb, 0, yb - ch);
    gr.addColorStop(0, rgba(pal.core, alpha));
    gr.addColorStop(0.6, rgba(pal.hot, alpha * 0.7));
    gr.addColorStop(1, rgba(pal.hot, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x - cw / 2, yb);
    ctx.bezierCurveTo(x - cw * 0.6, yb - ch * 0.45, x + sway * 0.2 - cw * 0.15, yb - ch * 0.75, x + sway * 0.45, yb - ch);
    ctx.bezierCurveTo(x + sway * 0.2 + cw * 0.25, yb - ch * 0.7, x + cw * 0.6, yb - ch * 0.4, x + cw / 2, yb);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  function halo(ctx, x, y, r, pal, a, dark) {
    if (a <= 0.01 || r <= 0.5) return;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    if (dark) {
      ctx.globalCompositeOperation = "lighter";
      gr.addColorStop(0, rgba(pal.glow, a * 0.45));
      gr.addColorStop(1, rgba(pal.glow, 0));
    } else {
      // no papel claro o calor tosta o papel em volta (multiplica um laranja claro)
      ctx.globalCompositeOperation = "multiply";
      gr.addColorStop(0, rgba("#ffc48a", a * 0.6));
      gr.addColorStop(1, rgba("#ffc48a", 0));
    }
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = "source-over";
  }

  // A letra no fogo. b = { x, w, y, h, t, life, reveal, seed }; dy = quanto o texto rolou desde então.
  // phase: 0 = o papel que ainda cobre a letra, 1 = o calor na letra, 2 = as chamas, 3 = a fumaça
  function letter(ctx, b, dy, pal, st, dark, now, phase) {
    const a = b.t, R = b.reveal, L = b.life;
    const x = b.x, w = b.w, top = b.y + dy, h = b.h, bottom = top + h;
    const p = clamp01(a / R);
    // a frente de fogo sobe da base da letra até o alto dela
    const wob = (u) => Math.sin(u * 9.3 + b.seed + now * 14) * h * 0.045 + Math.sin(u * 23 + b.seed * 2 + now * 21) * h * 0.02;
    const front = bottom - p * (h + h * 0.08);
    const N = 6;

    // 1) o papel que ainda cobre a parte de cima da letra
    if (phase === 0 && p < 1) {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = st.page;
      ctx.beginPath();
      ctx.moveTo(x, top - 1);
      ctx.lineTo(x + w, top - 1);
      for (let i = N; i >= 0; i--) { const u = i / N; ctx.lineTo(x + w * u, Math.max(top - 1, front + wob(u))); }
      ctx.closePath();
      ctx.fill();
      // a beirada que está queimando: carvão e uma linha de brasa
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i <= N; i++) { const u = i / N, yy = Math.max(top - 1, front + wob(u)); if (i === 0) ctx.moveTo(x + w * u, yy); else ctx.lineTo(x + w * u, yy); }
      ctx.strokeStyle = dark ? rgba("#000000", 0.5) : rgba("#3a1a08", 0.75);
      ctx.lineWidth = h * 0.09;
      ctx.stroke();
      ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
      ctx.strokeStyle = rgba(pal.hot, 0.95);
      ctx.lineWidth = h * 0.05;
      ctx.stroke();
      ctx.strokeStyle = rgba(pal.core, 0.9);
      ctx.lineWidth = h * 0.02;
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
    }

    // 2) a letra em brasa: a parte já descoberta ganha a cor do fogo e esfria até a tinta
    const cool = a < R ? 1 : clamp01(1 - (a - R) / Math.max(0.05, L * 0.75 - R));
    const heatA = 0.8 * Math.pow(cool, 1.4);
    if (phase === 1 && heatA > 0.01) {
      // um brilho redondo e macio (sem recorte: quina reta aparecia como faixa no papel). Pega o papel
      // que ainda cobre a letra também, então ele não destoa em volta.
      ctx.globalCompositeOperation = dark ? "multiply" : "screen";
      const cx = x + w / 2, cy = top + h * 0.55, r = Math.max(w * 1.1, h * 0.75);
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, rgba(pal.mid, heatA));
      gr.addColorStop(0.4, rgba(pal.mid, heatA * 0.6));
      gr.addColorStop(1, rgba(pal.mid, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.globalCompositeOperation = "source-over";
    }

    // 3) as chamas: crescem rápido, morrem devagar
    const up = L * 0.12;
    const env = a < up ? a / up : Math.pow(clamp01(1 - (a - up) / (L - up)), 1.3);
    if (phase === 2 && env > 0.01) {
      const base = p < 1 ? front : bottom - h * 0.18;
      const fh = h * 1.15 * st.chamas * env;
      const tw = Math.max(w * 0.8, h * 0.34) * Math.min(1.4, 0.75 + st.chamas * 0.25);
      halo(ctx, x + w / 2, base - fh * 0.25, (h + fh) * 0.75, pal, env, dark);
      const add = dark;
      const s1 = Math.sin(now * 9 + b.seed) * h * 0.16, s2 = Math.sin(now * 11.7 + b.seed * 1.7) * h * 0.18;
      const k1 = 0.85 + 0.25 * Math.sin(now * 17 + b.seed * 3), k2 = 0.7 + 0.25 * Math.sin(now * 13 + b.seed * 5);
      tongue(ctx, x + w * 0.3, base, tw * 0.75, fh * k2, s2, pal, 0.8 * env, add);
      tongue(ctx, x + w * 0.62, base, tw, fh * k1, s1, pal, 0.95 * env, add);
    }

    // 4) um fio de fumaça no fim
    const sm = clamp01((a - L * 0.35) / (L * 0.65));
    if (phase === 3 && sm > 0 && sm < 1) {
      const sa = 0.08 * Math.sin(sm * Math.PI);
      const sy = top - h * (0.3 + sm * 1.6), sx = x + w / 2 + Math.sin(sm * 5 + b.seed) * h * 0.25, sr = h * (0.18 + sm * 0.45);
      const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      const col = dark ? "#c8c0b8" : "#4a4440";
      gr.addColorStop(0, rgba(col, sa));
      gr.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }
  }

  function sparks(ctx, list, sc, pal, dark) {
    if (!list.length) return;
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
    ctx.lineCap = "round";
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.t < 0) continue;
      const f = clamp01(s.t / s.life), y = s.y + (s.scroll - sc);
      const col = f < 0.3 ? pal.core : f < 0.65 ? pal.hot : pal.mid;
      const a = (1 - f) * (0.65 + 0.35 * Math.sin(s.t * 40 + i));
      // o rastro na direção em que ela voa
      ctx.strokeStyle = rgba(col, a * 0.6);
      ctx.lineWidth = s.r * 1.2;
      ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x - s.vx * 0.03, y - s.vy * 0.03); ctx.stroke();
      ctx.fillStyle = rgba(col, a);
      ctx.beginPath(); ctx.arc(s.x, y, s.r * (1 - f * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function ash(ctx, list, sc, dark) {
    if (!list.length) return;
    ctx.globalCompositeOperation = "source-over";
    const col = dark ? "#9a9088" : "#3a3430";
    for (let i = 0; i < list.length; i++) {
      const a = list[i], f = clamp01(a.t / a.life), y = a.y + (a.scroll - sc);
      ctx.save();
      ctx.translate(a.x, y); ctx.rotate(a.rot);
      ctx.fillStyle = rgba(col, (1 - f) * 0.75);
      ctx.beginPath();
      ctx.moveTo(-a.r, -a.r * 0.4); ctx.lineTo(a.r * 0.6, -a.r * 0.7); ctx.lineTo(a.r, a.r * 0.3); ctx.lineTo(-a.r * 0.3, a.r * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  // A brasa das bordas, que aviva com a escrita (heat 0..1). Pedaço por pedaço, cada um no seu ritmo.
  function edgeGlow(ctx, edge, pal, heat, now, k, dark) {
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 0; i < edge.segs.length; i++) {
      const seg = edge.segs[i];
      const fl = 0.45 + 0.3 * Math.sin(now * 3.1 + i * 1.7) + 0.25 * Math.sin(now * 7.3 + i * 0.6);
      const a = heat * Math.max(0, fl);
      if (a < 0.02) continue;
      ctx.beginPath();
      ctx.moveTo(seg[0], seg[1]);
      for (let j = 2; j < seg.length; j += 2) ctx.lineTo(seg[j], seg[j + 1]);
      ctx.strokeStyle = rgba(pal.cool, a * 0.35);
      ctx.lineWidth = 6 * k;
      ctx.stroke();
      ctx.strokeStyle = rgba(pal.hot, a * 0.75);
      ctx.lineWidth = 1.6 * k;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // Na prévia do painel de Temas: o canto de baixo da folha ainda queimando.
  function cornerFire(ctx, g, pal, t, dark) {
    const x = g.x + g.depth * 1.4, y = g.y + g.h - g.depth * 1.2, s = g.k * 26;
    halo(ctx, x + s * 0.3, y - s * 0.4, s * 2.2, pal, 0.9, true);
    tongue(ctx, x - s * 0.25, y, s * 0.8, s * (1.4 + 0.2 * Math.sin(t * 7)), Math.sin(t * 5) * s * 0.25, pal, 0.85, true);
    tongue(ctx, x + s * 0.45, y + s * 0.1, s * 1.0, s * (2.0 + 0.3 * Math.sin(t * 9 + 1)), Math.sin(t * 6 + 2) * s * 0.3, pal, 0.95, true);
    tongue(ctx, x + s * 1.2, y + s * 0.2, s * 0.7, s * (1.1 + 0.2 * Math.sin(t * 8 + 3)), Math.sin(t * 7 + 1) * s * 0.2, pal, 0.8, true);
  }

  return { PALETTES: PALETTES, rgba: rgba, luma: luma, letter: letter, sparks: sparks, ash: ash, edgeGlow: edgeGlow, cornerFire: cornerFire };
})();
