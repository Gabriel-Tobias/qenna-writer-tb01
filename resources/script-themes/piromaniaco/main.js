// Piromaníaco (20/12/2026): o tema de quem escreve pegando fogo. Uma mesa de madeira escura,
// chamuscada aqui e ali (carvão rachado, marcas de brasa), e a folha com as bordas queimadas.
// Cada letra que se escreve nasce no fogo: uma frente de chama sobe pela letra e queima o papel que
// a cobria, a letra aparece em brasa e esfria até a cor da tinta, com línguas de fogo e faíscas.
// Apagar solta cinza. Enquanto se escreve, a brasa das bordas da folha aviva.
//
// Quem pinta o quê:
//  back(ctx)  = a mesa (assada uma vez) e a folha queimada por baixo do texto (a folha do editor
//               fica transparente, como na Luz de cabeceira).
//  front(ctx) = por cima do texto: o papel que ainda cobre a letra nova, o fogo, as faíscas, a cinza
//               e a brasa das bordas. Só se mexe enquanto tem fogo (quietFront).
Qenna.include("fogo.js");
Qenna.include("mesa.js");

function L5(pt, en, es, it, fr) { return { pt: pt, en: en, es: es, it: it, fr: fr }; }
function opt(id, pt, en, es, it, fr) { return { id: id, label: L5(pt, en, es, it, fr) }; }

// As folhas. A tinta quem escolhe é o app (escura no papel claro, clara no escuro).
var FOLHAS = [
  { id: "pergaminho", color: "#e8d9b8", label: L5("Pergaminho", "Parchment", "Pergamino", "Pergamena", "Parchemin") },
  { id: "marfim", color: "#f2ead8", label: L5("Marfim", "Ivory", "Marfil", "Avorio", "Ivoire") },
  { id: "velho", color: "#d8c096", label: L5("Papel velho", "Old paper", "Papel viejo", "Carta vecchia", "Vieux papier") },
  { id: "cinza", color: "#c9c2b6", label: L5("Cinzas", "Ashes", "Cenizas", "Cenere", "Cendres") },
  { id: "carvao", color: "#2a2420", label: L5("Carvão", "Charcoal", "Carbón", "Carbone", "Charbon") },
];

Qenna.theme({
  settingsTitle: L5("Chamas do coração", "Flames of the heart", "Llamas del corazón", "Fiamme del cuore", "Flammes du cœur"),
  keySounds: true,    // o som das teclas é o do fogo (o de máquina de escrever do Som Imersivo fica quieto)
  still: true,        // a mesa é parada: só repinta quando o Personalizar ou o tamanho mudam
  quietFront: true,   // a frente só repinta enquanto tem fogo
  settings: [
    { id: "folha", type: "swatches", page: true, custom: true, default: "pergaminho",
      label: L5("Cor da folha", "Page color", "Color de la hoja", "Colore del foglio", "Couleur de la feuille"),
      options: FOLHAS.map((f) => ({ id: f.id, color: f.color, label: f.label })) },
    { id: "madeira", type: "chips", default: "nogueira",
      label: L5("Madeira da mesa", "Desk wood", "Madera de la mesa", "Legno del tavolo", "Bois du bureau"), options: [
      opt("nogueira", "Nogueira", "Walnut", "Nogal", "Noce", "Noyer"),
      opt("mogno", "Mogno", "Mahogany", "Caoba", "Mogano", "Acajou"),
      opt("carvalho", "Carvalho tostado", "Toasted oak", "Roble tostado", "Rovere tostato", "Chêne grillé"),
      opt("ebano", "Ébano", "Ebony", "Ébano", "Ebano", "Ébène"),
    ] },
    { id: "chamusco", type: "slider", min: 0, max: 100, default: 55, suffix: "%",
      label: L5("Marcas de queimado na mesa", "Scorch marks on the desk", "Marcas de quemado en la mesa", "Bruciature sul tavolo", "Brûlures sur le bureau") },
    { id: "queima", type: "slider", min: 10, max: 100, default: 55, suffix: "%",
      label: L5("Bordas queimadas da folha", "Burnt page edges", "Bordes quemados de la hoja", "Bordi bruciati del foglio", "Bords brûlés de la feuille") },
    { id: "fogo", type: "chips", default: "fogo",
      label: L5("Cor do fogo", "Fire color", "Color del fuego", "Colore del fuoco", "Couleur du feu"), options: [
      opt("fogo", "Fogo", "Fire", "Fuego", "Fuoco", "Feu"),
      opt("brasa", "Brasa", "Embers", "Brasa", "Brace", "Braise"),
      opt("azul", "Gás azul", "Blue gas", "Gas azul", "Gas blu", "Gaz bleu"),
      opt("verde", "Cobre verde", "Copper green", "Cobre verde", "Rame verde", "Cuivre vert"),
      opt("roxo", "Fogo-fátuo", "Will-o'-the-wisp", "Fuego fatuo", "Fuoco fatuo", "Feu follet"),
    ] },
    { id: "estilo", type: "chips", default: "labareda",
      label: L5("Como a letra aparece", "How each letter appears", "Cómo aparece la letra", "Come appare la lettera", "Comment la lettre apparaît"), options: [
      opt("labareda", "Atravessando a chama", "Through the flames", "Atravesando la llama", "Attraverso la fiamma", "À travers la flamme"),
      opt("letra", "A própria letra pega fogo", "The letter itself catches fire", "La propia letra se prende fuego", "La lettera stessa prende fuoco", "La lettre elle-même prend feu"),
    ] },
    { id: "orientacao", type: "chips", default: "pe",
      label: L5("Orientação do fogo", "Fire orientation", "Orientación del fuego", "Orientamento del fuoco", "Orientation du feu"), options: [
      opt("pe", "Folha em pé", "Page standing up", "Hoja de pie", "Foglio in piedi", "Feuille debout"),
      opt("deitada", "Folha deitada na mesa", "Page lying on the desk", "Hoja sobre la mesa", "Foglio steso sul tavolo", "Feuille posée sur le bureau"),
    ] },
    { id: "chamas", type: "slider", min: 30, max: 200, default: 100, suffix: "%",
      label: L5("Tamanho das chamas", "Flame size", "Tamaño de las llamas", "Dimensione delle fiamme", "Taille des flammes") },
    { id: "lento", type: "slider", min: 50, max: 250, default: 100, suffix: "%",
      label: L5("Tempo da queima de cada letra", "How long each letter burns", "Tiempo que arde cada letra", "Durata del fuoco su ogni lettera", "Durée de la brûlure de chaque lettre") },
    { id: "faiscas", type: "toggle", default: true,
      label: L5("Faíscas", "Sparks", "Chispas", "Scintille", "Étincelles") },
    { id: "brasaBordas", type: "toggle", default: true,
      label: L5("As bordas da folha avivam enquanto você escreve", "The page edges glow while you write", "Los bordes de la hoja se avivan mientras escribes", "I bordi del foglio si ravvivano mentre scrivi", "Les bords de la feuille rougeoient pendant que vous écrivez") },
    { id: "cinza", type: "toggle", default: true,
      label: L5("Apagar solta cinza", "Deleting drops ash", "Borrar suelta ceniza", "Cancellare lascia cenere", "Effacer laisse de la cendre") },
    { id: "som", type: "toggle", default: true,
      label: L5("Som do fogo", "Fire sound", "Sonido del fuego", "Suono del fuoco", "Son du feu") },
    { id: "volume", type: "slider", min: 0, max: 100, default: 50, suffix: "%", enabledBy: "som",
      label: L5("Volume", "Volume", "Volumen", "Volume", "Volume") },
    { id: "crepitar", type: "toggle", default: true, enabledBy: "som",
      label: L5("Crepitar de fundo enquanto você escreve", "Background crackling while you write", "Crepitar de fondo mientras escribes", "Crepitio di sottofondo mentre scrivi", "Crépitement de fond pendant que vous écrivez") },
    // lidos pelo app (PyroFx), não por este roteiro: o fogo na interface
    { id: "hudFaiscas", type: "toggle", default: true,
      label: L5("Faíscas saindo da interface", "Sparks drifting off the interface", "Chispas saliendo de la interfaz", "Scintille che escono dall'interfaccia", "Étincelles qui s'échappent de l'interface") },
    { id: "queimarTelas", type: "toggle", default: true,
      label: L5("As telas pegam fogo ao fechar", "Panels burn away when closed", "Las pantallas se queman al cerrarse", "I pannelli bruciano quando si chiudono", "Les panneaux brûlent en se fermant") },
  ],

  create(app) {
    const num = (v, d) => { const n = Number(v); return v === undefined || v === null || v === "" || !isFinite(n) ? d : n; };
    function look() {
      const s = app.settings || {};
      const fid = s.folha || "pergaminho";
      let page = null;
      for (let i = 0; i < FOLHAS.length; i++) if (FOLHAS[i].id === fid) page = FOLHAS[i].color;
      if (!page) page = /^#[0-9a-fA-F]{6}$/.test(fid) ? fid : (app.palette && app.palette.page) || "#e8d9b8";
      return {
        page: page.substr(0, 7),
        madeira: MESA.WOODS[s.madeira] ? s.madeira : "nogueira",
        chamusco: num(s.chamusco, 55) / 100,
        queima: num(s.queima, 55) / 100,
        fogo: FOGO.PALETTES[s.fogo] ? s.fogo : "fogo",
        estilo: s.estilo === "letra" ? "letra" : "labareda",
        deitada: s.orientacao === "deitada",
        chamas: num(s.chamas, 100) / 100,
        lento: num(s.lento, 100) / 100,
        faiscas: s.faiscas !== false,
        brasa: s.brasaBordas !== false,
        cinza: s.cinza !== false,
        som: s.som !== false,
        volume: num(s.volume, 50) / 100,
        crepitar: s.crepitar !== false,
      };
    }
    const live = () => !!(app.live && app.view && app.scale);

    // ---------------------------------------------------------------- caches da mesa e da folha
    let deskCv = null, deskKey = "";
    let pageCv = null, pageKey = "", edge = null;

    function pageGeo(st) {
      const sh = app.sheet;
      if (!sh || !(sh.w > 0) || !(sh.h > 0)) return null;
      const k = sh.w / 666;
      // a queima não pode chegar no texto: no app, fica dentro da margem da folha
      const margin = live() && app.margin > 0 ? app.margin : sh.w * 0.08;
      const depth = Math.min((5 + st.queima * 22) * k, margin * 0.42);
      return { x: sh.x, y: sh.y, w: sh.w, h: sh.h, k: k, depth: Math.max(2, depth), margin: margin };
    }

    function bakeDesk(st, pr) {
      const W = app.width, H = app.height;
      const key = [Math.round(W), Math.round(H), pr.toFixed(2), st.madeira, st.chamusco.toFixed(2)].join("|");
      if (deskCv && key === deskKey) return deskCv;
      deskKey = key;
      deskCv = Qenna.canvas(Math.max(1, Math.ceil(W * pr)), Math.max(1, Math.ceil(H * pr)));
      const c = deskCv.getContext("2d");
      c.scale(pr, pr);
      MESA.desk(c, W, H, st.madeira, st.chamusco, app.sheet);
      return deskCv;
    }

    // a folha queimada, numa tela do tamanho dela com folga pra sombra
    function bakePage(st, g, pr) {
      const key = [g.x.toFixed(1), g.y.toFixed(1), g.w.toFixed(1), g.h.toFixed(1), pr.toFixed(2), st.page, st.fogo, g.depth.toFixed(2)].join("|");
      if (pageCv && key === pageKey) return pageCv;
      pageKey = key;
      const pad = Math.ceil(g.depth * 2 + 24);
      edge = MESA.burntEdge(g);
      pageCv = Qenna.canvas(Math.max(1, Math.ceil((g.w + pad * 2) * pr)), Math.max(1, Math.ceil((g.h + pad * 2) * pr)));
      pageCv.pad = pad;
      const c = pageCv.getContext("2d");
      c.scale(pr, pr);
      c.translate(pad - g.x, pad - g.y);
      MESA.page(c, g, edge, st.page, FOGO.PALETTES[st.fogo]);
      return pageCv;
    }

    // ---------------------------------------------------------------- o fogo
    const burns = [];     // uma por letra: { x, y, w, h, t, scroll, life, seed }
    const sparks = [];    // { x, y, vx, vy, t, life, r, scroll }
    const ash = [];       // { x, y, vx, vy, t, life, r, rot, scroll }
    let heat = 0;         // a brasa das bordas, 0..1
    let busyLast = false;
    let lastCaret = null, prevCaret = null;

    // ---------------------------------------------------------------- o som
    // A cada letra, um trecho curto da fogueira (quatro, sorteados) e às vezes um estalo; apagar chia.
    // O crepitar de fundo é um loop da fogueira que sobe com a escrita e some devagar quando se para.
    let lastWhoosh = -1e9, roar = 0, loopVol = 0, roarAt = 0;
    const LOOP = "som/crepitar.wav";
    function sfx(kind) {
      const st = look();
      if (!st.som || st.volume <= 0 || !live()) return;
      const v = st.volume, t = Qenna.now();
      if (kind === "char") {
        // digitação rápida: não empilha um "fff" em cima do outro
        if (t - lastWhoosh > 55) {
          lastWhoosh = t;
          Qenna.sound("som/fogo" + (1 + Math.floor(Math.random() * 4)) + ".wav", v * (0.75 + Math.random() * 0.2));
        }
        if (Math.random() < 0.3) Qenna.sound("som/estalo" + (1 + Math.floor(Math.random() * 3)) + ".wav", v * (0.6 + Math.random() * 0.3));
      } else if (kind === "back") {
        Qenna.sound("som/chiado.wav", v * 0.5);
      }
    }
    // o volume do loop agora (0 = parado)
    function loopTarget() {
      const st = look();
      if (!st.som || !st.crepitar || !live()) return 0;
      return st.volume * 0.9 * Math.pow(roar, 0.7);
    }
    function setLoop(v) {
      if (Math.abs(v - loopVol) < 0.01 && !(v === 0 && loopVol !== 0)) return;
      loopVol = v;
      Qenna.loop(LOOP, v);
    }
    function silence() { roar = 0; setLoop(0); }

    const scrollNow = () => (live() && app.scroll ? app.scroll.pos || 0 : 0);
    const copyCaret = () => (app.caret ? { x: app.caret.x, y: app.caret.y, h: app.caret.h } : null);

    // A largura da letra: entre onde o cursor estava e onde está agora (mesma linha). Se a letra
    // quebrou de linha, a largura média da fonte, ajustada pro jeito da letra.
    function glyphSpan(text) {
      const cur = app.caret;
      if (!cur || !(cur.h > 0)) return null;
      const cw = app.charWidth > 0 ? app.charWidth : cur.h * 0.45;
      const p = prevCaret;
      if (p && Math.abs(p.y - cur.y) < 0.5 && cur.x > p.x && cur.x - p.x < cw * 4) return { x: p.x, w: cur.x - p.x };
      const ch = text || "n";
      const f = /[mwMW@%]/.test(ch) ? 1.45 : /[A-Z0-9]/.test(ch) ? 1.15 : /[iljtf.,;:'!|]/.test(ch) ? 0.5 : 1;
      return { x: cur.x - cw * f, w: cw * f };
    }

    function ignite(text) {
      const st = look(), sp = glyphSpan(text);
      if (!sp) return;
      const cur = app.caret, sc = scrollNow();
      if (burns.length > 80) burns.splice(0, burns.length - 80);
      // a letra que pega fogo sozinha arde um pouco mais (não tem a chama pra contar a história)
      const letra = st.estilo === "letra";
      burns.push({ x: sp.x, w: Math.max(1, sp.w), y: cur.y, h: cur.h, t: 0, scroll: sc,
                   life: (letra ? 1.7 : 1.05) * st.lento, reveal: 0.3 * st.lento, seed: Math.random() * 1000 });
      if (st.faiscas) {
        const n = Math.round((letra ? 1 + Math.random() * 3 : 3 + Math.random() * 4) * Math.min(1.6, st.chamas));
        for (let i = 0; i < n && sparks.length < 400; i++) {
          let vx, vy;
          if (st.deitada) {
            // vista de cima, a faísca sobe na direção de quem olha: aqui ela só se espalha em volta
            const an = Math.random() * Math.PI * 2, sp2 = cur.h * (0.6 + Math.random() * 1.4) * st.chamas;
            vx = Math.cos(an) * sp2; vy = Math.sin(an) * sp2;
          } else {
            vx = (Math.random() - 0.5) * cur.h * 1.6; vy = -cur.h * (1.5 + Math.random() * 2.6) * st.chamas;
          }
          sparks.push({ x: sp.x + Math.random() * sp.w, y: cur.y + cur.h * (0.3 + Math.random() * 0.5), vx: vx, vy: vy,
                        t: -Math.random() * 0.15 * st.lento, life: 0.5 + Math.random() * 0.8, r: cur.h * (0.03 + Math.random() * 0.04), scroll: sc });
        }
      }
      heat = Math.min(1, heat + 0.22);
      if (roar === 0) roarAt = Qenna.now();
      roar = Math.min(1, roar + 0.14);
      sfx("char");
    }

    function dropAsh() {
      const st = look(), cur = app.caret;
      sfx("back");
      if (!st.cinza || !cur || !(cur.h > 0)) return;
      const sc = scrollNow(), cw = app.charWidth > 0 ? app.charWidth : cur.h * 0.45;
      for (let i = 0; i < 6 && ash.length < 200; i++) {
        // deitada, a cinza não "cai" pela tela: assenta na folha, espalhando um pouco
        ash.push({ x: cur.x + (Math.random() - 0.2) * cw * 1.4, y: cur.y + cur.h * (0.2 + Math.random() * 0.6), flat: st.deitada,
                   vx: (Math.random() - 0.5) * cur.h * 0.8, vy: st.deitada ? (Math.random() - 0.5) * cur.h * 0.8 : -cur.h * Math.random() * 0.5,
                   t: 0, life: 0.8 + Math.random() * 0.7, r: cur.h * (0.04 + Math.random() * 0.05), rot: Math.random() * 6.28, scroll: sc });
      }
    }

    // ---------------------------------------------------------------- pintura
    return {
      back(ctx) {
        const st = look(), pr = app.pixelRatio || 1;
        const W = app.width, H = app.height;
        ctx.drawImage(bakeDesk(st, pr), 0, 0, W, H);
        const g = pageGeo(st);
        if (!g) return;
        const cv = bakePage(st, g, pr), pad = cv.pad;
        ctx.drawImage(cv, g.x - pad, g.y - pad, g.w + pad * 2, g.h + pad * 2);
      },

      front(ctx) {
        const st = look(), g = pageGeo(st);
        if (!g) return;
        const pal = FOGO.PALETTES[st.fogo], dark = FOGO.luma(st.page) < 0.45;
        const v = live() ? app.view : { x: 0, y: 0, w: app.width, h: app.height };
        const sc = scrollNow(), now = (Qenna.now() / 1000);
        ctx.save();
        ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();

        // a brasa das bordas
        if (st.brasa && heat > 0.01 && edge) FOGO.edgeGlow(ctx, edge, pal, heat, now, g.k, dark);
        // a prévia do painel de Temas: um canto da folha ainda queimando
        if (!live()) FOGO.cornerFire(ctx, g, pal, app.time || now, dark, st.deitada);

        // cada letra no fogo (o texto anda com a rolagem: a letra vai junto)
        if (live()) {
          // a chama sobe por cima do que estiver acima da linha (só a vista recorta); a letra que
          // rolou pra fora da área de texto não queima mais à vista
          const t0 = app.text || v;
          for (let i = 0; i < burns.length; i++) {
            const b = burns[i], dy = b.scroll - sc;
            b.dy = dy;
          }
          // em passes: todos os papéis que cobrem letra, depois o calor, depois as chamas e a fumaça.
          // (o papel de uma letra nova por cima do brilho da anterior deixava uma faixa clara)
          for (let ph = 0; ph < 4; ph++)
            for (let i = 0; i < burns.length; i++) {
              const b = burns[i];
              if (b.y + b.dy + b.h < t0.y || b.y + b.dy > t0.y + t0.h) continue;
              FOGO.letter(ctx, b, b.dy, pal, st, dark, now, ph);
            }
        }
        FOGO.sparks(ctx, sparks, sc, pal, dark);
        FOGO.ash(ctx, ash, sc, dark);
        ctx.restore();
      },

      tick(dt) {
        for (let i = burns.length - 1; i >= 0; i--) { burns[i].t += dt; if (burns[i].t > burns[i].life) burns.splice(i, 1); }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.t += dt;
          if (s.t > s.life) { sparks.splice(i, 1); continue; }
          if (s.t < 0) continue;
          s.vx *= Math.exp(-dt * 1.5); s.vy *= Math.exp(-dt * 1.1);
          s.vx += (Math.random() - 0.5) * s.r * 120 * dt;
          s.x += s.vx * dt; s.y += s.vy * dt;
        }
        for (let i = ash.length - 1; i >= 0; i--) {
          const a = ash[i];
          a.t += dt;
          if (a.t > a.life) { ash.splice(i, 1); continue; }
          if (a.flat) a.vy *= Math.exp(-dt * 2);   // deitada: assenta na folha
          else a.vy += a.r * 60 * dt;               // a cinza cai devagar, balançando
          a.vx = a.vx * Math.exp(-dt * 2) + Math.sin(a.t * 7 + a.rot) * a.r * (a.flat ? 6 : 20) * dt;
          a.x += a.vx * dt; a.y += a.vy * dt; a.rot += dt * 3;
        }
        // a brasa das bordas esfria em uns 3 s (desligada no Personalizar, nem acende)
        heat = look().brasa && heat > 0.01 ? heat * Math.exp(-dt * 1.5) : 0;
        // o crepitar: o fogo baixa devagar (uns 7 s até sumir), pelo relógio de verdade. Sem nada pra
        // desenhar, ele se acorda sozinho (wake) em vez de manter a frente repintando.
        const tn = Qenna.now(), el = Math.min(1, (tn - roarAt) / 1000);
        roarAt = tn;
        roar = roar > 0.02 ? roar * Math.exp(-el * 0.55) : 0;
        setLoop(roar > 0 ? loopTarget() : 0);
        const busy = burns.length > 0 || sparks.length > 0 || ash.length > 0 || heat > 0;
        if (roar > 0 && !busy && live()) Qenna.editor.wake(0.12);
        // um quadro a mais depois do último fogo, pra não sobrar chama parada na folha
        const more = busy || busyLast;
        busyLast = busy;
        return more;
      },

      key(e) {
        if (!live() || e.ctrl || e.alt) return;
        if (e.kind === "char") ignite(e.text);
        else if (e.kind === "back") dropAsh();
        else if (e.kind === "space" || e.kind === "enter") heat = Math.min(1, heat + 0.05);
      },

      event(name) {
        if (name === "layout") { if (live()) Qenna.editor.scrollbar(false); return; }
        if (name === "caret") {
          // a posição de antes da letra entrar (a tecla chega depois do cursor andar)
          prevCaret = lastCaret;
          lastCaret = copyCaret();
        } else if (name === "settings") {
          if (live()) Qenna.editor.scrollbar(false);
          if (live()) Qenna.editor.repaintDesk();
          if (roar > 0) setLoop(loopTarget());   // volume ou crepitar mudaram com o fogo aceso
        } else if (name === "start" || name === "stop" || name === "blur") {
          burns.length = 0; sparks.length = 0; ash.length = 0; heat = 0;
          // sem a barra cinza ao lado da folha queimada (destoava): rola pela roda/touchpad.
          // Ao trocar de tema o app devolve a barra sozinho.
          if (name === "start" && live()) Qenna.editor.scrollbar(false);
          silence();
          prevCaret = null; lastCaret = copyCaret();
          if (live()) Qenna.editor.repaint();
        }
      },
    };
  },
});
