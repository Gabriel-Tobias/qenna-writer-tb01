// Piromaníaco: a mesa de madeira chamuscada e a folha com as bordas queimadas. Tudo é assado
// numa tela só (main.js guarda), então aqui pode gastar: veio por veio, bloco por bloco do carvão.

var MESA = (function () {
  // a, b = as duas pontas do tom da tábua; grain = o veio (escuro, claro)
  const WOODS = {
    nogueira: { a: "#4b2f1c", b: "#3a2314", seam: "rgba(8,4,2,0.75)", dark: "20,10,4", light: "150,100,60" },
    mogno: { a: "#5a2a1b", b: "#421a10", seam: "rgba(10,3,2,0.75)", dark: "26,6,4", light: "170,90,60" },
    carvalho: { a: "#6a4a2c", b: "#4c331d", seam: "rgba(12,7,3,0.7)", dark: "30,16,6", light: "190,140,90" },
    ebano: { a: "#2b1d15", b: "#1c120c", seam: "rgba(0,0,0,0.85)", dark: "0,0,0", light: "110,80,60" },
  };

  // sorteio repetível (a mesa é a mesma a cada vez que é assada)
  function rng(seed) {
    let s = (seed % 2147483646) + 1;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function hex(c) {
    const h = c.replace("#", "");
    return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  }
  function mix(a, b, k) {
    const x = hex(a), y = hex(b);
    return "rgb(" + [0, 1, 2].map((i) => Math.round(x[i] + (y[i] - x[i]) * k)).join(",") + ")";
  }
  // ruído suave de uma dimensão (valores sorteados numa grade, ligados por curva)
  function noise1(seed, n) {
    const r = rng(seed), v = [];
    for (let i = 0; i < n; i++) v.push(r());
    return (t) => {
      const x = ((t % n) + n) % n, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
      return v[i] + (v[(i + 1) % n] - v[i]) * u;
    };
  }

  // ---------------------------------------------------------------- a mesa
  function desk(c, W, H, woodId, scorch, sheet) {
    const wd = WOODS[woodId] || WOODS.nogueira;
    const r = rng(1771);
    c.fillStyle = wd.b;
    c.fillRect(0, 0, W, H);

    // tábuas deitadas, com emendas desencontradas
    const ph = 104;
    for (let y = -r() * 40, row = 0; y < H; y += ph, row++) {
      const k = r();
      const gr = c.createLinearGradient(0, y, 0, y + ph);
      gr.addColorStop(0, mix(wd.a, wd.b, 0.15 + k * 0.5));
      gr.addColorStop(0.5, mix(wd.a, wd.b, 0.05 + k * 0.4));
      gr.addColorStop(1, mix(wd.a, wd.b, 0.35 + k * 0.5));
      c.fillStyle = gr;
      c.fillRect(0, y, W, ph);
      // o veio
      c.save();
      c.beginPath(); c.rect(0, y, W, ph); c.clip();
      for (let i = 0; i < 34; i++) {
        const gy = y + r() * ph, amp = 1 + r() * 6, ph2 = r() * W;
        c.strokeStyle = "rgba(" + (r() < 0.6 ? wd.dark : wd.light) + "," + (0.05 + r() * 0.12).toFixed(3) + ")";
        c.lineWidth = 0.4 + r() * 1.6;
        c.beginPath();
        c.moveTo(-10, gy);
        c.bezierCurveTo(W * 0.3 + ph2 * 0.1, gy + amp, W * 0.62 - ph2 * 0.1, gy - amp, W + 10, gy + amp * 0.4);
        c.stroke();
      }
      // um ou dois nós
      const knots = r() < 0.55 ? 1 + Math.floor(r() * 2) : 0;
      for (let i = 0; i < knots; i++) {
        const kx = r() * W, ky = y + ph * (0.25 + r() * 0.5), kr = 6 + r() * 10;
        // o veio contorna o nó: elipses compridas e achatadas, fracas, cada uma meio torta
        for (let j = 3; j >= 1; j--) {
          c.strokeStyle = "rgba(" + wd.dark + "," + (0.04 + 0.03 * j).toFixed(3) + ")";
          c.lineWidth = 0.8 + r() * 0.8;
          c.beginPath(); c.ellipse(kx + (r() - 0.5) * kr * 0.6, ky, kr * j * 1.9, kr * j * 0.32, (r() - 0.5) * 0.08, 0, Math.PI * 2); c.stroke();
        }
        const kg = c.createRadialGradient(kx, ky, 0, kx, ky, kr * 0.9);
        kg.addColorStop(0, "rgba(" + wd.dark + ",0.6)");
        kg.addColorStop(1, "rgba(" + wd.dark + ",0)");
        c.fillStyle = kg;
        c.beginPath(); c.ellipse(kx, ky, kr * 0.9, kr * 0.35, 0, 0, Math.PI * 2); c.fill();
      }
      c.restore();
      // emenda comprida embaixo da tábua e emendas de topo, desencontradas
      c.fillStyle = wd.seam; c.fillRect(0, y + ph - 1.5, W, 1.5);
      c.fillStyle = "rgba(255,230,200,0.04)"; c.fillRect(0, y + ph, W, 1);
      for (let x = (row % 2 ? 0.35 : 0.8) * 520 - 520; x < W; x += 480 + r() * 260) {
        if (x < 0) continue;
        c.fillStyle = wd.seam; c.fillRect(x, y, 1.5, ph);
      }
    }

    // as marcas de fogo (mais do lado de fora da folha, onde se vê)
    const sx0 = sheet ? sheet.x : W * 0.3, sx1 = sheet ? sheet.x + sheet.w : W * 0.7;
    const spot = () => {
      const left = sx0 - 20, right = W - sx1 - 20;
      if (left + right < 80 || r() < 0.15) return r() * W;
      return r() * (left + right) < left ? r() * left : sx1 + 20 + r() * right;
    };
    const n = Math.round(scorch * 10 * Math.max(0.6, W / 1440));
    for (let i = 0; i < n; i++) charPatch(c, spot(), r() * H, 34 + r() * 90, r, wd);
    const rings = Math.round(scorch * 5);
    for (let i = 0; i < rings; i++) burnRing(c, spot(), 40 + r() * (H - 80), 24 + r() * 16, r);
    const holes = Math.round(scorch * 7);
    for (let i = 0; i < holes; i++) burnHole(c, spot(), r() * H, 3 + r() * 5, r);

    // sombra nos cantos
    const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.55)");
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);
  }

  // um pedaço de madeira que pegou fogo: halo tostado, e no meio o carvão rachado em blocos
  function charPatch(c, x, y, R, r, wd) {
    // o tostado em volta, irregular (vários círculos fora do centro)
    for (let i = 0; i < 5; i++) {
      const ox = (r() - 0.5) * R * 0.5, oy = (r() - 0.5) * R * 0.3, rr = R * (0.9 + r() * 0.6);
      const g = c.createRadialGradient(x + ox, y + oy, rr * 0.2, x + ox, y + oy, rr);
      g.addColorStop(0, "rgba(12,6,3,0.3)");
      g.addColorStop(0.6, "rgba(30,14,6,0.14)");
      g.addColorStop(1, "rgba(30,14,6,0)");
      c.fillStyle = g;
      c.fillRect(x + ox - rr, y + oy - rr, rr * 2, rr * 2);
    }
    // o contorno do carvão: um borrão com o raio variando
    const nz = noise1(Math.floor(r() * 99999), 9), core = R * (0.5 + r() * 0.25), squash = 0.55 + r() * 0.3;
    c.save();
    c.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2, rr = core * (0.55 + 0.75 * nz((i / 64) * 9));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * squash;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = "#140b07";
    c.fill();
    c.clip();
    // os blocos do carvão ("pele de jacaré"), com as rachaduras entre eles
    // blocos deitados no sentido do veio, tortos, quase da cor do fundo: o que se vê é a rachadura
    const cell = Math.max(3, R * 0.075);
    for (let gy = y - core; gy < y + core; gy += cell * (0.45 + r() * 0.3)) {
      let gx = x - core - r() * cell * 2;
      while (gx < x + core) {
        const w = cell * (0.9 + r() * 1.8), h = cell * (0.4 + r() * 0.25), j = cell * 0.12;
        const t = 14 + Math.floor(r() * 12);
        c.fillStyle = "rgb(" + t + "," + Math.floor(t * 0.66) + "," + Math.floor(t * 0.48) + ")";
        c.beginPath();
        c.moveTo(gx + (r() - 0.5) * j, gy + (r() - 0.5) * j);
        c.lineTo(gx + w + (r() - 0.5) * j, gy + (r() - 0.5) * j);
        c.lineTo(gx + w + (r() - 0.5) * j, gy + h + (r() - 0.5) * j);
        c.lineTo(gx + (r() - 0.5) * j, gy + h + (r() - 0.5) * j);
        c.closePath();
        c.fill();
        c.fillStyle = "rgba(255,235,210," + (0.015 + r() * 0.03).toFixed(3) + ")";   // o brilho de carvão em cima do bloco
        c.fillRect(gx + w * 0.1, gy + h * 0.1, w * 0.8, Math.max(0.5, h * 0.18));
        gx += w + cell * (0.08 + r() * 0.1);
      }
    }
    // a beirada do carvão some no tostado (sem contorno duro)
    const fade = c.createRadialGradient(x, y, core * 0.45, x, y, core * 1.35);
    fade.addColorStop(0, "rgba(20,10,5,0)");
    fade.addColorStop(1, "rgba(28,13,6,0.85)");
    c.fillStyle = fade;
    c.fillRect(x - core * 1.4, y - core * 1.4, core * 2.8, core * 2.8);
    // algumas rachaduras ainda em brasa
    if (r() < 0.45) {
      c.strokeStyle = "rgba(255,96,24,0.28)";
      c.lineWidth = 0.9;
      for (let i = 0; i < 5; i++) {
        let px = x + (r() - 0.5) * core, py = y + (r() - 0.5) * core * squash;
        c.beginPath(); c.moveTo(px, py);
        for (let j = 0; j < 4; j++) { px += (r() - 0.5) * cell * 1.6; py += (r() - 0.5) * cell * 0.8; c.lineTo(px, py); }
        c.stroke();
      }
    }
    c.restore();
  }

  // marca de caneca quente / ferro: um anel tostado
  function burnRing(c, x, y, R, r) {
    c.save();
    c.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = "rgba(14,6,2," + (0.12 + r() * 0.12).toFixed(3) + ")";
      c.lineWidth = 2 + r() * 4;
      const a0 = r() * 6.28, a1 = a0 + 4 + r() * 2.2;
      c.beginPath(); c.ellipse(x + (r() - 0.5) * 2, y + (r() - 0.5) * 2, R, R * 0.82, 0, a0, a1); c.stroke();
    }
    c.restore();
  }

  // furinho de brasa que caiu na mesa
  function burnHole(c, x, y, R, r) {
    const g = c.createRadialGradient(x, y, 0, x, y, R * 3.2);
    g.addColorStop(0, "rgba(10,4,2,0.9)");
    g.addColorStop(0.3, "rgba(30,12,4,0.55)");
    g.addColorStop(1, "rgba(30,12,4,0)");
    c.fillStyle = g;
    c.fillRect(x - R * 3.2, y - R * 3.2, R * 6.4, R * 6.4);
    c.fillStyle = "#0a0402";
    c.beginPath(); c.ellipse(x, y, R, R * (0.6 + r() * 0.3), r() * 3, 0, Math.PI * 2); c.fill();
  }

  // ---------------------------------------------------------------- a folha queimada
  // A borda: a folha vira um retângulo de cantos redondos, e cada ponto do contorno entra pra
  // dentro uma profundidade sorteada (ruído largo + ruído fino + mordidas + cantos mais comidos).
  // outer = onde o papel acaba (a brasa); mid = onde o carvão acaba e começa o papel tostado.
  function burntEdge(g) {
    const k = g.k, D = g.depth;
    const ci = Math.min(D * 2.2, g.w / 4, g.h / 4);   // raio dos cantos
    const x0 = g.x, y0 = g.y, x1 = g.x + g.w, y1 = g.y + g.h;
    const Lw = g.w - 2 * ci, Lh = g.h - 2 * ci, A = Math.PI / 2 * ci;
    const P = 2 * (Lw + Lh) + 4 * A;
    const seed = Math.round(g.w * 7 + g.h * 13);
    const n1 = noise1(seed + 1, 64), n2 = noise1(seed + 2, 64), n3 = noise1(seed + 3, 64), n4 = noise1(seed + 5, 256);
    const r = rng(seed + 4);
    const bites = [];
    for (let i = 0, nb = Math.max(4, Math.round(P / (170 * k))); i < nb; i++) bites.push({ s: r() * P, w: (14 + r() * 40) * k, d: 0.35 + r() * 0.55 });
    // ponto e normal (pra dentro) no contorno de cantos redondos, pela distância s
    function at(s) {
      s = ((s % P) + P) % P;
      const seg = [Lw, A, Lh, A, Lw, A, Lh, A];
      let i = 0;
      while (i < 7 && s > seg[i]) { s -= seg[i]; i++; }
      switch (i) {
        case 0: return [x0 + ci + s, y0, 0, 1, -1];
        case 2: return [x1, y0 + ci + s, -1, 0, -1];
        case 4: return [x1 - ci - s, y1, 0, -1, -1];
        case 6: return [x0, y1 - ci - s, 1, 0, -1];
        default: {
          const u = s / A, base = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][(i - 1) / 2];
          const cx = [x1 - ci, x1 - ci, x0 + ci, x0 + ci][(i - 1) / 2], cy = [y0 + ci, y1 - ci, y1 - ci, y0 + ci][(i - 1) / 2];
          const a = base + u * Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a);
          return [cx + cs * ci, cy + sn * ci, -cs, -sn, u];
        }
      }
    }
    function depth(s, u) {
      // ruído largo (ondas), médio (lóbulos) e fino (os dentinhos do papel que esfarelou)
      let f = 0.08 + 0.62 * n1(s / (80 * k)) + 0.28 * n2(s / (13 * k)) + 0.2 * n4(s / (3.2 * k));
      for (let i = 0; i < bites.length; i++) {
        let ds = Math.abs(s - bites[i].s);
        ds = Math.min(ds, P - ds);
        if (ds < bites[i].w) { const q = ds / bites[i].w; f += bites[i].d * Math.sqrt(1 - q * q) * 0.7; }
      }
      if (u >= 0) f += 0.35 * Math.sin(u * Math.PI);   // os cantos queimam mais
      return D * Math.max(0.1, Math.min(1.25, f));
    }
    const outer = [], mid = [];
    const step = 1.6 * k, n = Math.max(40, Math.ceil(P / step));
    for (let i = 0; i < n; i++) {
      const s = (i / n) * P, p = at(s), d = depth(s, p[4]);
      const ch = Math.max(1.6 * k, D * (0.3 + 0.55 * n3(s / (18 * k))));
      outer.push(p[0] + p[2] * d, p[1] + p[3] * d);
      mid.push(p[0] + p[2] * (d + ch), p[1] + p[3] * (d + ch));
    }
    // a borda em pedaços (cada um com o seu ritmo de brasa no front)
    const segs = [], per = 28;
    for (let i = 0; i < n; i += per) {
      const seg = [];
      for (let j = i; j <= Math.min(n, i + per); j++) { const q = (j % n) * 2; seg.push(outer[q], outer[q + 1]); }
      segs.push(seg);
    }
    return { outer: outer, mid: mid, segs: segs };
  }

  function poly(c, pts) {
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
  }

  function page(c, g, e, color, pal) {
    const k = g.k, D = g.depth;
    const dark = (function () { const v = hex(color); return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255 < 0.45; })();
    // a sombra da folha na mesa
    c.save();
    c.filter = "blur(" + (7 * k).toFixed(1) + "px)";
    c.translate(2 * k, 6 * k);
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.beginPath(); poly(c, e.outer); c.fill();
    c.restore();

    // o carvão: do contorno de fora até o papel
    c.fillStyle = "#1a0e07";
    c.beginPath(); poly(c, e.outer); c.fill();
    c.save();
    c.beginPath(); poly(c, e.outer); poly(c, e.mid); c.clip("evenodd");
    const r = rng(Math.round(g.w * 3 + g.h));
    for (let i = 0; i < e.outer.length; i += 6) {   // cinza clara e pontos de carvão pela faixa
      const t = r();
      c.fillStyle = t < 0.5 ? "rgba(120,108,98,0.22)" : "rgba(0,0,0,0.45)";
      c.fillRect(e.outer[i] + (e.mid[i] - e.outer[i]) * r() - 0.8 * k, e.outer[i + 1] + (e.mid[i + 1] - e.outer[i + 1]) * r() - 0.8 * k, 1.6 * k, 1.6 * k);
    }
    c.restore();

    // o papel
    c.fillStyle = color;
    c.beginPath(); poly(c, e.mid); c.fill();

    // o tostado: escurece da borda pra dentro, em camadas desfocadas (presas dentro do papel)
    c.save();
    c.beginPath(); poly(c, e.mid); c.clip();
    c.lineJoin = "round";
    const toast = dark ? ["rgba(0,0,0,0.35)", "rgba(0,0,0,0.5)", "rgba(0,0,0,0.75)"]
                       : ["rgba(150,82,28,0.28)", "rgba(96,44,14,0.42)", "rgba(46,20,6,0.8)"];
    [[D * 1.9, D * 0.55, toast[0]], [D * 0.8, D * 0.25, toast[1]]].forEach((L) => {
      c.save();
      c.filter = "blur(" + Math.max(0.5, L[1]).toFixed(1) + "px)";
      c.strokeStyle = L[2];
      c.lineWidth = L[0];
      c.beginPath(); poly(c, e.mid); c.stroke();
      c.restore();
    });
    c.strokeStyle = toast[2];
    c.lineWidth = Math.max(1, 1.4 * k);
    c.beginPath(); poly(c, e.mid); c.stroke();
    // manchas tostadas que entram um pouco mais, aqui e ali
    for (let i = 0; i < e.mid.length; i += 2 * Math.max(8, Math.round(e.mid.length / 2 / 26))) {
      if (r() < 0.45) continue;
      const x = e.mid[i], y = e.mid[i + 1], rr = D * (0.6 + r() * 1.1);
      const gr = c.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, toast[1]);
      gr.addColorStop(1, dark ? "rgba(0,0,0,0)" : "rgba(150,82,28,0)");
      c.fillStyle = gr;
      c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    c.restore();

    // a brasa fininha onde o papel acaba
    c.save();
    c.lineJoin = "round";
    c.globalCompositeOperation = "lighter";
    // a brasa não é igual na borda toda: trecho aceso, trecho quase apagado
    const pm = pal ? pal.mid : "#ff6a1a", ph = pal ? pal.hot : "#ffc23d";
    const rb = rng(Math.round(g.w * 11 + g.h * 5));
    for (let i = 0; i < e.segs.length; i++) {
      const seg = e.segs[i], a = 0.15 + rb() * 0.85;
      c.beginPath();
      c.moveTo(seg[0], seg[1]);
      for (let j = 2; j < seg.length; j += 2) c.lineTo(seg[j], seg[j + 1]);
      c.strokeStyle = FOGO.rgba(pm, 0.3 * a);
      c.lineWidth = (2.5 + rb() * 2.5) * k;
      c.stroke();
      c.strokeStyle = FOGO.rgba(ph, 0.6 * a);
      c.lineWidth = (0.6 + rb() * 0.7) * k;
      c.stroke();
    }
    c.restore();
  }

  return { WOODS: WOODS, desk: desk, burntEdge: burntEdge, page: page };
})();
