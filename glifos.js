/* Fonte Tutory — desenho paramétrico das letras a partir das medidas da logo oficial.
   Grade: 1000 unidades por em, maiúscula = 700, linha de base = 0, y para cima.
   Medidas tiradas de assets/06_BRANCO_03.png (maiúscula de 214 px → ×3,271):
   traço vertical 37 px = 121 · traço horizontal 34 px = 112 · raio externo do O 75 px = 245
   raio do bojo do R 53 px = 173 · barra do T cortada 12 px em 34 (≈19°)
   perna do R: inclinação 0,49 · braços do Y: 0,69 · larguras T 648 U 638 O 723 R 661 Y 730.
   Cada glifo devolve {w, lsb, rsb, partes:[[contorno...], ...]}; cada parte é preenchida com evenodd. */
(function(){
  const CAP = 700;
  function norm(x, y){ const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }

  function ferramentas(P, corte){
    // pesos acima do Regular engrossam menos o traço horizontal, para as minúsculas (e, a, s) não fecharem
    const hv = 60.5 * P, hh = 56 * (P <= 1 ? P : 1 + (P - 1) * .6), CH = 0.7 * hh;
    // linha central com cantos arredondados (raio em unidades reais)
    function arredonda(pts, r, fechado){
      const n = pts.length, out = [];
      const raio = j => (!fechado && (j === 0 || j === n - 1)) ? 0 : (Array.isArray(r) ? (r[fechado ? j : j - 1] || 0) : r);
      for (let i = 0; i < n; i++){
        let ri = raio(i);
        const p = pts[i], ponta = !fechado && (i === 0 || i === n - 1);
        if (ponta || !ri){ out.push(p); continue; }
        const ia = (i - 1 + n) % n, ib = (i + 1) % n, a0 = pts[ia], b0 = pts[ib];
        const d1 = norm(p[0] - a0[0], p[1] - a0[1]), d2 = norm(b0[0] - p[0], b0[1] - p[1]);
        const th = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1])));
        if (th < 1e-3){ out.push(p); continue; }
        // o arco nunca passa do segmento (metade dele, se o vizinho também é canto arredondado) — evita laços em qualquer peso
        const l1 = Math.hypot(p[0] - a0[0], p[1] - a0[1]) * (raio(ia) ? .5 : .98), l2 = Math.hypot(b0[0] - p[0], b0[1] - p[1]) * (raio(ib) ? .5 : .98);
        let t = ri * Math.tan(th / 2); const tm = Math.min(l1, l2); if (t > tm){ t = tm; ri = t / Math.tan(th / 2); }
        const cr = d1[0] * d2[1] - d1[1] * d2[0], sg = cr > 0 ? 1 : -1;
        const a = [p[0] - d1[0] * t, p[1] - d1[1] * t], b = [p[0] + d2[0] * t, p[1] + d2[1] * t];
        const c = [a[0] - d1[1] * ri * sg, a[1] + d1[0] * ri * sg];
        const angA = Math.atan2(a[1] - c[1], a[0] - c[0]); let dA = Math.atan2(b[1] - c[1], b[0] - c[0]) - angA;
        if (sg > 0 && dA < 0) dA += 2 * Math.PI; if (sg < 0 && dA > 0) dA -= 2 * Math.PI;
        const N = 14; for (let k = 0; k <= N; k++){ const g = angA + dA * k / N; out.push([c[0] + ri * Math.cos(g), c[1] + ri * Math.sin(g)]); }
      }
      return out.filter((p, i, A) => i === 0 || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > .05);
    }
    // desloca a linha central com uma "caneta" elíptica (traço vertical hv, horizontal hh)
    function desloca(pts, fechado, pen){
      const ax = hv * pen, ay = hh * pen, q = pts.map(p => [p[0] / ax, p[1] / ay]), n = q.length, L = [], R = [];
      for (let i = 0; i < n; i++){
        let nx, ny;
        const tem0 = fechado || i > 0, tem1 = fechado || i < n - 1;
        const pv = q[(i - 1 + n) % n], pc = q[i], px = q[(i + 1) % n];
        if (tem0 && tem1){
          const d1 = norm(pc[0] - pv[0], pc[1] - pv[1]), d2 = norm(px[0] - pc[0], px[1] - pc[1]);
          const n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]], m = norm(n1[0] + n2[0], n1[1] + n2[1]);
          const s = 1 / Math.max(.25, m[0] * n1[0] + m[1] * n1[1]); nx = m[0] * s; ny = m[1] * s;
        } else { const d = tem1 ? norm(px[0] - pc[0], px[1] - pc[1]) : norm(pc[0] - pv[0], pc[1] - pv[1]); nx = -d[1]; ny = d[0]; }
        L.push([(pc[0] + nx) * ax, (pc[1] + ny) * ay]); R.push([(pc[0] - nx) * ax, (pc[1] - ny) * ay]);
      }
      return {L, R};
    }
    function corta(P0, D, alvo, tipo){ // move P0 ao longo de D até a reta y=alvo (h) ou x=alvo (v)
      const k = tipo === 'h' ? 1 : 0; if (Math.abs(D[k]) < 1e-6) return P0;
      const t = (alvo - P0[k]) / D[k]; return [P0[0] + D[0] * t, P0[1] + D[1] * t];
    }
    function traco(pts, o = {}){
      const s = arredonda(pts, o.r || 0, false), {L, R} = desloca(s, false, o.pen || 1), n = s.length;
      if (o.a){ const D = norm(s[1][0] - s[0][0], s[1][1] - s[0][1]), al = o.a === 'h' ? s[0][1] : s[0][0]; L[0] = corta(L[0], D, al, o.a); R[0] = corta(R[0], D, al, o.a); }
      if (o.b){ const D = norm(s[n - 1][0] - s[n - 2][0], s[n - 1][1] - s[n - 2][1]), al = o.b === 'h' ? s[n - 1][1] : s[n - 1][0]; L[n - 1] = corta(L[n - 1], D, al, o.b); R[n - 1] = corta(R[n - 1], D, al, o.b); }
      return [[L.concat(R.reverse())]];
    }
    function anel(x0, y0, x1, y1, r, pen){ const s = arredonda([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, true), {L, R} = desloca(s, true, pen || 1); return [[L, R]]; }
    function haste(x, y0, y1){ return [[[[x - hv, y0], [x + hv, y0], [x + hv, y1], [x - hv, y1]]]]; }
    // barra horizontal; o corte em diagonal das pontas é o traço do T da logo
    function barra(x0, x1, yc, o = {}){
      const t = yc + hh, b = yc - hh, vale = o.T || corte === 'todas';
      const cl = o.l && vale ? CH : 0, cr = o.r && vale ? CH : 0, cima = (o.lado || 'cima') === 'cima';
      return [[[[x0 + (cima ? 0 : cl), t], [x1 - (cima ? 0 : cr), t], [x1 - (cima ? cr : 0), b], [x0 + (cima ? cl : 0), b]]]];
    }
    function quadrado(x, y, l){ return [[[[x, y], [x + l, y], [x + l, y + l], [x, y + l]]]]; }
    const hd = s => hv * Math.sqrt(1 + s * s); // meia largura horizontal de um traço diagonal
    // largura horizontal D de uma diagonal de espessura "esp" que vence dx (sem contar D) e dy
    function larguraDiag(dx, dy, esp){ let D = esp; for (let i = 0; i < 8; i++) D = esp * Math.hypot(dx - D, dy) / dy; return D; }
    // Z num contorno só: barras retas, diagonal reta e corte vertical nos cantos (sem sobra)
    function zeta(x0, w, H){
      const T = 2 * hh, D = larguraDiag(w, H - 2 * T, 2 * hv * .96), cc = corte === 'todas' ? CH : 0;
      return [[[[x0, H], [x0 + w, H], [x0 + w, H - T], [x0 + D, T], [x0 + w - cc, T], [x0 + w, 0], [x0, 0], [x0, T], [x0 + w - D, H - T], [x0 + cc, H - T]]]];
    }
    return {hv, hh, CH, corte, traco, anel, haste, barra, quadrado, hd, larguraDiag, zeta};
  }

  const RO = 187, RB = 115, RM = 125, TOP = CAP;
  // desenho de cada caractere
  const DEF = {
    'A': (f) => { const w = 740, c = w / 2, s = (c - f.hd(.5)) / 700, h = f.hd(s), y = 225, xl = h + (c - h) * y / 700;
      return {w, lsb:10, rsb:10, p:[...f.traco([[h, 0], [c, TOP]], {a:'h', b:'h'}), ...f.traco([[w - h, 0], [c, TOP]], {a:'h', b:'h'}), ...f.barra(xl, w - xl, y)]}; },
    'B': (f) => ({w:650, lsb:70, rsb:45, p:[...f.haste(f.hv, 0, TOP), ...f.traco([[f.hv, TOP - f.hh], [560, TOP - f.hh], [560, 372], [f.hv, 372]], {r:RB}), ...f.traco([[f.hv, 372], [650 - f.hv, 372], [650 - f.hv, f.hh], [f.hv, f.hh]], {r:130})]}),
    'C': (f) => ({w:660, lsb:45, rsb:30, p:f.traco([[660, TOP - f.hh], [f.hv, TOP - f.hh], [f.hv, f.hh], [660, f.hh]], {r:RO})}),
    'D': (f) => ({w:690, lsb:70, rsb:45, p:[...f.haste(f.hv, 0, TOP), ...f.traco([[f.hv, TOP - f.hh], [690 - f.hv, TOP - f.hh], [690 - f.hv, f.hh], [f.hv, f.hh]], {r:RO})]}),
    'E': (f) => ({w:590, lsb:70, rsb:30, p:[...f.haste(f.hv, 0, TOP), ...f.barra(0, 590, TOP - f.hh, {r:1, lado:'cima'}), ...f.barra(0, 540, 355, {r:1, lado:'cima'}), ...f.barra(0, 590, f.hh, {r:1, lado:'baixo'})]}),
    'F': (f) => ({w:590, lsb:70, rsb:25, p:[...f.haste(f.hv, 0, TOP), ...f.barra(0, 590, TOP - f.hh, {r:1, lado:'cima'}), ...f.barra(0, 540, 340, {r:1, lado:'cima'})]}),
    'G': (f) => ({w:690, lsb:45, rsb:60, p:f.traco([[690, TOP - f.hh], [f.hv, TOP - f.hh], [f.hv, f.hh], [690 - f.hv, f.hh], [690 - f.hv, 330], [430, 330]], {r:[RO, RO, RO, 0]})}),
    'H': (f) => ({w:640, lsb:70, rsb:70, p:[...f.haste(f.hv, 0, TOP), ...f.haste(640 - f.hv, 0, TOP), ...f.barra(f.hv, 640 - f.hv, 355)]}),
    'I': (f) => ({w:2 * f.hv, lsb:70, rsb:70, p:f.haste(f.hv, 0, TOP)}),
    'J': (f) => ({w:600, lsb:35, rsb:70, p:f.traco([[600 - f.hv, TOP], [600 - f.hv, f.hh], [f.hv, f.hh], [f.hv, 300]], {r:[RO, RO]})}),
    'K': (f) => ({w:650, lsb:70, rsb:10, p:[...f.haste(f.hv, 0, TOP), ...f.traco([[f.hv, 280], [650 - f.hd(1.29), TOP]], {b:'h'}), ...f.traco([[300, 430], [650 - f.hd(.73), 0]], {b:'h'})]}),
    'L': (f) => ({w:560, lsb:70, rsb:20, p:[...f.haste(f.hv, 0, TOP), ...f.barra(0, 560, f.hh, {r:1, lado:'baixo'})]}),
    'M': (f) => { const w = 800, c = w / 2, h = f.hd(.75); return {w, lsb:70, rsb:70, p:[...f.haste(f.hv, 0, TOP), ...f.haste(w - f.hv, 0, TOP), ...f.traco([[h, TOP], [c, 240], [w - h, TOP]], {r:0, a:'h', b:'h'})]}; },
    'N': (f) => { const w = 660, h = f.hd(.75); return {w, lsb:70, rsb:70, p:[...f.haste(f.hv, 0, TOP), ...f.haste(w - f.hv, 0, TOP), ...f.traco([[h, TOP], [w - h, 0]], {a:'h', b:'h'})]}; },
    'O': (f) => ({w:723, lsb:45, rsb:45, p:f.anel(f.hv, f.hh, 723 - f.hv, TOP - f.hh, RO)}),
    'P': (f) => ({w:640, lsb:70, rsb:45, p:[...f.haste(f.hv, 0, TOP), ...f.traco([[f.hv, TOP - f.hh], [640 - f.hv, TOP - f.hh], [640 - f.hv, 296], [f.hv, 296]], {r:RB})]}),
    'Q': (f) => ({w:723, lsb:45, rsb:30, p:[...f.anel(f.hv, f.hh, 723 - f.hv, TOP - f.hh, RO), ...f.traco([[470, 240], [723 - 30, 0]], {b:'h'})]}),
    'R': (f) => ({w:661, lsb:70, rsb:15, p:[...f.haste(f.hv, 0, TOP), ...f.traco([[f.hv, TOP - f.hh], [661 - f.hv, TOP - f.hh], [661 - f.hv, 296], [f.hv, 296]], {r:RB}), ...f.traco([[440, 296], [585, 0]], {b:'h'})]}),
    'S': (f) => ({w:640, lsb:35, rsb:35, p:f.traco([[640, TOP - f.hh], [f.hv, TOP - f.hh], [f.hv, 350], [640 - f.hv, 350], [640 - f.hv, f.hh], [0, f.hh]], {r:140})}),
    'T': (f) => ({w:648, lsb:20, rsb:20, p:[...f.barra(0, 648, TOP - f.hh, {l:1, r:1, lado:'cima', T:1}), ...f.haste(324, 0, TOP - f.hh)]}),
    'U': (f) => ({w:638, lsb:70, rsb:70, p:f.traco([[f.hv, TOP], [f.hv, f.hh], [638 - f.hv, f.hh], [638 - f.hv, TOP]], {r:RO})}),
    'V': (f) => { const w = 720, c = w / 2, h = f.hd(.43); return {w, lsb:10, rsb:10, p:[...f.traco([[h, TOP], [c, 0]], {a:'h', b:'h'}), ...f.traco([[w - h, TOP], [c, 0]], {a:'h', b:'h'})]}; },
    'W': (f) => { const w = 1000, h = f.hd(.33), xs = [h, 250, 500, 750, w - h]; const p = [];
      for (let i = 0; i < 4; i++) p.push(...f.traco([[xs[i], i % 2 ? 0 : TOP], [xs[i + 1], i % 2 ? TOP : 0]], {a:'h', b:'h'})); return {w, lsb:10, rsb:10, p}; },
    'X': (f) => { const w = 700, h = f.hd(.8); return {w, lsb:10, rsb:10, p:[...f.traco([[h, TOP], [w - h, 0]], {a:'h', b:'h'}), ...f.traco([[w - h, TOP], [h, 0]], {a:'h', b:'h'})]}; },
    'Y': (f) => ({w:730, lsb:10, rsb:10, p:[...f.traco([[70, TOP], [365, 273]], {a:'h'}), ...f.traco([[660, TOP], [365, 273]], {a:'h'}), ...f.haste(365, 0, 300)]}),
    'Z': (f) => ({w:640, lsb:35, rsb:35, p:f.zeta(0, 640, TOP)}),
    // números (largura igual, 620)
    '0': (f) => ({w:620, lsb:45, rsb:45, p:f.anel(f.hv, f.hh, 620 - f.hv, TOP - f.hh, RO)}),
    '1': (f) => ({w:620, lsb:45, rsb:45, p:[...f.haste(380, 0, TOP), ...f.barra(150, 380, TOP - f.hh, {l:1, lado:'cima'})]}),
    '2': (f) => ({w:620, lsb:45, rsb:45, p:f.traco([[0, TOP - f.hh], [620 - f.hv, TOP - f.hh], [620 - f.hv, 380], [f.hv, 380], [f.hv, f.hh], [620, f.hh]], {r:[RM, RM, RM, 0]})}),
    '3': (f) => ({w:620, lsb:45, rsb:45, p:[...f.traco([[0, TOP - f.hh], [620 - f.hv, TOP - f.hh], [620 - f.hv, f.hh], [0, f.hh]], {r:RO}), ...f.barra(170, 620 - f.hv, 365)]}),
    '4': (f) => ({w:620, lsb:45, rsb:45, p:[...f.traco([[f.hv, TOP], [f.hv, 250], [620, 250]], {a:'h'}), ...f.haste(450, 0, 520)]}),
    '5': (f) => ({w:620, lsb:45, rsb:45, p:f.traco([[620, TOP - f.hh], [f.hv, TOP - f.hh], [f.hv, 390], [620 - f.hv, 390], [620 - f.hv, f.hh], [0, f.hh]], {r:[0, 0, RM, RM]})}),
    '6': (f) => ({w:620, lsb:45, rsb:45, p:f.traco([[580, TOP - f.hh], [f.hv, TOP - f.hh], [f.hv, f.hh], [620 - f.hv, f.hh], [620 - f.hv, 390], [f.hv, 390]], {r:[160, RM, RM, RM]})}),
    // 7: barra e diagonal num contorno só; canto superior direito reto e recuado para a esquerda
    '7': (f) => { const T = 2 * f.hh, R = 585, x0 = 25, xb = 150, D = f.larguraDiag(R - xb, TOP - T, 2 * f.hv * .96), cc = f.corte === 'todas' ? f.CH : 0;
      return {w:620, lsb:45, rsb:45, p:[[[[x0, TOP], [R, TOP], [R, TOP - T], [xb + D, 0], [xb, 0], [R - D, TOP - T], [x0 + cc, TOP - T]]]]}; },
    '8': (f) => ({w:620, lsb:45, rsb:45, p:[...f.anel(f.hv + 25, 380, 620 - f.hv - 25, TOP - f.hh, 110), ...f.anel(f.hv, f.hh, 620 - f.hv, 380, RM)]}),
    '9': (f) => ({w:620, lsb:45, rsb:45, p:f.traco([[40, f.hh], [620 - f.hv, f.hh], [620 - f.hv, TOP - f.hh], [f.hv, TOP - f.hh], [f.hv, 310], [620 - f.hv, 310]], {r:[160, RM, RM, RM]})}),
    // pontuação
    '.': (f) => ({w:2 * f.hv, lsb:50, rsb:50, p:f.quadrado(0, 0, 2 * f.hv)}),
    ',': (f) => ({w:2 * f.hv, lsb:50, rsb:50, p:[[[[0, 0], [0, 2 * f.hv], [2 * f.hv, 2 * f.hv], [2 * f.hv, 0], [f.hv * .9, -150], [-f.hv * .5, -150]]]]}),
    ':': (f) => ({w:2 * f.hv, lsb:50, rsb:50, p:[...f.quadrado(0, 0, 2 * f.hv), ...f.quadrado(0, 400, 2 * f.hv)]}),
    ';': (f) => ({w:2 * f.hv, lsb:50, rsb:50, p:[...DEF[','](f).p, ...f.quadrado(0, 400, 2 * f.hv)]}),
    '!': (f) => ({w:2 * f.hv, lsb:60, rsb:60, p:[...f.haste(f.hv, 220, TOP), ...f.quadrado(0, 0, 2 * f.hv)]}),
    '?': (f) => ({w:560, lsb:35, rsb:45, p:[...f.traco([[0, TOP - f.hh], [560 - f.hv, TOP - f.hh], [560 - f.hv, 400], [280, 400], [280, 210]], {r:[RM, 100, 0]}), ...f.quadrado(280 - f.hv, 0, 2 * f.hv)]}),
    '-': (f) => ({w:340, lsb:40, rsb:40, p:f.barra(0, 340, 330, {l:1, r:1, lado:'cima'})}),
    '+': (f) => ({w:500, lsb:40, rsb:40, p:[...f.barra(0, 500, 330), ...f.haste(250, 80, 580)]}),
    '/': (f) => ({w:420, lsb:10, rsb:10, p:f.traco([[f.hd(.5), -40], [420 - f.hd(.5), 740]], {a:'h', b:'h'})}),
    '%': (f) => ({w:780, lsb:30, rsb:30, p:[...f.anel(f.hv * .75, 430, 270, TOP - f.hh * .75, 70, .75), ...f.anel(780 - 270, f.hh * .75, 780 - f.hv * .75, 270, 70, .75), ...f.traco([[780 - 230, TOP], [230, 0]], {a:'h', b:'h', pen:.8})]}),
    '(': (f) => ({w:260, lsb:50, rsb:20, p:f.traco([[260, 760], [f.hv, 760], [f.hv, -60], [260, -60]], {r:150})}),
    ')': (f) => ({w:260, lsb:20, rsb:50, p:f.traco([[0, 760], [260 - f.hv, 760], [260 - f.hv, -60], [0, -60]], {r:150})}),
    '"': (f) => ({w:330, lsb:50, rsb:50, p:[...f.haste(f.hv, 470, TOP), ...f.haste(330 - f.hv, 470, TOP)]}),
    "'": (f) => ({w:2 * f.hv, lsb:50, rsb:50, p:f.haste(f.hv, 470, TOP)}),
    ' ': () => ({w:230, lsb:0, rsb:0, p:[]})
  };
  // acentos (por cima da maiúscula) e cedilha
  // minúsculas: altura de x 540, ascendente 740, descendente -200; mesmos traços e cantos, raios menores
  const XH = 540, ASC = 740, DSC = -200, ro = 150, MEIO = 270;
  Object.assign(DEF, {
    'a': (f) => { const w = 580; return {w, lsb:45, rsb:70, p:[...f.traco([[60, XH - f.hh], [w - f.hv, XH - f.hh], [w - f.hv, 0]], {r:[ro]}), ...f.traco([[w - f.hv, MEIO], [f.hv, MEIO], [f.hv, f.hh], [w - f.hv, f.hh]], {r:[100, 100]})]}; },
    'b': (f) => { const w = 600; return {w, lsb:70, rsb:45, p:[...f.haste(f.hv, 0, ASC), ...f.anel(f.hv, f.hh, w - f.hv, XH - f.hh, ro)]}; },
    'c': (f) => { const w = 560; return {w, lsb:45, rsb:30, p:f.traco([[w, XH - f.hh], [f.hv, XH - f.hh], [f.hv, f.hh], [w, f.hh]], {r:ro})}; },
    'd': (f) => { const w = 600; return {w, lsb:45, rsb:70, p:[...f.haste(w - f.hv, 0, ASC), ...f.anel(f.hv, f.hh, w - f.hv, XH - f.hh, ro)]}; },
    'e': (f) => { const w = 590; return {w, lsb:45, rsb:35, p:f.traco([[f.hv, MEIO], [w - f.hv, MEIO], [w - f.hv, XH - f.hh], [f.hv, XH - f.hh], [f.hv, f.hh], [w, f.hh]], {r:[0, ro, ro, ro]})}; },
    'f': (f) => { const A = f.hv + 40; return {w:390, lsb:25, rsb:10, p:[...f.traco([[A, 0], [A, ASC - f.hh], [390, ASC - f.hh]], {r:[130]}), ...f.barra(0, 340, XH - f.hh)]}; },
    'g': (f) => { const w = 600; return {w, lsb:45, rsb:70, p:[...f.anel(f.hv, f.hh, w - f.hv, XH - f.hh, ro), ...f.traco([[w - f.hv, XH], [w - f.hv, DSC + f.hh], [60, DSC + f.hh]], {r:[ro]})]}; },
    'h': (f) => { const w = 590; return {w, lsb:70, rsb:70, p:[...f.haste(f.hv, 0, ASC), ...f.traco([[f.hv, XH - f.hh], [w - f.hv, XH - f.hh], [w - f.hv, 0]], {r:[ro]})]}; },
    'i': (f) => ({w:2 * f.hv, lsb:70, rsb:70, p:[...f.haste(f.hv, 0, XH), ...f.quadrado(0, XH + 75, 2 * f.hv)]}),
    'ı': (f) => ({w:2 * f.hv, lsb:70, rsb:70, p:f.haste(f.hv, 0, XH)}),
    'j': (f) => { const w = 320; return {w, lsb:10, rsb:70, p:[...f.traco([[w - f.hv, XH], [w - f.hv, DSC + f.hh], [0, DSC + f.hh]], {r:[ro]}), ...f.quadrado(w - 2 * f.hv, XH + 75, 2 * f.hv)]}; },
    'k': (f) => { const w = 570; return {w, lsb:70, rsb:10, p:[...f.haste(f.hv, 0, ASC), ...f.traco([[f.hv, 200], [w - f.hd(1.15), XH]], {b:'h'}), ...f.traco([[250, 330], [w - f.hd(.7), 0]], {b:'h'})]}; },
    'l': (f) => ({w:2 * f.hv, lsb:70, rsb:70, p:f.haste(f.hv, 0, ASC)}),
    'm': (f) => { const w = 880; return {w, lsb:70, rsb:70, p:[...f.haste(f.hv, 0, XH), ...f.traco([[f.hv, XH - f.hh], [w - f.hv, XH - f.hh], [w - f.hv, 0]], {r:[ro]}), ...f.haste(w / 2, 0, XH - f.hh)]}; },
    'n': (f) => { const w = 590; return {w, lsb:70, rsb:70, p:[...f.haste(f.hv, 0, XH), ...f.traco([[f.hv, XH - f.hh], [w - f.hv, XH - f.hh], [w - f.hv, 0]], {r:[ro]})]}; },
    'o': (f) => ({w:610, lsb:45, rsb:45, p:f.anel(f.hv, f.hh, 610 - f.hv, XH - f.hh, ro)}),
    'p': (f) => { const w = 600; return {w, lsb:70, rsb:45, p:[...f.haste(f.hv, DSC, XH), ...f.anel(f.hv, f.hh, w - f.hv, XH - f.hh, ro)]}; },
    'q': (f) => { const w = 600; return {w, lsb:45, rsb:70, p:[...f.haste(w - f.hv, DSC, XH), ...f.anel(f.hv, f.hh, w - f.hv, XH - f.hh, ro)]}; },
    'r': (f) => ({w:400, lsb:70, rsb:15, p:[...f.haste(f.hv, 0, XH), ...f.traco([[f.hv, XH - f.hh], [400, XH - f.hh]])]}),
    's': (f) => { const w = 560; return {w, lsb:35, rsb:35, p:f.traco([[w, XH - f.hh], [f.hv, XH - f.hh], [f.hv, MEIO], [w - f.hv, MEIO], [w - f.hv, f.hh], [0, f.hh]], {r:95})}; },
    't': (f) => { const w = 420, A = f.hv + 40; return {w, lsb:25, rsb:20, p:[...f.traco([[A, ASC - 60], [A, f.hh], [w, f.hh]], {r:[ro]}), ...f.barra(0, w - 40, XH - f.hh)]}; },
    'u': (f) => { const w = 590; return {w, lsb:70, rsb:70, p:[...f.traco([[f.hv, XH], [f.hv, f.hh], [w - f.hv, f.hh]], {r:[ro]}), ...f.haste(w - f.hv, 0, XH)]}; },
    'v': (f) => { const w = 580, c = w / 2, h = f.hd(.42); return {w, lsb:10, rsb:10, p:[...f.traco([[h, XH], [c, 0]], {a:'h', b:'h'}), ...f.traco([[w - h, XH], [c, 0]], {a:'h', b:'h'})]}; },
    'w': (f) => { const w = 860, h = f.hd(.35), xs = [h, 215, 430, 645, w - h], p = [];
      for (let i = 0; i < 4; i++) p.push(...f.traco([[xs[i], i % 2 ? 0 : XH], [xs[i + 1], i % 2 ? XH : 0]], {a:'h', b:'h'})); return {w, lsb:10, rsb:10, p}; },
    'x': (f) => { const w = 570, h = f.hd(.85); return {w, lsb:10, rsb:10, p:[...f.traco([[h, XH], [w - h, 0]], {a:'h', b:'h'}), ...f.traco([[w - h, XH], [h, 0]], {a:'h', b:'h'})]}; },
    'y': (f) => { const w = 580, c = w / 2, h = f.hd(.42), xr = w - h, xf = xr + (c - xr) * (XH - DSC) / XH;
      return {w, lsb:10, rsb:10, p:[...f.traco([[h, XH], [c, 0]], {a:'h', b:'h'}), ...f.traco([[xr, XH], [xf, DSC]], {a:'h', b:'h'})]}; },
    'z': (f) => ({w:540, lsb:35, rsb:35, p:f.zeta(0, 540, XH)})
  });
  // acentos: mais em pé e estreitos, centrados no ápice do A / na haste do I; dy desce o acento nas minúsculas
  const ACENTO = {
    agudo: (f, x, dy) => f.traco([[x - 38, 790 + dy], [x + 38, 935 + dy]], {a:'h', b:'h', pen:.85}),
    grave: (f, x, dy) => f.traco([[x + 38, 790 + dy], [x - 38, 935 + dy]], {a:'h', b:'h', pen:.85}),
    circ: (f, x, dy) => { const a = 115 * Math.max(1, f.hv / 60.5) ** 1.3; return f.traco([[x - a, 790 + dy], [x, 925 + dy], [x + a, 790 + dy]], {r:0, a:'h', b:'h', pen:.8}); },
    til: (f, x, dy) => f.traco([[x - 175, 795 + dy], [x - 65, 920 + dy], [x + 65, 805 + dy], [x + 175, 930 + dy]], {r:0, a:'h', b:'h', pen:.72}),
    ced: (f, x) => f.traco([[x, 10], [x, -130], [x - 150, -130]], {r:50, pen:.8})
  };
  const COMP = {'Á':['A', 'agudo'], 'À':['A', 'grave'], 'Â':['A', 'circ'], 'Ã':['A', 'til'], 'É':['E', 'agudo'], 'Ê':['E', 'circ'], 'Í':['I', 'agudo'], 'Ó':['O', 'agudo'], 'Ô':['O', 'circ'], 'Õ':['O', 'til'], 'Ú':['U', 'agudo'], 'Ç':['C', 'ced'],
    'á':['a', 'agudo'], 'à':['a', 'grave'], 'â':['a', 'circ'], 'ã':['a', 'til'], 'é':['e', 'agudo'], 'ê':['e', 'circ'], 'í':['ı', 'agudo'], 'ó':['o', 'agudo'], 'ô':['o', 'circ'], 'õ':['o', 'til'], 'ú':['u', 'agudo'], 'ç':['c', 'ced']};

  // itálico: inclinação de 10° sobre a linha de base, aplicada a todos os pontos (vale para qualquer peso)
  const INCL = Math.tan(10 * Math.PI / 180);
  function inclina(g){ return Object.assign({}, g, {p:g.p.map(pt => pt.map(c => c.map(([x, y]) => [x + y * INCL, y])))}); }
  function glifo(ch, P = 1, corte = 'T', ital = false){
    const f = ferramentas(P, corte); let g = null;
    if (COMP[ch]){
      const [b, a] = COMP[ch], g0 = DEF[b](f), x = (b === 'I' || b === 'ı') ? f.hv : ((b === 'C' || b === 'c') ? g0.w * .55 : g0.w / 2), dy = b === b.toLowerCase() && b !== b.toUpperCase() || b === 'ı' ? XH - TOP : 0;
      g = Object.assign({}, g0, {p:[...g0.p, ...ACENTO[a](f, x, dy)]});
    } else if (DEF[ch]) g = DEF[ch](f);
    return g && ital ? inclina(g) : g;
  }
  // anéis (2 contornos) vazam o miolo; traços que se cruzam (6, 9) ficam cheios
  const regra = pt => pt.length > 1 ? 'evenodd' : 'nonzero';
  const d = partes =>partes.map(c => 'M' + c.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z').join('');
  // texto → lista de glifos posicionados
  function compor(texto, P = 1, corte = 'T', track = 0, ital = false){
    let x = 0; const itens = [], faltam = new Set();
    for (const ch of texto){
      const g = glifo(ch, P, corte, ital); if (!g){ faltam.add(ch); x += 230 + track; continue; }
      const ox = x + g.lsb; itens.push({ch, x:ox, g}); x = ox + g.w + g.rsb + track;
    }
    return {itens, largura:x - track, faltam:[...faltam]};
  }
  function svg(texto, o = {}){
    const {itens, largura} = compor(texto, o.P || 1, o.corte || 'T', o.track || 0, !!o.ital), cor = o.cor || 'currentColor', y0 = o.acentos ? 960 : 760, y1 = o.desce ? 250 : 60;
    return `<svg viewBox="${o.ital ? -50 : -20} ${-y0} ${largura + (o.ital ? 210 : 40)} ${y0 + y1}" role="img" aria-label="${texto.replace(/[<>&"]/g, '')}"><g transform="scale(1,-1)" fill="${cor}">${itens.map(it => it.g.p.map(pt => `<path fill-rule="${regra(pt)}"transform="translate(${it.x.toFixed(1)},0)" d="${d(pt)}"/>`).join('')).join('')}</g></svg>`;
  }
  const MAIUSCULAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÀÂÃÉÊÍÓÔÕÚÇ', MINUSCULAS = 'abcdefghijklmnopqrstuvwxyzáàâãéêíóôõúç', SINAIS = '0123456789.,:;!?-+/%()"\'';
  // família: Extra Light (traço fino), Light, Regular (= peso da logo), Medium e Bold — cada um com itálico
  const PESOS = [['Extra Light', .34], ['Light', .72], ['Regular', 1], ['Medium', 1.16], ['Bold', 1.36]];
  window.FonteTutory = {glifo, compor, svg, d, regra, CAP, PESOS, MAIUSCULAS, MINUSCULAS, SINAIS, CARACTERES:MAIUSCULAS + MINUSCULAS + SINAIS};
})();
