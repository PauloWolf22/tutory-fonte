/* Fonte Tutory → arquivo TrueType (.ttf) montado no navegador a partir do desenho de glifos.js.
   Contornos em linhas retas (os arcos já vêm amostrados), 1000 unidades por em, sem hinting.
   Uso: const buf = FonteTutory.ttf(P, italico) → ArrayBuffer pronto para new FontFace('Tutory', buf, {...}). */
(function(){
  const FT = window.FonteTutory;
  const ASC = 960, DESC = -260;

  // TrueType: contorno externo no sentido horário, furo no anti-horário (preenchimento nonzero)
  const area = c => { let a = 0; for (let i = 0; i < c.length; i++){ const p = c[i], q = c[(i + 1) % c.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  function limpa(c){
    const r = []; c.forEach(p => { const q = [Math.round(p[0]), Math.round(p[1])], u = r[r.length - 1]; if (!u || u[0] !== q[0] || u[1] !== q[1]) r.push(q); });
    while (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop();
    return r.length >= 3 ? r : null;
  }
  function contornos(g, dx){
    const out = [];
    g.p.forEach(parte => {
      const cs = parte.map(c => limpa(c.map(p => [p[0] + dx, p[1]]))).filter(Boolean); if (!cs.length) return;
      const maior = cs.reduce((m, c) => Math.abs(area(c)) > Math.abs(area(m)) ? c : m, cs[0]);
      cs.forEach(c => { const externo = cs.length === 1 || c === maior, a = area(c); if ((externo && a > 0) || (!externo && a < 0)) c.reverse(); out.push(c); });
    });
    return out;
  }

  // escritor binário simples (big-endian)
  function B(){ const a = []; return {a, u8:v => a.push(v & 255), u16:v => a.push((v >> 8) & 255, v & 255), i16(v){ this.u16(v < 0 ? v + 65536 : v); }, u32:v => a.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255), tag:s => { for (const ch of s) a.push(ch.charCodeAt(0)); }, pad(){ while (a.length % 4) a.push(0); }}; }
  const soma = a => { let s = 0; for (let i = 0; i < a.length; i += 4) s = (s + ((a[i] << 24) | ((a[i + 1] || 0) << 16) | ((a[i + 2] || 0) << 8) | (a[i + 3] || 0))) >>> 0; return s; };

  function ttf(P = 1, ital = false, nomePeso = 'Regular', classe = 400){
    const chars = [' ', ...new Set(FT.CARACTERES + 'ı')].filter((c, i, A) => A.indexOf(c) === i);
    const glifos = [{u:null, adv:500, cs:[]}]; // .notdef vazio
    chars.forEach(ch => {
      if (ch === ' '){ glifos.push({u:32, adv:230, cs:[]}); glifos.push({u:160, adv:230, cs:[]}); return; }
      const g = FT.glifo(ch, P, 'T', ital); if (!g) return;
      glifos.push({u:ch.codePointAt(0), adv:Math.round(g.lsb + g.w + g.rsb), cs:contornos(g, g.lsb)});
    });
    // glyf + loca
    const glyf = B(), loca = []; let maxPts = 0, maxCts = 0, xMin = 1e9, yMin = 1e9, xMax = -1e9, yMax = -1e9;
    glifos.forEach(G => {
      loca.push(glyf.a.length);
      if (!G.cs.length){ G.lsb = 0; return; }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0;
      G.cs.forEach(c => c.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); n++; }));
      G.lsb = x0; maxPts = Math.max(maxPts, n); maxCts = Math.max(maxCts, G.cs.length);
      xMin = Math.min(xMin, x0); yMin = Math.min(yMin, y0); xMax = Math.max(xMax, x1); yMax = Math.max(yMax, y1);
      glyf.i16(G.cs.length); glyf.i16(x0); glyf.i16(y0); glyf.i16(x1); glyf.i16(y1);
      let fim = -1; G.cs.forEach(c => { fim += c.length; glyf.u16(fim); });
      glyf.u16(0); // sem instruções
      const pts = G.cs.flat(); pts.forEach(() => glyf.u8(1)); // todos os pontos na curva
      let px = 0; pts.forEach(([x]) => { glyf.i16(x - px); px = x; });
      let py = 0; pts.forEach(([, y]) => { glyf.i16(y - py); py = y; });
      glyf.pad();
    });
    loca.push(glyf.a.length);
    const N = glifos.length, nomeFam = 'Tutory', sub = nomePeso + (ital ? ' Italic' : '');
    const head = B(); head.u32(0x00010000); head.u32(0x00010000); head.u32(0); head.u32(0x5F0F3CF5); head.u16(0x000B); head.u16(1000);
    for (let i = 0; i < 4; i++) head.u32(0); head.i16(xMin); head.i16(yMin); head.i16(xMax); head.i16(yMax);
    head.u16((classe >= 700 ? 1 : 0) | (ital ? 2 : 0)); head.u16(8); head.i16(2); head.i16(1); head.i16(0);
    const advMax = Math.max(...glifos.map(g => g.adv));
    const hhea = B(); hhea.u32(0x00010000); hhea.i16(ASC); hhea.i16(DESC); hhea.i16(0); hhea.u16(advMax); hhea.i16(Math.min(...glifos.map(g => g.lsb))); hhea.i16(0); hhea.i16(xMax);
    hhea.i16(ital ? 1000 : 1); hhea.i16(ital ? Math.round(1000 * Math.tan(10 * Math.PI / 180)) : 0); hhea.i16(0); for (let i = 0; i < 4; i++) hhea.i16(0); hhea.i16(0); hhea.u16(N);
    const maxp = B(); maxp.u32(0x00010000); maxp.u16(N); maxp.u16(maxPts); maxp.u16(maxCts); maxp.u16(0); maxp.u16(0); maxp.u16(2); for (let i = 0; i < 8; i++) maxp.u16(0);
    const hmtx = B(); glifos.forEach(g => { hmtx.u16(g.adv); hmtx.i16(g.lsb); });
    const lc = B(); loca.forEach(o => lc.u32(o));
    // cmap formato 4: um segmento por caractere
    const mapa = glifos.map((g, i) => [g.u, i]).filter(x => x[0] != null).sort((a, b) => a[0] - b[0]);
    const segs = mapa.map(([u, i]) => [u, u, (i - u + 65536) % 65536]).concat([[0xFFFF, 0xFFFF, 1]]), sc = segs.length;
    const f4 = B(); const es = Math.floor(Math.log2(sc)), sr = 2 * 2 ** es;
    f4.u16(4); f4.u16(16 + sc * 8); f4.u16(0); f4.u16(sc * 2); f4.u16(sr); f4.u16(es); f4.u16(sc * 2 - sr);
    segs.forEach(s => f4.u16(s[1])); f4.u16(0); segs.forEach(s => f4.u16(s[0])); segs.forEach(s => f4.u16(s[2])); segs.forEach(() => f4.u16(0));
    const cmap = B(); cmap.u16(0); cmap.u16(1); cmap.u16(3); cmap.u16(1); cmap.u32(12); cmap.a.push(...f4.a);
    // name
    const nomes = [[1, nomeFam + (classe === 400 || classe === 700 ? '' : ' ' + nomePeso)], [2, classe === 400 || classe === 700 ? (classe === 700 ? 'Bold' : 'Regular') + (ital ? ' Italic' : '') : (ital ? 'Italic' : 'Regular')], [3, 'Tutory-' + sub.replace(/ /g, '') + '-prova'], [4, nomeFam + ' ' + sub], [6, 'Tutory-' + sub.replace(/ /g, '')], [16, nomeFam], [17, sub]];
    const nm = B(), txt = []; nm.u16(0); nm.u16(nomes.length); nm.u16(6 + nomes.length * 12);
    let off = 0; nomes.forEach(([id, s]) => { const by = []; for (const ch of s){ const c = ch.charCodeAt(0); by.push(c >> 8, c & 255); } nm.u16(3); nm.u16(1); nm.u16(0x409); nm.u16(id); nm.u16(by.length); nm.u16(off); off += by.length; txt.push(...by); });
    nm.a.push(...txt);
    const post = B(); post.u32(0x00030000); post.u32(ital ? (-10 * 65536) >>> 0 : 0); post.i16(-100); post.i16(50); for (let i = 0; i < 5; i++) post.u32(0);
    const os2 = B(), med = Math.round(glifos.reduce((s, g) => s + g.adv, 0) / N);
    os2.u16(4); os2.i16(med); os2.u16(classe); os2.u16(5); os2.u16(0);
    [650, 600, 0, 75, 650, 600, 0, 350, Math.round(56 * P), 300].forEach(v => os2.i16(v)); os2.i16(0);
    for (let i = 0; i < 10; i++) os2.u8(0); os2.u32(1); os2.u32(0); os2.u32(0); os2.u32(0); os2.tag('TUTO');
    os2.u16((ital ? 1 : 0) | (classe >= 700 ? 32 : 0) | (!ital && classe < 700 ? 64 : 0) | 128); os2.u16(32); os2.u16(Math.min(0xFFFF, mapa[mapa.length - 1][0]));
    os2.i16(ASC); os2.i16(DESC); os2.i16(0); os2.u16(ASC); os2.u16(-DESC); os2.u32(1); os2.u32(0); os2.i16(540); os2.i16(700); os2.u16(0); os2.u16(32); os2.u16(1);
    // montagem do arquivo
    const T = [['OS/2', os2], ['cmap', cmap], ['glyf', glyf], ['head', head], ['hhea', hhea], ['hmtx', hmtx], ['loca', lc], ['maxp', maxp], ['name', nm], ['post', post]];
    const n = T.length, es2 = Math.floor(Math.log2(n)), sr2 = 16 * 2 ** es2, cab = B();
    cab.u32(0x00010000); cab.u16(n); cab.u16(sr2); cab.u16(es2); cab.u16(n * 16 - sr2);
    let pos = 12 + n * 16; const corpo = [];
    T.forEach(([tag, t]) => { const dados = t.a.slice(), len = dados.length; while (dados.length % 4) dados.push(0); cab.tag(tag); cab.u32(soma(dados)); cab.u32(pos); cab.u32(len); pos += dados.length; corpo.push(...dados); });
    const tudo = cab.a.concat(corpo);
    const iHead = 12 + n * 16 + T.slice(0, 3).reduce((s, [, t]) => s + Math.ceil(t.a.length / 4) * 4, 0) + 8;
    const aj = (0xB1B0AFBA - soma(tudo)) >>> 0; tudo[iHead] = aj >>> 24; tudo[iHead + 1] = (aj >>> 16) & 255; tudo[iHead + 2] = (aj >>> 8) & 255; tudo[iHead + 3] = aj & 255;
    return new Uint8Array(tudo).buffer;
  }
  FT.ttf = ttf;
})();
