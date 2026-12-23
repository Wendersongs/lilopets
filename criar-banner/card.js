// Desenha o card da agenda da Lillopets (1080x1350) em CAMADAS independentes.
// Cada camada tem seu próprio canvas e só é redesenhada quando a parte dela do estado muda.
//   textos     -> fundo, nome, faixas, cartão do calendário vazio
//   fotos      -> as 3 polaroides
//   telefone   -> botão verde do WhatsApp
//   calendario -> mês/ano, quadradinhos dos dias, legenda
//   carimbo    -> carimbo opcional por cima de tudo
(function () {
  const W = 1080, H = 1350;
  const C = {
    fundo1: '#0F4C4F', fundo2: '#082A2F', rosa: '#F2789F', rosaEsc: '#D9577F',
    ouro: '#F6C453', creme: '#FFF7EE', tinta: '#0B3B3E', zap: '#25D366', zapEsc: '#128C7E'
  };
  const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const ORDEM = ['textos', 'fotos', 'telefone', 'calendario', 'carimbo'];

  // ---------- utilidades ----------
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function sombra(g, cor, blur, dx, dy) { g.shadowColor = cor; g.shadowBlur = blur; g.shadowOffsetX = dx || 0; g.shadowOffsetY = dy || 0; }
  function semSombra(g) { sombra(g, 'transparent', 0, 0, 0); }
  function pata(g, cx, cy, size, rot, cor) {
    g.save(); g.translate(cx, cy); g.rotate((rot || 0) * Math.PI / 180); g.scale(size / 100, size / 100); g.translate(-50, -50);
    g.fillStyle = cor;
    const el = (x, y, rx, ry, a) => { g.beginPath(); g.ellipse(x, y, rx, ry, a * Math.PI / 180, 0, Math.PI * 2); g.fill(); };
    el(50, 66, 24, 20, 0); el(22, 40, 10, 13, -20); el(40, 24, 10, 13, -6); el(60, 24, 10, 13, 6); el(78, 40, 10, 13, 20);
    g.restore();
  }
  function brilho(g, x, y, s, alpha) {
    g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.globalAlpha = alpha; g.fillStyle = C.ouro;
    g.fill(new Path2D('M20 0 C22 14 26 18 40 20 C26 22 22 26 20 40 C18 26 14 22 0 20 C14 18 18 14 20 0Z'));
    g.restore();
  }
  // texto com espaçamento entre letras/palavras (funciona em qualquer navegador)
  function larguraEspacada(g, t, ls, ws) {
    let w = 0; for (const ch of t) w += g.measureText(ch).width + ls + (ch === ' ' ? ws : 0);
    return w - ls;
  }
  function textoEspacado(g, t, x, y, ls, ws, modo) {
    for (const ch of t) {
      if (modo === 'stroke') g.strokeText(ch, x, y); else g.fillText(ch, x, y);
      x += g.measureText(ch).width + ls + (ch === ' ' ? ws : 0);
    }
  }
  function cobrir(g, img, x, y, w, h, focoY) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
    const sx = (iw - sw) / 2, sy = (ih - sh) * (focoY / 100);
    g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  // ---------- camada TEXTOS (fundo) ----------
  function desenharTextos(g, t) {
    // fundo: gradiente 160° + brilhos coloridos
    const v = [Math.sin(160 * Math.PI / 180), -Math.cos(160 * Math.PI / 180)];
    const L = Math.abs(W * v[0]) + Math.abs(H * v[1]);
    const lg = g.createLinearGradient(W / 2 - v[0] * L / 2, H / 2 - v[1] * L / 2, W / 2 + v[0] * L / 2, H / 2 + v[1] * L / 2);
    lg.addColorStop(0, C.fundo1); lg.addColorStop(1, C.fundo2);
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    const glow = (cx, cy, rx, ry, cor) => {
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      rg.addColorStop(0, cor); rg.addColorStop(0.7, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
    };
    glow(W * .92, H * .06, 520, 420, 'rgba(242,120,159,.35)');
    glow(0, H * .55, 600, 500, 'rgba(246,196,83,.16)');
    glow(W * .6, H, 900, 700, 'rgba(37,211,102,.10)');

    g.save(); g.globalAlpha = .06;
    [[65, 75, 70, -20], [1000, 280, 80, 25], [223, 223, 46, 12], [907, 67, 54, -15], [90, 1130, 60, 30], [40, 680, 40, 0]]
      .forEach(p => pata(g, p[0], p[1], p[2], p[3], '#fff'));
    g.restore();
    brilho(g, 150, 60, 30, .9); brilho(g, 1000, 80, 38, .9); brilho(g, 70, 200, 20, .7);

    // nome
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '116px Lobster';
    const nw = g.measureText(t.nome).width;
    g.fillStyle = C.creme;
    sombra(g, 'rgba(242,120,159,.35)', 40); g.fillText(t.nome, W / 2, 92);
    sombra(g, 'rgba(0,0,0,.18)', 0, 0, 6); g.fillText(t.nome, W / 2, 92);
    semSombra(g);
    pata(g, W / 2 + nw / 2 + 36, 104, 54, 18, C.rosa);

    // faixa rosa do cargo
    g.font = '600 42px Fredoka';
    const cw = g.measureText(t.cargo).width + 76, ch = 68, cx = (W - cw) / 2, cy = 164;
    sombra(g, 'rgba(0,0,0,.25)', 30, 0, 14); g.fillStyle = C.rosaEsc; rr(g, cx, cy + 8, cw, ch, 34); g.fill(); semSombra(g);
    g.fillStyle = C.rosa; rr(g, cx, cy, cw, ch, 34); g.fill();
    g.fillStyle = '#fff'; g.fillText(t.cargo, W / 2, cy + ch / 2 + 2);

    // cartão do calendário vazio
    sombra(g, 'rgba(0,0,0,.45)', 60, 0, 24); g.fillStyle = C.rosa; rr(g, 360, 254, 700, 808, 42); g.fill(); semSombra(g);
    g.fillStyle = C.creme; rr(g, 368, 262, 684, 792, 34); g.fill();
    [440, 510, 888, 958].forEach(x => {
      const ag = g.createLinearGradient(x, 0, x + 22, 0);
      ag.addColorStop(0, '#B8862B'); ag.addColorStop(.45, '#FFE39A'); ag.addColorStop(1, '#C99A3A');
      sombra(g, 'rgba(0,0,0,.35)', 6, 0, 4); g.fillStyle = ag; rr(g, x, 238, 22, 58, 11); g.fill(); semSombra(g);
    });
    // título "Agenda" com ícone
    g.font = '700 50px Fredoka';
    const aw = g.measureText('Agenda').width, tot = 52 + 14 + aw, ax = 710 - tot / 2, ay = 330;
    g.save(); g.translate(ax, ay - 26); g.scale(52 / 48, 52 / 48);
    g.lineWidth = 4; g.strokeStyle = C.rosa; g.lineCap = 'round'; g.fillStyle = '#FFE4EC';
    rr(g, 5, 9, 38, 34, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(5, 19); g.lineTo(43, 19); g.moveTo(15, 4); g.lineTo(15, 13); g.moveTo(33, 4); g.lineTo(33, 13); g.stroke();
    g.fillStyle = C.rosa; [[15, 27], [24, 27], [33, 27], [15, 35], [24, 35]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fill(); });
    g.restore();
    g.fillStyle = C.tinta; g.textAlign = 'left'; g.fillText('Agenda', ax + 66, ay + 2);
    // dias da semana
    g.textAlign = 'center'; g.font = '700 30px Fredoka';
    'DSTQQSS'.split('').forEach((d, i) => {
      const x = 392 + i * 92;
      g.fillStyle = '#F7E6D6'; rr(g, x, 452, 88, 44, 12); g.fill();
      g.fillStyle = i === 0 ? '#E5484D' : C.tinta; g.fillText(d, x + 44, 476);
    });

    // faixa "Não deixe para a última hora!"
    g.fillStyle = C.rosaEsc; rr(g, 368, 1075, 684, 52, 26); g.fill();
    g.fillStyle = C.rosa; rr(g, 368, 1070, 684, 52, 26); g.fill();
    g.font = '600 30px Fredoka';
    const p1 = '📣 ' + t.chamada + (t.chamada_destaque ? ' ' : '');
    g.font = '600 30px Fredoka'; const w1 = g.measureText(p1).width;
    g.font = '700 30px Fredoka'; const w2 = g.measureText(t.chamada_destaque || '').width;
    let sx = 710 - (w1 + w2) / 2;
    g.textAlign = 'left'; g.font = '600 30px Fredoka'; g.fillStyle = '#fff'; g.fillText(p1, sx, 1097);
    g.font = '700 30px Fredoka'; g.fillStyle = '#FFE7A0'; g.fillText(t.chamada_destaque || '', sx + w1, 1097);

    // faixa dourada
    sombra(g, '#C9962B', 0, 0, 6); g.fillStyle = C.ouro; rr(g, 22, 1131, 1036, 60, 30); g.fill(); semSombra(g);
    g.font = '700 44px Fredoka'; g.textAlign = 'center';
    const pw = g.measureText(t.preferencia).width;
    g.fillStyle = C.tinta; g.fillText(t.preferencia, W / 2, 1163);
    pata(g, W / 2 - pw / 2 - 38, 1161, 40, 0, C.rosaEsc); pata(g, W / 2 + pw / 2 + 38, 1161, 40, 0, C.rosaEsc);
  }

  // ---------- camada FOTOS ----------
  const POLAROIDES = [
    { x: 36, y: 250, w: 285, h: 282, rot: -6 },
    { x: 52, y: 556, w: 285, h: 282, rot: 5 },
    { x: 38, y: 850, w: 275, h: 268, rot: -4 }
  ];
  function desenharFotos(g, fotos, imgs) {
    POLAROIDES.forEach((p, i) => {
      const f = fotos[i]; if (!f) return;
      g.save(); g.translate(p.x + p.w / 2, p.y + p.h / 2); g.rotate(p.rot * Math.PI / 180); g.translate(-p.w / 2, -p.h / 2);
      sombra(g, 'rgba(0,0,0,.40)', 40, 0, 18); g.fillStyle = '#fff'; rr(g, 0, 0, p.w, p.h, 14); g.fill(); semSombra(g);
      const img = imgs[f.src];
      g.save(); rr(g, 12, 12, p.w - 24, p.h - 56, 8); g.clip();
      if (img) cobrir(g, img, 12, 12, p.w - 24, p.h - 56, f.foco == null ? 30 : f.foco);
      else { g.fillStyle = '#eee'; g.fillRect(12, 12, p.w - 24, p.h - 56); }
      g.restore();
      g.font = '22px Pacifico'; g.fillStyle = C.rosaEsc; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(f.legenda || '', p.w / 2, p.h - 24);
      g.save(); g.translate(p.w / 2, 0); g.rotate(-4 * Math.PI / 180); g.fillStyle = 'rgba(246,196,83,.85)'; rr(g, -55, -16, 110, 32, 4); g.fill(); g.restore();
      g.restore();
    });
  }

  // ---------- camada TELEFONE (botão do WhatsApp) ----------
  const ZAP1 = new Path2D('M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3z');
  const ZAP2 = new Path2D('M16 5.3c-5.9 0-10.7 4.7-10.7 10.5 0 2.3.7 4.4 2.1 6.3l-1.3 3.9 4.1-1.3c1.7 1.1 3.8 1.8 5.8 1.8 5.9 0 10.7-4.7 10.7-10.6S21.9 5.3 16 5.3z');
  const ZAP3 = new Path2D('M12.2 10.1c-.3-.6-.6-.6-.8-.6h-.7c-.2 0-.6.1-1 .5-.3.4-1.3 1.2-1.3 3s1.3 3.5 1.5 3.7c.2.2 2.5 3.9 6.1 5.3 3 1.2 3.6.9 4.3.9.7-.1 2.1-.9 2.4-1.7.3-.8.3-1.6.2-1.7-.1-.2-.3-.2-.7-.4l-2.4-1.1c-.3-.1-.6-.2-.8.2l-1.1 1.4c-.2.2-.4.3-.8.1-.4-.2-1.5-.5-2.8-1.7-1-.9-1.7-2-1.9-2.4-.2-.4 0-.5.2-.7l.5-.6c.2-.2.2-.4.4-.6.1-.2.1-.5 0-.7l-1.1-2.7z');
  function desenharTelefone(g, t) {
    const x = 22, y = 1210, w = 1036, h = 122;
    sombra(g, 'rgba(0,0,0,.35)', 40, 0, 20); g.fillStyle = C.zapEsc; rr(g, x, y + 8, w, h, 61); g.fill(); semSombra(g);
    const zg = g.createLinearGradient(0, y, 0, y + h); zg.addColorStop(0, '#2EE070'); zg.addColorStop(1, C.zap);
    g.fillStyle = zg; rr(g, x, y, w, h, 61); g.fill();
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.font = '600 37px Fredoka';
    const tw = Math.max(g.measureText(t.linha1).width, g.measureText(t.linha2).width);
    let telFonte = 69; g.font = `700 ${telFonte}px Fredoka`;
    let telW = g.measureText(t.numero).width;
    // se o texto todo não couber, diminui o número
    while (90 + 22 + tw + 22 + 4 + 22 + telW > w - 60 && telFonte > 36) { telFonte -= 2; g.font = `700 ${telFonte}px Fredoka`; telW = g.measureText(t.numero).width; }
    const total = 90 + 22 + tw + 22 + 4 + 22 + telW;
    let cx = W / 2 - total / 2; const my = y + h / 2;
    g.save(); g.translate(cx, my - 45); g.scale(90 / 32, 90 / 32);
    g.fillStyle = '#fff'; g.fill(ZAP1); g.fillStyle = C.zap; g.fill(ZAP2); g.fillStyle = '#fff'; g.fill(ZAP3); g.restore();
    cx += 112;
    g.fillStyle = '#fff'; g.font = '600 37px Fredoka';
    g.fillText(t.linha1, cx, my - 19); g.fillText(t.linha2, cx, my + 21);
    cx += tw + 22;
    g.fillStyle = 'rgba(255,255,255,.7)'; rr(g, cx, my - 40, 4, 80, 2); g.fill();
    cx += 26;
    g.font = `700 ${telFonte}px Fredoka`;
    sombra(g, 'rgba(0,0,0,.15)', 0, 0, 3); g.fillStyle = '#fff'; g.fillText(t.numero, cx, my + 3); semSombra(g);
  }

  // ---------- camada CALENDÁRIO ----------
  function desenharCalendario(g, d) {
    const fech = new Set(d.fechados || []), conf = new Set(d.a_confirmar || []);
    // mês e ano
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '700 52px Fredoka';
    const m = MESES[d.mes - 1] + ' ', a = String(d.ano);
    const mw = g.measureText(m).width, anw = g.measureText(a).width;
    let x = 710 - (mw + anw) / 2;
    g.fillStyle = C.rosaEsc; g.fillText(m, x, 400); g.fillStyle = C.tinta; g.fillText(a, x + mw, 400);
    // grade
    const inicio = new Date(d.ano, d.mes - 1, 1).getDay(), total = new Date(d.ano, d.mes, 0).getDate();
    const linhas = Math.ceil((inicio + total) / 7), rh = (518 - (linhas - 1) * 6) / linhas;
    g.textAlign = 'center'; g.font = '700 40px Fredoka';
    for (let i = 0; i < linhas * 7; i++) {
      const dia = i - inicio + 1, cx = 392 + (i % 7) * 92, cy = 512 + Math.floor(i / 7) * (rh + 6);
      if (dia < 1 || dia > total) { g.fillStyle = '#F7EDE2'; rr(g, cx, cy, 88, rh, 14); g.fill(); continue; }
      if (fech.has(dia)) {
        g.fillStyle = '#B8323A'; rr(g, cx, cy + 4, 88, rh, 14); g.fill();
        g.fillStyle = '#E5484D'; rr(g, cx, cy, 88, rh, 14); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
        const ox = cx + 24, oy = cy + rh / 2 - 20;
        g.beginPath(); g.moveTo(ox + 10, oy + 10); g.lineTo(ox + 30, oy + 30); g.moveTo(ox + 30, oy + 10); g.lineTo(ox + 10, oy + 30); g.stroke();
      } else if (conf.has(dia)) {
        g.fillStyle = '#D9A22E'; rr(g, cx, cy + 4, 88, rh, 14); g.fill();
        g.fillStyle = '#F6C453'; rr(g, cx, cy, 88, rh, 14); g.fill();
        g.fillStyle = '#6B4A00'; g.fillText(dia, cx + 44, cy + rh / 2 + 2);
      } else {
        g.fillStyle = '#E3F6EA'; rr(g, cx, cy, 88, rh, 14); g.fill();
        g.strokeStyle = '#BFE8CF'; g.lineWidth = 2; rr(g, cx + 1, cy + 1, 86, rh - 2, 13); g.stroke();
        g.fillStyle = '#1E9E5A'; g.fillText(dia, cx + 44, cy + rh / 2 + 2);
      }
    }
    // legenda (canto superior direito)
    const itens = [['#2BB673', 'Disponível'], ['#E5484D', 'Fechado']];
    if (conf.size) itens.push(['#F6C453', 'A confirmar']);
    g.font = '800 21px Nunito'; g.textAlign = 'left';
    const lw = Math.max(...itens.map(i => g.measureText(i[1]).width)) + 34 + 28, lh = itens.length * 31 + 10;
    const lx = 846, ly = 156;
    g.fillStyle = 'rgba(0,0,0,.18)'; rr(g, lx, ly, lw, lh, 16); g.fill();
    itens.forEach((it, k) => {
      const iy = ly + 8 + k * 31;
      g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, lx + 14, iy, 24, 24, 7); g.fill();
      g.fillStyle = it[0]; rr(g, lx + 17, iy + 3, 18, 18, 5); g.fill();
      g.fillStyle = C.creme; g.fillText(it[1], lx + 48, iy + 13);
    });
  }

  // ---------- camada CARIMBO ----------
  function aleatorio(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function desenharCarimbo(g, c) {
    if (!c || !c.ativo) return;
    const cor = c.cor || '#5A2E12';
    const l1 = (c.linha1 || '').toUpperCase(), l2 = (c.linha2 || '').toUpperCase();
    const tmp = document.createElement('canvas').getContext('2d');
    tmp.font = '900 94px Playfair'; const w1 = l1 ? larguraEspacada(tmp, l1, 3, 24) + 9 : 0;
    tmp.font = '900 42px Playfair'; const w2 = l2 ? larguraEspacada(tmp, l2, 9, 20) + 3 : 0;
    const B = 27, PX = 44, PY = 24;
    const h1 = l1 ? 94 * 1.12 + 22 : 0, h2 = l2 ? 54 : 0;
    const cw = Math.max(w1, w2, 120), chh = h1 + h2;
    const bw = cw + 2 * PX + 2 * B, bh = chh + 2 * PY + 2 * B;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(bw) + 20; cv.height = Math.ceil(bh) + 20;
    const s = cv.getContext('2d'); s.translate(10, 10);
    s.strokeStyle = s.fillStyle = cor;
    s.lineWidth = B; rr(s, B / 2, B / 2, bw - B, bh - B, 30 - B / 2 + 8); s.stroke();
    s.lineWidth = 9; rr(s, B + 14 + 4.5, B + 14 + 4.5, bw - 2 * (B + 14) - 9, bh - 2 * (B + 14) - 9, 12); s.stroke();
    s.textBaseline = 'middle'; s.lineJoin = 'round';
    let y = B + PY;
    if (l1) {
      s.save(); s.font = '900 94px Playfair'; s.translate(0, y + h1 / 2); s.scale(1, 1.12);
      const x0 = bw / 2 - (w1 - 9) / 2;
      s.lineWidth = 9; textoEspacado(s, l1, x0, 0, 3, 24, 'stroke'); textoEspacado(s, l1, x0, 0, 3, 24, 'fill');
      s.restore(); y += h1;
    }
    if (l2) {
      s.font = '900 42px Playfair'; const x0 = bw / 2 - (w2 - 3) / 2;
      s.lineWidth = 3; textoEspacado(s, l2, x0, y + h2 / 2, 9, 20, 'stroke'); textoEspacado(s, l2, x0, y + h2 / 2, 9, 20, 'fill');
    }
    // textura de tinta falhada
    const r = aleatorio(7), img = s.getImageData(0, 0, cv.width, cv.height), px = img.data;
    for (let i = 3; i < px.length; i += 4) { const v = r(); if (v < 0.05) px[i] = 0; else if (v < 0.10) px[i] = Math.min(px[i], 160); }
    s.putImageData(img, 0, 0);
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 90; k++) {
      s.globalAlpha = .25 + r() * .5; s.beginPath();
      s.ellipse(r() * cv.width, r() * cv.height, 4 + r() * 26, 2 + r() * 8, r() * 3, 0, 7); s.fill();
    }
    g.save(); g.globalAlpha = .95;
    g.translate(c.x == null ? 685 : c.x, c.y == null ? 612 : c.y);
    g.rotate((c.angulo == null ? -37 : c.angulo) * Math.PI / 180);
    const e = c.escala == null ? 1 : c.escala; g.scale(e, e);
    g.drawImage(cv, -cv.width / 2, -cv.height / 2);
    g.restore();
  }

  // ---------- montagem ----------
  const camadas = {};
  const ultimo = {};
  function canvasDe(nome) {
    if (!camadas[nome]) { const c = document.createElement('canvas'); c.width = W; c.height = H; camadas[nome] = c; }
    return camadas[nome];
  }
  // desenha no canvas final; só refaz as camadas cuja parte do estado mudou
  function render(destino, estado, imgs) {
    ORDEM.forEach(nome => {
      const chave = JSON.stringify(estado[nome]) + (nome === 'fotos' ? Object.keys(imgs).join() : '');
      if (ultimo[nome] === chave) return;
      ultimo[nome] = chave;
      const c = canvasDe(nome), g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); semSombra(g); g.globalAlpha = 1;
      if (nome === 'textos') desenharTextos(g, estado.textos);
      if (nome === 'fotos') desenharFotos(g, estado.fotos, imgs);
      if (nome === 'telefone') desenharTelefone(g, estado.telefone);
      if (nome === 'calendario') desenharCalendario(g, estado.calendario);
      if (nome === 'carimbo') desenharCarimbo(g, estado.carimbo);
    });
    const g = destino.getContext('2d');
    g.clearRect(0, 0, W, H);
    ORDEM.forEach(n => g.drawImage(canvasDe(n), 0, 0));
  }
  function esquecer() { ORDEM.forEach(n => delete ultimo[n]); }

  // posição dos quadradinhos dos dias (para tocar e fechar/abrir no preview)
  function diaEm(estado, x, y) {
    const d = estado.calendario;
    const inicio = new Date(d.ano, d.mes - 1, 1).getDay(), total = new Date(d.ano, d.mes, 0).getDate();
    const linhas = Math.ceil((inicio + total) / 7), rh = (518 - (linhas - 1) * 6) / linhas;
    const col = Math.floor((x - 392) / 92), lin = Math.floor((y - 512) / (rh + 6));
    if (col < 0 || col > 6 || lin < 0 || lin >= linhas) return null;
    const dia = lin * 7 + col - inicio + 1;
    return dia >= 1 && dia <= total ? dia : null;
  }

  window.Card = { W, H, MESES, ORDEM, render, esquecer, diaEm };
})();
