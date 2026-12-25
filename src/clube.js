/* ===== identidade do clube: escudos e uniformes (desenho em SVG) ===== */
let CREST_N = 0;
Object.assign(FONT_FAM, { anton: "Anton, Impact, sans-serif", college: "Graduate, Rockwell, serif", gotica: "UnifrakturCook, 'Old English Text MT', serif", militar: "'Black Ops One', Impact, sans-serif", bungee: "Bungee, 'Arial Black', sans-serif", russo: "'Russo One', 'Arial Black', sans-serif", romana: "Cinzel, Georgia, serif", veloz: "'Racing Sans One', Impact, sans-serif" });
const FONT_W = { display: .47, serif: .68, sans: .78, script: .5, anton: .47, college: .74, gotica: .52, militar: .68, bungee: .74, russo: .66, romana: .78, veloz: .54 }; // largura média de uma letra maiúscula
const FONT_IT = { veloz: 1 };
const MASC_OF = { leaorei: "leao" }; // no editor antigo "leao" era a garra
const mascKey = k => k === "leao" ? null : MASC_ART[MASC_OF[k] || k] ? MASC_OF[k] || k : null;
const contra = (f, a, b) => Math.abs(lum(a) - lum(f)) >= .28 ? a : b || (lum(f) > .5 ? "#111318" : "#ffffff"); // garante leitura do texto sobre o fundo
// texto que sempre cabe: diminui a fonte até a largura e trava o comprimento
function fitTxt(s, x, y, w, h, fnt, fill, ex) {
  s = String(s || ""); if (!s) return ""; const k = FONT_W[fnt] || .6; let fs = Math.min(h, w / (Math.max(1, s.length) * k)); const tw = Math.min(w, s.length * k * fs);
  return `<text x="${x}" y="${(y + fs * .36).toFixed(1)}" text-anchor="middle" font-family="${FONT_FAM[fnt] || FONT_FAM.display}" font-weight="${{ display: 900, sans: 900, romana: 900, gotica: 700, serif: 700, script: 700 }[fnt] || 400}" font-size="${fs.toFixed(1)}" ${s.length > 1 ? `textLength="${tw.toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : ""} fill="${fill}" ${ex || ""}>${esc(s)}</text>`;
}
// nome na vertical: poucas letras ficam em pé, uma embaixo da outra; nome comprido vira texto girado
function vertTxt(s, x, y0, y1, w, fnt, fill, modo, lim, ex) {
  const n = String(s || "").trim(), L = Array.from(n.replace(/\s/g, "")); if (!L.length) return "";
  if (modo === "deitado" || modo !== "pe" && L.length > lim) return `<g transform="translate(${x} ${(y0 + y1) / 2}) rotate(-90)">${fitTxt(n, 0, 0, y1 - y0, w * 1.18, fnt, fill, ex)}</g>`;
  const h = Math.min((y1 - y0) / L.length, w * 1.15), top = (y0 + y1) / 2 - h * L.length / 2, fs = h * 1.18, sx = Math.min(1.9, Math.max(.6, w / (fs * (FONT_W[fnt] || .6))));
  return L.map((ch, i) => `<g transform="translate(${x} ${(top + h * (i + .5)).toFixed(1)}) scale(${sx.toFixed(2)} 1)"><text y="${(fs * .355).toFixed(1)}" text-anchor="middle" font-family="${FONT_FAM[fnt] || FONT_FAM.display}" font-weight="${fnt === "display" || fnt === "sans" ? 900 : 700}" font-size="${fs.toFixed(1)}" fill="${fill}" ${ex || ""}>${esc(ch)}</text></g>`).join("");
}
function arcTxt(id, s, r, top, fnt, h, fill, span) { // texto em arco no centro (50,60)
  s = String(s || ""); if (!s) return ""; const arc = Math.PI * r * (span || (top ? 205 : 140)) / 180, k = (FONT_W[fnt] || .6) + .1, fs = Math.min(h, arc / (s.length * k)), rr = top ? r - fs * .34 : r + fs * .34;
  return `<path id="${id}" d="${top ? `M${50 - rr} 60 A${rr} ${rr} 0 0 1 ${50 + rr} 60` : `M${50 - rr} 60 A${rr} ${rr} 0 0 0 ${50 + rr} 60`}" fill="none"/><text font-family="${FONT_FAM[fnt] || FONT_FAM.display}" font-weight="${fnt === "display" || fnt === "sans" ? 900 : 700}" font-size="${fs.toFixed(1)}" letter-spacing="${(fs * .1).toFixed(2)}" fill="${fill}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${esc(s)}</textPath></text>`;
}
// desenha o símbolo (mascote novo ou ícone simples) num quadrado de lado s centrado em (x,y)
function simbSVG(c, x, y, s, bg, o) {
  o = o || {}; const k = c.icon, m = mascKey(k), col = o.col || c.ic || c.c2 || "#111";
  if (!k || k === "nenhum") return "";
  if (m) return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})">${mascArt(m, { c: col, c2: c.i2 || c.c4 || mix(col, "#ffffff", .6), eye: c.ey || (lum(col) > .75 ? "#c8102e" : "#ffd23f"), line: lum(col) < .12 ? "#000000" : mix(col, "#000000", .86), out: o.out, ow: o.ow })}</g>`;
  if (SIMB_ART[k]) { const c2 = [c.i2, c.c4, mix(col, lum(col) > .5 ? "#000000" : "#ffffff", .5)].find(x => x && longeCor(x, col) > 110) || "#8a8f9c", ey = c.ey || [lum(col) > .5 ? "#c8102e" : "#ffd23f", "#ffffff", "#111318"].find(x => longeCor(x, c2) > 140 && longeCor(x, col) > 140) || "#ffffff"; return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})">${simbArt(k, { c: col, c2, eye: ey, line: lum(col) < .12 ? "#000000" : mix(col, "#000000", .86), out: o.out, ow: o.ow })}</g>`; }
  if (k === "letra") return monoSVG(c, x, y, s * .9, bg, col);
  const ic = crestIcons(bg)[k] || ""; const z = s / 46;
  return (o.out ? `<g transform="translate(${x} ${y}) scale(${z}) translate(-50 -60)" fill="${o.out}" stroke="${o.out}" stroke-width="7" stroke-linejoin="round">${ic.replace(/ (fill|stroke|stroke-width)="[^"]*"/g, "")}</g>` : "") + `<g transform="translate(${x} ${y}) scale(${z}) translate(-50 -60)" fill="${col}" stroke="${col}">${ic}</g>`;
}
// siglas como as dos clubes de verdade
function monoSVG(c, x, y, s, bg, col) {
  const L = (c.txt || "K").split(""), f = c.fnt || "display", n = L.length, st = c.mono || "entrelacado", id = "mo" + (CREST_N++), col2 = c.i2 && Math.abs(lum(c.i2) - lum(bg)) > .25 ? c.i2 : col;
  const lt = (ch, cx, cy, h, w, cr, hw) => { const fam = `font-family="${FONT_FAM[f] || FONT_FAM.display}" font-weight="${{ display: 900, sans: 900, romana: 900 }[f] || 700}" font-size="${h}" text-anchor="middle"`; const t = `x="0" y="${(h * .355).toFixed(1)}"`, sx = Math.min(1.7, w / (h * (FONT_W[f] || .6))); return `<g transform="translate(${cx} ${cy}) scale(${sx.toFixed(3)} 1)"><text ${t} ${fam} fill="${cr}" stroke="${bg}" stroke-width="${(hw == null ? s * .1 : hw).toFixed(1)}" stroke-linejoin="round" paint-order="stroke">${esc(ch)}</text></g>`; };
  if (n === 1) return lt(L[0], x, y, s * 1.25, s * .8, col);
  if (st === "lado") { const w = s * 1.12 / n; return L.map((ch, i) => lt(ch, x + (i - (n - 1) / 2) * w * .93, y, s * 1.12, w * 1.02, i % 2 ? col2 : col, s * .05)).join(""); }
  if (st === "empilhado") { const h = s * 1.35 / n; return L.map((ch, i) => lt(ch, x, y + (i - (n - 1) / 2) * h, h * 1.28, s * .62, i % 2 ? col2 : col, s * .04)).join(""); }
  if (st === "escada") { const d = s * .34; return L.map((ch, i) => lt(ch, x + (i - (n - 1) / 2) * d, y + (i - (n - 1) / 2) * d * .8, s * .82, s * .5, i % 2 ? col2 : col)).join(""); }
  if (st === "central") { const m = n > 2 ? 1 : 0, side = L.filter((_, i) => i !== m); return side.map((ch, i) => lt(ch, x + (side.length > 1 ? (i ? 1 : -1) : 1) * s * .36, y + s * .1, s * .72, s * .42, col2)).join("") + lt(L[m], n > 2 ? x : x - s * .1, y - s * .03, s * 1.3, s * .62, col); }
  // entrelaçado: as letras se cruzam, uma passa por cima em cima e por baixo embaixo
  const P = n === 2 ? [[-.15, -.1, 1.12, .74], [.15, .1, 1.12, .74]] : [[-.27, .02, .95, .6], [0, -.06, 1.28, .56], [.27, .02, .95, .6]];
  const g = L.map((ch, i) => lt(ch, x + P[i][0] * s, y + P[i][1] * s, P[i][2] * s, P[i][3] * s, i % 2 ? col2 : col));
  return `<defs><clipPath id="${id}"><rect x="${x - s}" y="${y + s * .06}" width="${s * 2}" height="${s}"/></clipPath></defs>` + (n === 2 ? g[0] + g[1] : g[0] + g[2] + g[1]) + `<g clip-path="url(#${id})">${n === 2 ? g[0] : g[0] + g[2]}</g>`;
}
const LAUREL = (() => { let h = ""; for (let i = 0; i < 9; i++) { const a = (96 + i * 17) * Math.PI / 180, x = 50 + Math.cos(a) * 56, y = 62 + Math.sin(a) * 56, d = 96 + i * 17; h += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="2.7" transform="rotate(${d + 62} ${x.toFixed(1)} ${y.toFixed(1)})"/><ellipse cx="${(x + Math.cos(a) * -5).toFixed(1)}" cy="${(y + Math.sin(a) * -5).toFixed(1)}" rx="5.4" ry="2.2" transform="rotate(${d + 118} ${(x + Math.cos(a) * -5).toFixed(1)} ${(y + Math.sin(a) * -5).toFixed(1)})"/>`; } return h; })();
const ASA = `<path d="M-2 34 C-14 28 -26 14 -28 -4 C-22 4 -14 8 -6 10 Z"/><path d="M-2 48 C-14 46 -26 34 -31 18 C-22 26 -14 29 -5 30 Z"/><path d="M0 62 C-12 62 -23 54 -28 40 C-19 46 -12 48 -3 48 Z"/><path d="M4 76 C-7 78 -16 72 -22 61 C-13 65 -7 65 0 64 Z"/>`;
const CROWN_TOP = `<path d="M30 2 L26 -17 L38 -8 L50 -22 L62 -8 L74 -17 L70 2 Z"/><circle cx="26" cy="-18" r="2.6"/><circle cx="50" cy="-23" r="3"/><circle cx="74" cy="-18" r="2.6"/>`;
const SHAPE_LOW = { diamante: 88, triangulo: 88, seta: 88, estrela: 92, coracao: 86, gota: 98, losango: 90, hexagono: 94, angular: 96, flamula: 92, bandeira: 80, pontudo: 88 }; // até onde cabe texto embaixo
// itens que a pessoa somou ao escudo ou à camisa
function exSVG(c, L, bg, fnt, small) {
  return (L || []).filter(e => e.t !== "d" && !(small && (e.t === "t" || e.z < 26))).map(e => {
    const col = e.c || contra(bg, c.i2 || c.ic || c.c2 || c.num || "#ffffff"), out = e.o ? (lum(col) > .5 ? "#111318" : "#ffffff") : null;
    const h = e.t === "s" ? simbSVG(Object.assign({}, c, { icon: e.v, ic: col, i2: c.i2 || c.c2 }), e.x, e.y, e.z, bg, { out }) : fitTxt(e.v, e.x, e.y, 96, e.z * .7, fnt, col, out ? `stroke="${out}" stroke-width="${(1.5 + e.z * .05).toFixed(1)}" stroke-linejoin="round" paint-order="stroke"` : "");
    return e.r ? `<g transform="rotate(${e.r} ${e.x} ${e.y})">${h}</g>` : h;
  }).join("");
}
function crestSVG(c, size) {
  c = c || {}; if (c.lay == null && !c.mono) c = Object.assign({}, c, { mono: "lado" }); const id = "cr" + (CREST_N++), small = size < 34, mid = size < 64, lay = c.lay || "livre", fnt = c.fnt || "display";
  let shape = CREST_SHAPE_D[c.shape] ? c.shape : "escudo"; if (lay === "anel" && !["redondo", "selo", "octogono", "hexagono", "escudo", "quadrado"].includes(shape)) shape = "redondo";
  const sh = CREST_SHAPE_D[shape], c1 = c.c1 || "#f5c542", c2 = c.c2 || "#111318", c3 = c.c3 || c2, CH = c.__ch;
  const nome = c.nome || c.txt || "", tc = contra(c1, c.tc || c2), icc = c.ic || c2, ko = c.ko || null, bwv = { normal: 5, fina: 2.6, grossa: 9, dupla: 5, nenhuma: 0 }[c.bw] != null ? { normal: 5, fina: 2.6, grossa: 9, dupla: 5, nenhuma: 0 }[c.bw] : 5;
  const isz = CREST_ISZ_V[c.isz] || 1, grd = c.gr && c.gr !== "nenhum", low = SHAPE_LOW[shape] || 100;
  const pat = k => { const d = CREST_PAT_D[k] || ""; return d === "MOLDURA" ? `<g fill="none" stroke="currentColor" stroke-width="22">${sh}</g>` : d; };
  const desenho = `<g fill="${c2}" color="${c2}">${pat(c.pat)}</g>${c.c4 && c.pat2 && c.pat2 !== "liso" ? `<g fill="${c.c4}" color="${c.c4}">${pat(c.pat2)}</g>` : ""}`;
  const exD = (c.ex || []).filter(e => e.t === "d").map(e => { const q = e.c || c.i2 || c3; return `<g fill="${q}" color="${q}">${pat(e.v)}</g>`; }).join(""), exB = exSVG(c, (c.ex || []).filter(e => e.b), c1, fnt, small), exF = exSVG(c, (c.ex || []).filter(e => !e.b), c1, fnt, small);
  const haloBg = c.pat && c.pat !== "liso" ? c1 : null, hal = c.hn || small ? null : haloBg; // só precisa de contorno se houver desenho atrás
  const plate = (y, h, w, fill, label, col, sk) => `<g ${sk ? `transform="translate(50 ${y}) skewX(-10) translate(-50 ${-y})"` : ""}><rect x="${50 - w / 2 - 2}" y="${y - h / 2 - 2}" width="${w + 4}" height="${h + 4}" rx="2.5" fill="${lum(fill) < .5 ? "#ffffff" : "#0b0d12"}"/><rect x="${50 - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="1.5" fill="${fill}"/>${fitTxt(label, 50, y, w - 6, h * .92, fnt, col)}</g>`;
  const ribbon = (y, h, w, fill, label, col) => { const e = 9, a = 50 - w / 2, b = 50 + w / 2, dk = mix(fill, "#000000", .4); return `<g stroke="${mix(fill, "#000000", .72)}" stroke-width="1" stroke-linejoin="round"><polygon points="${a - e},${y - h / 2 + 4} ${a + 6},${y - h / 2 + 4} ${a + 6},${y + h / 2 + 4} ${a - e},${y + h / 2 + 4} ${a - e + 5},${y + 4}" fill="${dk}"/><polygon points="${b + e},${y - h / 2 + 4} ${b - 6},${y - h / 2 + 4} ${b - 6},${y + h / 2 + 4} ${b + e},${y + h / 2 + 4} ${b + e - 5},${y + 4}" fill="${dk}"/><path d="M${a} ${y - h / 2} Q50 ${y - h / 2 + 3} ${b} ${y - h / 2} V${y + h / 2} Q50 ${y + h / 2 + 3} ${a} ${y + h / 2} Z" fill="${fill}"/></g>${fitTxt(label, 50, y + 1.6, w - 7, h * .9, fnt, col)}`; };
  let inn = "", over = "", bare = false; // inn: dentro do recorte · over: por cima da borda
  const S0 = (lay === "livre" || lay === "topo" || lay === "faixa" || lay === "diag" ? desenho : c.pat && c.pat !== "liso" ? `<g opacity="${lay !== "mono" ? .55 : ["metade", "quartos", "metadeh", "terco", "canto", "bicolor", "moldura", "aro"].includes(c.pat) ? 1 : .22}">${desenho}</g>` : "") + exD + exB;
  if (lay === "anel") {
    const R = shape === "redondo" ? 46 : shape === "selo" ? 43 : shape === "escudo" ? 38 : 41, cy = shape === "escudo" ? 0 : 0, ri = small ? R - 9 : R - 15, rt = (R + ri) / 2 - .4, bandC = c2, tCol = contra(bandC, c.tc && c.tc !== c2 ? c.tc : c1), h = R - ri - 3.5;
    inn = `<rect width="100" height="120" fill="${shape === "redondo" ? bandC : c1}"/><circle cx="50" cy="60" r="${R}" fill="${bandC}"/><clipPath id="${id}i"><circle cx="50" cy="60" r="${ri}"/></clipPath><g clip-path="url(#${id}i)"><rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${S0}</g><circle cx="50" cy="60" r="${ri}" fill="none" stroke="${tCol}" stroke-width="${small ? 2 : 1.6}"/>`;
    const temS = c.icon && c.icon !== "nenhum", s = ri * 2 * .74 * isz;
    inn += temS ? simbSVG(c, 50, 60, mascKey(c.icon) ? s * 1.08 : s * .92, c1, { col: contra(c1, icc), out: hal }) : monoSVG(c, 50, 60, ri * 1.25 * isz, c1, contra(c1, icc));
    if (!small) { inn += arcTxt(id + "t", nome, rt, true, fnt, h, tCol, c.sub || c.ano ? 200 : 250) + arcTxt(id + "b", c.sub || (c.ano ? "DESDE " + c.ano : ""), rt, false, fnt, h * .82, tCol, 112);
      if (c.sub || c.ano) inn += [-1, 1].map(q => `<polygon transform="translate(${50 + q * rt * Math.cos(.36)} ${60 + rt * Math.sin(.36)}) scale(.13)" points="0,-20 6,-6 21,-6 9,3 13,18 0,9 -13,18 -9,3 -21,-6 -6,-6" fill="${tCol}"/>`).join(""); }
    if (c.icon === "nenhum" && c.txt && small) inn += "";
  } else if (lay === "topo") {
    const hh = 27, bc = c2, t = contra(bc, c.tc && c.tc !== c2 ? c.tc : c1), top = shape === "coroado" || shape === "diamante" || shape === "triangulo" ? 24 : 8;
    inn = `<rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${S0}<rect y="0" width="100" height="${top + hh}" fill="${bc}"/><rect y="${top + hh}" width="100" height="2.4" fill="${t}"/>` + (small ? "" : fitTxt(nome, 50, top + hh / 2 + 2, 74, 19, fnt, t));
    const y0 = top + hh + 3, y1 = low - (c.ano && !mid ? 9 : 0), cy = (y0 + y1) / 2 + 1, s = Math.min(y1 - y0 + 8, Math.min(62, y1 - y0 + 6) * isz * .95);
    inn += c.icon && c.icon !== "nenhum" ? simbSVG(c, 50, cy, s, c1, { col: contra(c1, icc), out: hal }) : monoSVG(c, 50, cy, s * .8, c1, contra(c1, icc));
    if (c.ano && !mid) inn += fitTxt(c.ano, 50, low - 1, 26, 8.5, fnt, tc, hal ? `stroke="${c1}" stroke-width="2.4" paint-order="stroke"` : "");
  } else if (lay === "vertical") {
    const w = 34, y0 = 13, y1 = low - 1, t = contra(c1, c.tc || c2);
    inn = `<rect width="100" height="120" fill="${c2}"/>${S0}<rect x="${50 - w / 2 - 5}" width="${w + 10}" height="120" fill="${t}"/><rect x="${50 - w / 2 - 3}" width="${w + 6}" height="120" fill="${c1}"/>` + vertTxt(small ? c.txt || nome.slice(0, 3) : nome, 50, y0, y1, w - 5, fnt, t, c.vt, 6);
    if (c.icon && c.icon !== "nenhum" && !small) inn += [18, 82].map(x => simbSVG(c, x, 34, 17, c2, { col: contra(c2, c1) })).join("");
  } else if (lay === "combo") {
    const y0 = 11, y1 = c.cn && !small ? 69 : low - 7, H = y1 - y0, cy = (y0 + y1) / 2, K = contra(c1, icc), K2 = contra(c2, c1), cb = c.cb || "frente", temS = c.icon && c.icon !== "nenhum" && c.icon !== "letra", cs = temS ? c : Object.assign({}, c, { icon: "estrela" }), T = c.txt || "FC";
    const sy = (x, y, s, o, q) => simbSVG(q || cs, x, y, s * Math.min(1.25, isz), c1, Object.assign({ col: K, out: hal }, o)), mo = (x, y, s, st, bg, col) => monoSVG(Object.assign({}, c, { txt: T, mono: st || c.mono }), x, y, s, bg || c1, col || K), c22 = Object.assign({}, c, { icon: c.icon2 });
    const qy = c.cn && !small ? 41 : 56, q1 = qy === 41 ? 25 : 33, q2 = qy === 41 ? 56 : 73, qz = qy === 41 ? .84 : 1, dois = c.icon2 && c.icon2 !== "nenhum";
    inn = `<rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${cb === "partido" ? `<rect x="50" width="50" height="120" fill="${c2}"/>` : cb === "quartos" ? `<path d="M50 0H100V${qy}H50ZM0 ${qy}H50V120H0Z" fill="${c2}"/>` : ""}${S0}`;
    if (cb === "frente") inn += sy(50, cy - H * .08, H * .86) + mo(50, cy + H * .32, H * .44, "lado", c1, contra(c1, c.i2 && longeCor(c.i2, K) > 110 ? c.i2 : K));
    if (cb === "atras") inn += mo(50, cy, H * .84, null, c1, mix(c1, K, .5)) + sy(50, cy + 2, H * .6, { out: c1 });
    if (cb === "cima") inn += sy(50, y0 + H * .31, H * .6) + mo(50, y1 - H * .16, H * .32, "lado");
    if (cb === "baixo") inn += mo(50, y0 + H * .2, H * .32, "lado") + sy(50, y1 - H * .31, H * .56);
    if (cb === "lado") inn += sy(30, cy, 36) + `<rect x="49.2" y="${cy - 21}" width="1.8" height="42" fill="${K}"/>` + mo(69, cy, 31, T.length > 2 ? "empilhado" : null);
    if (cb === "entre") { const L = Array.from(T), a = L[0], b = L[L.length - 1]; inn += monoSVG(Object.assign({}, c, { txt: a }), 21, cy, 26, c1, K) + monoSVG(Object.assign({}, c, { txt: b }), 79, cy, 26, c1, K) + sy(50, cy, 33); }
    if (cb === "quartos") inn += `<path d="M50 0V120M0 ${qy}H100" stroke="${c3}" stroke-width="2.4"/>` + sy(30, q1, 32 * qz) + mo(70, q1, 27 * qz, "lado", c2, K2) + mo(qy === 41 ? 30 : 34, q2, 25 * qz, "lado", c2, K2) + sy(qy === 41 ? 70 : 66, q2, 29 * qz, null, dois ? c22 : cs);
    if (cb === "partido") inn += `<path d="M50 0V120" stroke="${c3}" stroke-width="2.4"/>` + sy(28.5, cy, 36) + (dois ? simbSVG(c22, 71.5, cy, 36, c2, { col: K2 }) : mo(71, cy, 30, T.length > 2 ? "empilhado" : null, c2, K2));
    if (c.cn && !small) over = ribbon(80, 16, 84, cb === "partido" || cb === "quartos" ? c3 : c2, nome, contra(cb === "partido" || cb === "quartos" ? c3 : c2, c1));
  } else if (lay === "mono") {
    inn = `<rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${S0}` + monoSVG(c, 50, (c.sub || c.ano) && !mid ? 53 : 58, (c.txt || "").length > 2 ? 52 * isz : 56 * isz, c1, contra(c1, icc));
    if ((c.sub || c.ano) && !mid) inn += fitTxt(c.sub || c.ano, 50, low - 8, 40, 8, fnt, tc, hal ? `stroke="${c1}" stroke-width="2.4" paint-order="stroke"` : "");
  } else if (lay === "mascote") {
    inn = `<rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${S0}<g opacity=".22" fill="${c2}">${CREST_PAT_D.raios}</g>`;
    const out = ko || "#ffffff";
    over = (c.icon && c.icon !== "nenhum" ? simbSVG(c, 50, small ? 58 : 48, (small ? 86 : 76) * Math.min(1.15, isz), c1, { out }) : monoSVG(c, 50, 48, 56, c1, contra(c1, icc))) + (small ? "" : plate(c.sub && !mid ? 92 : 95, 18, 88, c2, nome, contra(c2, c.tc && c.tc !== c2 ? c.tc : c1), true) + (c.sub && !mid ? plate(108, 8.5, 46, c1, c.sub, contra(c1, c2), true) : ""));
  } else if (lay === "faixa") {
    inn = `<rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${S0}`;
    inn += simbSVG(c, 50, small ? 58 : 42, (small ? 66 : 54) * isz, c1, { col: contra(c1, icc), out: hal }) || monoSVG(c, 50, 42, 40 * isz, c1, contra(c1, icc));
    if (!small) { over = ribbon(79, 17, 84, c2 === c1 ? c3 : c2, nome, contra(c2, c.tc && c.tc !== c2 ? c.tc : c1)); if ((c.sub || c.ano) && !mid) inn += fitTxt(c.sub || c.ano, 50, Math.min(101, low + 2), 32, 8, fnt, tc); }
  } else if (lay === "diag") {
    const t = contra(c2, c.tc && c.tc !== c2 ? c.tc : c1);
    inn = `<rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${S0}<g transform="rotate(-38 50 58)"><rect x="-30" y="44" width="160" height="28" fill="${t}"/><rect x="-30" y="46" width="160" height="24" fill="${c2}"/>${small ? "" : fitTxt(nome, 50, 58, 88, 18, fnt, t)}</g>`;
    if (c.icon && c.icon !== "nenhum") inn += simbSVG(c, 30, 30, 32 * Math.min(1.2, isz), c1, { col: contra(c1, icc) });
    if (c.txt) inn += fitTxt(c.txt, 66, 87, 27, 17, fnt, tc);
  } else if (lay === "letreiro") {
    bare = true; const out = ko || "#ffffff", t = contra("#0b0d12", c1), hs = c.icon && c.icon !== "nenhum";
    const wm = (s, y, h, w, f) => `<g transform="translate(50 ${y}) skewX(-8) rotate(-3) translate(-50 ${-y})">` + [[out, 9], ["#0b0d12", 5]].map(([k, q]) => fitTxt(s, 50, y, w, h, fnt, k, `stroke="${k}" stroke-width="${q}" stroke-linejoin="round"`)).join("") + fitTxt(s, 50, y, w, h, fnt, f) + `</g>`;
    over = small ? (hs ? simbSVG(c, 50, 58, 92, c1, { out, col: c1 }) : wm(c.txt || nome.slice(0, 3), 60, 60, 80, t)) : (hs ? simbSVG(c, 50, 40, 70 * Math.min(1.12, isz), "#0b0d12", { out, col: c1 }) : "") + wm(nome, hs ? 86 : 60, hs ? 30 : 42, 86, t) + (c.sub && !mid ? plate(109, 9, 48, c2, c.sub, contra(c2, c1), true) : "");
  } else { // livre: o editor detalhado de antes, com acabamento novo
    const tp = c.tpos || "baixo", ly = Math.min(101, low + 1), has = c.txt && c.icon !== "letra";
    inn = `<rect width="100" height="120" fill="${grd ? `url(#${id}g)` : c1}"/>${S0}`;
    const R = 22 * isz, mf = c.mf || c1, M = { circulo: `<circle cx="50" cy="58" r="${R}" fill="${mf}" stroke="${c3}" stroke-width="2.6"/>`, anel: `<circle cx="50" cy="58" r="${R}" fill="none" stroke="${c3}" stroke-width="2.6"/>`, losango: `<polygon points="50,${58 - R * 1.2} ${50 + R * 1.2},58 50,${58 + R * 1.2} ${50 - R * 1.2},58" fill="${mf}" stroke="${c3}" stroke-width="2.6"/>`, escudo: `<g transform="translate(${50 - R} ${58 - R * 1.15}) scale(${R / 50})" fill="${mf}" stroke="${c3}" stroke-width="${2.6 * 50 / R}">${CREST_SHAPE_D.escudo}</g>`, hexagono: `<g transform="translate(${50 - R} ${58 - R * 1.2}) scale(${R / 50})" fill="${mf}" stroke="${c3}" stroke-width="${2.6 * 50 / R}">${CREST_SHAPE_D.hexagono}</g>` }[c.med] || "";
    inn += M + simbSVG(c, 50, M ? 58 : tp === "cima" && has ? 69 : has ? (low < 93 ? 45 : 47) : 60, M ? 32 * isz : has && !small ? Math.min(low < 93 ? 46 : 52, 46 * isz) : (c.icon === "letra" ? 48 : 58) * isz, M && c.med !== "anel" ? mf : c1, { out: M ? null : hal });
    if (has && !small) { if (tp === "faixa") over += ribbon(ly - 9, 15, c.txt.length > 2 ? 62 : 52, c.c4 || c3, c.txt, contra(c.c4 || c3, c.tc || c1)); else inn += fitTxt(c.txt, 50, tp === "cima" ? 27 : ly - 5, 40, 18, fnt, tc, `stroke="${c1}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"`); }
    if (c.ano && !mid) inn += fitTxt(c.ano, 50, tp === "baixo" ? 16 : ly + 4, 24, 7.5, fnt, tc, `stroke="${c1}" stroke-width="2" paint-order="stroke"`);
  }
  if (bare || lay === "mascote") over += exF; else inn += exF;
  if (bare) over = exB + over;
  // borda com contorno externo, linha interna e acabamento
  const sc = k => `transform="translate(50 60) scale(${k}) translate(-50 -60)"`;
  const line = (w, col, k) => `<g fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" ${k ? sc(k) : ""}>${sh}</g>`;
  const ac = small ? "liso" : c.ac || "liso";
  const fin = { liso: "", brilho: `<path d="M-5 -5 H105 V38 C70 62 30 34 -5 66 Z" fill="#fff" opacity=".16"/>`, relevo: `<rect width="100" height="120" fill="url(#${id}r)"/>`, metal: `<rect width="100" height="120" fill="url(#${id}m)"/>` }[ac] || "";
  const bcol = CH ? `url(#${id}gold)` : ac === "metal" ? `url(#${id}b)` : c3, bw = CH ? Math.max(bwv, 6) : bwv;
  const body = bare ? "" : (bw ? (small ? "" : line(bw * 2 + 3, ko && lay !== "mascote" ? ko : mix(c3, "#000000", .75))) + line(bw * 2, bcol) : "") + `<g clip-path="url(#${id})">${inn}${fin}</g>` + (bw && !small ? line(1.1, mix(c1, "#000000", .55)) : "") + (c.bw === "dupla" ? line(1.8, c3, .9) : "");
  let ribs = ""; if (CH) ribs = ribbonSVG((SHAPE_LOW[shape] || 101) - 9, 34, `url(#${id}gold)`, "CAMPEÃO", "#2b1d00", "Arial Black, Arial, sans-serif", 8.5) + (small ? "" : `<text x="50" y="117" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="6.5" letter-spacing=".5" fill="#f5c542" stroke="#2b1d00" stroke-width="1.6" paint-order="stroke">${CH.comp === "Split" ? "SPLIT" : "KINGS CUP"}${CH.n > 1 ? " · " + CH.n + "x" : ""}</text>`);
  const ns = Math.max(0, Math.min(7, c.stars | 0)), out = ns && c.spos !== "dentro", stc = c.sc || "#f5c542", orn = small ? "nenhum" : c.orn || "nenhum", cor = orn === "coroa";
  const stars = ns ? Array.from({ length: ns }, (_, k) => { const q = k - (ns - 1) / 2, cx = 50 + q * (out ? 13 : 10), cy = out ? (cor ? -36 : -13) + Math.abs(q) * 1.1 : lay === "topo" ? 41 : 17, silver = c.sa === "auto" && k >= ns - (c.scup | 0); return `<polygon transform="translate(${cx} ${cy}) scale(${out ? .28 : .2})" points="0,-20 6,-6 21,-6 9,3 13,18 0,9 -13,18 -9,3 -21,-6 -6,-6" fill="${silver ? "#d9dde3" : stc}" stroke="${out ? "rgba(0,0,0,.55)" : c1}" stroke-width="4" stroke-linejoin="round"/>`; }).join("") : "";
  const oc = `fill="${stc}" stroke="rgba(0,0,0,.45)" stroke-width="1"`, ornG = orn === "louros" ? `<g ${oc}>${LAUREL}<g transform="translate(100 0) scale(-1 1)">${LAUREL}</g></g>` : orn === "asas" ? `<g fill="${c2 === "#111318" ? stc : c2}" stroke="${ko || "#ffffff"}" stroke-width="1.6" stroke-linejoin="round"><g transform="translate(6 18)">${ASA}</g><g transform="translate(94 18) scale(-1 1)">${ASA}</g></g>` : cor ? `<g ${oc} transform="translate(0 4)">${CROWN_TOP}</g>` : "";
  const px = orn === "louros" ? 15 : orn === "asas" ? 26 : small ? 4 : 7, py = small ? 4 : 7, pt = (out ? 21 : 0) + (cor ? 24 : 0) + py, vw = 100 + px * 2, vh = 120 + pt + py + (orn === "louros" ? 3 : 0), hgt = size * 1.2 * (1 + (out ? .17 : 0) + (cor ? .19 : 0));
  return `<svg class="crest" viewBox="${-px} ${-pt} ${vw} ${vh}" width="${size}" height="${hgt.toFixed(1)}" aria-hidden="true"><defs><clipPath id="${id}">${sh}</clipPath>${gradDef(id + "g", c.gr, c1, c.g2 || c2)}${ac === "relevo" ? `<linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>` : ""}${ac === "metal" ? `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".3" stop-color="#000" stop-opacity=".12"/><stop offset=".5" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(c3, "#ffffff", .7)}"/><stop offset=".35" stop-color="${c3}"/><stop offset=".55" stop-color="${mix(c3, "#ffffff", .5)}"/><stop offset="1" stop-color="${mix(c3, "#000000", .4)}"/></linearGradient>` : ""}${CH ? `<linearGradient id="${id}gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f5c542"/><stop offset="1" stop-color="#a8720c"/></linearGradient>` : ""}</defs>${ornG}${body}${over}${stars}${ribs}</svg>`;
}

/* ---------- uniformes ---------- */
const SEED = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
Object.assign(KIT_PAT_D, {
  garras: [[14, 0], [27, 4], [40, 0], [53, 5]].map(([x, d]) => `<path d="M${x + 24} ${2 + d} C${x + 20} 30 ${x + 12} 60 ${x - 6} ${96 - d} C${x + 6} 64 ${x + 13} 32 ${x + 17} ${8 + d} Z"/>`).join(""),
  estilhaco: Array.from({ length: 34 }, () => { const x = SEED() * 100, y = SEED() * 100, a = 6 + SEED() * 14; return `<polygon opacity="${(.35 + SEED() * .65).toFixed(2)}" points="${x.toFixed(0)},${y.toFixed(0)} ${(x + a).toFixed(0)},${(y - a * SEED()).toFixed(0)} ${(x + a * SEED()).toFixed(0)},${(y + a).toFixed(0)}"/>`; }).join(""),
  topografico: `<g fill="none" stroke="currentColor" stroke-width="1.1">${[[34, 30], [68, 72]].map(([x, y], j) => [6, 11, 17, 24, 32, 41, 51].map((r, i) => `<path d="M${x - r} ${y} C${x - r * 1.1} ${y - r * .9} ${x - r * .2} ${y - r * 1.2} ${x + r * .5} ${y - r * .8} S${x + r * 1.2} ${y + r * .5} ${x + r * .4} ${y + r * .8} S${x - r * .9} ${y + r * .9} ${x - r} ${y} Z"/>`).join("")).join("")}</g>`,
  escamas: `<g fill="none" stroke="currentColor" stroke-width="1.3">${Array.from({ length: 120 }, (_, q) => { const r = Math.floor(q / 10), x = q % 10 * 11 + (r % 2 ? 5.5 : 0) - 3, y = r * 8.4; return `<path d="M${x - 5.5} ${y} A5.5 5.8 0 0 0 ${x + 5.5} ${y}"/>`; }).join("")}</g>`,
  pinceladas: [[8, 26, 9], [2, 44, 6], [14, 58, 10], [0, 76, 7]].map(([x, y, h]) => `<path d="M${x} ${y + 8} L${x + 12} ${y + 2} L${x + 40} ${y - 3} L${x + 74} ${y - 10} L${x + 92} ${y - 11} L${x + 84} ${y - 7} L${x + 96} ${y - 5} L${x + 78} ${y - 2 + h * .3} L${x + 88} ${y + h * .4} L${x + 44} ${y + h} L${x + 18} ${y + h + 5} L${x + 24} ${y + h + 1} L${x + 4} ${y + h + 6} Z"/>`).join(""),
  ondasjp: `<g fill="none" stroke="currentColor" stroke-width="1">${Array.from({ length: 63 }, (_, q) => { const r = Math.floor(q / 7), x = q % 7 * 17 + (r % 2 ? 8.5 : 0), y = r * 12 + 8; return [8.5, 5.8, 3].map(a => `<path d="M${x - a} ${y} A${a} ${a} 0 0 1 ${x + a} ${y}"/>`).join(""); }).join("")}</g>`,
  triangulos: Array.from({ length: 80 }, (_, q) => { const r = Math.floor(q / 10), x = q % 10 * 11, y = r * 12, o = [1, .55, .25, .8, .4][(q * 7 + r * 3) % 5]; return `<polygon opacity="${o}" points="${r % 2 ? `${x},${y} ${x + 11},${y} ${x + 5.5},${y + 12}` : `${x},${y + 12} ${x + 11},${y + 12} ${x + 5.5},${y}`}"/>`; }).join(""),
  meiotom: Array.from({ length: 180 }, (_, q) => { const r = Math.floor(q / 15), x = q % 15 * 7 + (r % 2 ? 3.5 : 0), y = 14 + r * 7.2; return `<circle cx="${x}" cy="${y.toFixed(1)}" r="${(.3 + r * .32).toFixed(2)}"/>`; }).join(""),
  chamas: `<path d="M0 100 V66 C6 74 10 68 9 56 C18 64 18 76 24 72 C32 66 24 52 32 40 C36 54 44 60 42 70 C50 66 48 54 54 46 C58 58 64 62 62 72 C70 68 66 56 74 44 C76 58 84 64 82 72 C90 70 90 62 92 56 C94 64 98 66 100 64 V100 Z"/>`,
  raio: `<polygon points="64,2 28,54 48,54 34,98 76,42 54,42 72,2"/>`,
  losangos: Array.from({ length: 54 }, (_, q) => { const r = Math.floor(q / 6), x = q % 6 * 18 + (r % 2 ? 9 : 0) + 3, y = r * 12; return `<polygon points="${x},${y - 10} ${x + 7},${y} ${x},${y + 10} ${x - 7},${y}"/>`; }).join(""),
  circulos: `<g fill="none" stroke="currentColor" stroke-width="2.2">${[8, 17, 26, 35, 44, 53, 62].map(r => `<circle cx="50" cy="52" r="${r}"/>`).join("")}</g>`,
  pixel: Array.from({ length: 120 }, (_, q) => { const x = q % 12 * 8.6, y = Math.floor(q / 12) * 9; return SEED() < .22 + y / 170 ? `<rect x="${x.toFixed(1)}" y="${y}" width="8.8" height="9.2" opacity="${(.4 + SEED() * .6).toFixed(2)}"/>` : ""; }).join(""),
  teia: `<g fill="none" stroke="currentColor" stroke-width="1.1">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M50 40 L${(50 + Math.cos(a) * 90).toFixed(0)} ${(40 + Math.sin(a) * 90).toFixed(0)}"/>`; }).join("")}${[10, 21, 33, 46, 60].map(r => `<polygon points="${Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, q = i % 2 ? r * .86 : r; return (50 + Math.cos(a) * q).toFixed(1) + "," + (40 + Math.sin(a) * q).toFixed(1); }).join(" ")}"/>`).join("")}</g>`
});
const KBODY = "M36 6 L25 10 C18 12.5 14.5 16 12.5 22 L3 41 L16.5 48 L23.5 36.5 C24.5 54 24 76 22 95 C40 98.5 60 98.5 78 95 C76 76 75.5 54 76.5 36.5 L83.5 48 L97 41 L87.5 22 C85.5 16 82 12.5 75 10 L64 6 C60 12.5 40 12.5 36 6 Z";
const KSLV = ["M25 10 C18 12.5 14.5 16 12.5 22 L3 41 L16.5 48 L23.5 36.5 C23.3 27 24 17 27.5 9 Z", "M75 10 C82 12.5 85.5 16 87.5 22 L97 41 L83.5 48 L76.5 36.5 C76.7 27 76 17 72.5 9 Z"];
const FORN = { seta: `<path d="M0 0 L6 3.4 L12 0 V2.6 L6 6 L0 2.6 Z"/>`, onda: `<path d="M0 3.4 C3 -1 6 -1 12 1 C8 1 6 6.4 0 3.4 Z"/>`, orbe: `<circle cx="6" cy="3" r="3"/><path d="M0 3 H12" stroke="currentColor" stroke-width=".9"/>`, tri: `<path d="M0 6 L3 0 L6 6 Z M6 6 L9 0 L12 6 Z"/>` };
function kitLayers(k, id) { // corpo da camisa em 100x100 (também vira a textura das bolinhas no campo)
  const c1 = k.c1 || "#f5c542", c2 = k.c2 || "#111318", c3 = k.c3 || null, grd = k.gr && k.gr !== "nenhum", tom = k.ton ? (Math.abs(lum(c1) - lum(c2)) > .3 ? mix(c1, c2, .24) : mix(c1, c2, .5)) : c2;
  const wide = 'transform="translate(50 0) scale(1.17 1.03) translate(-50 0)"', soMangas = k.pat === "mangas" ? `<g fill="${c2}"><path d="${KSLV[0]}"/><path d="${KSLV[1]}"/></g>` : "";
  const p1 = soMangas || (k.pat === "gola" ? "" : `<g ${wide} fill="${tom}" color="${tom}">${KIT_PAT_D[k.pat] || ""}</g>`), p2 = c3 && k.pat2 && k.pat2 !== "liso" ? `<g ${wide} fill="${c3}" color="${c3}">${KIT_PAT_D[k.pat2] || ""}</g>` : "";
  return { defs: grd ? gradDef(id + "g", k.gr, c1, k.g2 || c2) : "", layers: `<rect width="100" height="100" fill="${grd ? `url(#${id}g)` : c1}"/>${p1}${p2}${(k.ex || []).filter(e => e.t === "d").map(e => { const q = e.c || c3 || c2; return `<g ${wide} fill="${q}" color="${q}">${KIT_PAT_D[e.v] || ""}</g>`; }).join("")}${k.cm ? `<g fill="${k.cm}"><path d="${KSLV[0]}"/><path d="${KSLV[1]}"/></g>` : ""}` };
}
function kitSVG(k, size, num, crest, o) {
  k = k || {}; o = o || {}; const id = "kt" + (CREST_N++), L = kitLayers(k, id), c1 = k.c1 || "#f5c542", c2 = k.c2 || "#111318", back = !!o.back, big = size >= 90, tiny = size < 50, base = k.gr && k.gr !== "nenhum" ? mix(c1, k.g2 || c2, .5) : c1;
  const gc = k.gc || c2, pc = k.pu ? k.pc || k.c3 || c2 : k.pat === "gola" ? c2 : null, nf = k.nf || "display", nc = k.pat === "centro" && !k.ton && !back ? contra(c2, k.num || "#ffffff", c1) : k.num || "#ffffff", sig = crest && crest.txt || (k.nvt || "").slice(0, 3), dkg = mix(gc, "#000000", .35);
  // texto sobre desenho contrastado ganha contorno para continuar legível
  const cheio = !k.ton && k.pat && !["liso", "gola", "mangas", "ombros"].includes(k.pat) || k.c3 && k.pat2 && k.pat2 !== "liso";
  const otl = (cr, w) => cheio && (Math.abs(lum(cr) - lum(c2)) < .3 || Math.abs(lum(cr) - lum(base)) < .3) ? `stroke="${lum(cr) > .5 ? mix(lum(c1) < lum(c2) ? c1 : c2, "#000000", .35) : "#ffffff"}" stroke-width="${w || 1.8}" stroke-linejoin="round" paint-order="stroke"` : "";
  // gola
  const inner = back ? "" : `<path d="M36 6 C40 12.5 60 12.5 64 6 C58 3.6 42 3.6 36 6 Z" fill="${mix(c1, "#000000", .55)}"/>`;
  const GO = back ? `<path d="M35.5 6.2 C42 10 58 10 64.5 6.2 L62.5 4.6 C56 7 44 7 37.5 4.6 Z" fill="${gc}"/>` : {
    redonda: `<path d="M34.4 6.6 C39.5 15.6 60.5 15.6 65.6 6.6 L62.6 5.4 C58 12 42 12 37.4 5.4 Z" fill="${gc}"/>`,
    v: `<path d="M34.6 6.4 L50 23.5 L65.4 6.4 L62.4 5.2 L50 18.6 L37.6 5.2 Z" fill="${gc}"/><path d="M37.6 5.2 L50 18.6 L62.4 5.2 C58 3.4 42 3.4 37.6 5.2 Z" fill="${mix(c1, "#000000", .55)}"/>`,
    cruzada: `<path d="M37.6 5.2 L52 20 L62.4 5.2 C58 3.4 42 3.4 37.6 5.2 Z" fill="${mix(c1, "#000000", .55)}"/><path d="M65.6 6.6 L52 24 L46 18.6 L62.4 5.2 Z" fill="${dkg}"/><path d="M34.4 6.6 L53 24.6 L56 20 L37.6 5.2 Z" fill="${gc}"/>`,
    polo: `<path d="M48.4 14 h3.2 v15 h-3.2z" fill="${gc}"/><path d="M36 4.6 L50 14.4 L43.4 22.6 L32.4 9.6 Z" fill="${gc}"/><path d="M64 4.6 L50 14.4 L56.6 22.6 L67.6 9.6 Z" fill="${gc}"/><path d="M36 4.6 L50 14.4 L64 4.6" fill="none" stroke="${dkg}" stroke-width=".9"/><circle cx="50" cy="19" r=".9" fill="${c1}"/><circle cx="50" cy="25" r=".9" fill="${c1}"/>`,
    mandarim: `<path d="M35 7 C40 14.6 47 15 49.2 14.6 L49.2 9.4 C44 9 41 7.6 37.6 3.2 Z" fill="${gc}"/><path d="M65 7 C60 14.6 53 15 50.8 14.6 L50.8 9.4 C56 9 59 7.6 62.4 3.2 Z" fill="${gc}"/><path d="M50 14 V24" stroke="${gc}" stroke-width="1.6"/>` }[k.gl] || (k.gc || k.pat === "gola" ? `<path d="M35.2 6.4 C40 14.2 60 14.2 64.8 6.4 L63 5.6 C58.5 12.4 41.5 12.4 37 5.6 Z" fill="${gc}"/>` : "");
  const trim = pc ? `<g fill="${pc}"><path d="M3 41 L16.5 48 L18.6 44.6 L4.9 37.2 Z"/><path d="M97 41 L83.5 48 L81.4 44.6 L95.1 37.2 Z"/><path d="M22 95 C40 98.5 60 98.5 78 95 L77.7 91.6 C60 95 40 95 22.3 91.6 Z"/></g>` : "";
  const d2 = c2;
  const om = { fita: `<g fill="none" stroke="${d2}" stroke-width="3.6"><path d="M31 8 C22 12 16 18 6.5 37.5"/><path d="M69 8 C78 12 84 18 93.5 37.5"/></g>`, dupla: `<g fill="none" stroke="${d2}" stroke-width="1.7"><path d="M31 7.6 C21.5 11.4 15 18 5.4 37.6"/><path d="M32.4 10.6 C24 14 18.6 20 9 39.6"/><path d="M69 7.6 C78.5 11.4 85 18 94.6 37.6"/><path d="M67.6 10.6 C76 14 81.4 20 91 39.6"/></g>`,
    sigla: tiny ? "" : [[17, 25, -58], [83, 25, 58]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-14" y="-3.6" width="28" height="7.2" fill="${d2}"/>${fitTxt([sig, sig, sig].join(" · "), 0, 0, 26, 5.4, nf, contra(d2, c1))}</g>`).join(""), estrelas: [0, 1, 2].map(i => [1, -1].map(q => `<polygon points="${starPts(50 + q * (27 + i * 6.4), 15 + i * 7.6, 2.8, 1.2, 5)}" fill="${d2}"/>`).join("")).join("") }[k.om] || "";
  const la = { lisa: `<g fill="${d2}"><path d="M23.5 36.5 C24.5 54 24 76 22 95 L27.6 95.8 C29.4 76 29 54 25.4 38 Z"/><path d="M76.5 36.5 C75.5 54 76 76 78 95 L72.4 95.8 C70.6 76 71 54 74.6 38 Z"/></g>`, dupla: `<g fill="none" stroke="${d2}" stroke-width="1.5"><path d="M25.4 40 C27 60 26.6 78 25 95"/><path d="M28.4 44 C29.8 60 29.4 78 28 95"/><path d="M74.6 40 C73 60 73.4 78 75 95"/><path d="M71.6 44 C70.2 60 70.6 78 72 95"/></g>`, nome: tiny ? "" : [[26.6, -90], [73.4, 90]].map(([x, r]) => `<g transform="translate(${x} 68) rotate(${r})"><rect x="-28" y="-3" width="56" height="6" fill="${d2}"/>${fitTxt(k.nvt || sig, 0, 0, 46, 5, nf, contra(d2, c1))}</g>`).join("") }[k.la] || "";
  // marca d'água gigante e nome na vertical
  const wmC = lum(base) > .5 ? "#000000" : "#ffffff";
  const wmT = () => `<g opacity=".13">${fitTxt(sig, 50, 60, 66, 62, crest.fnt || nf, wmC)}</g>`, wmS = () => { const m = mascKey(crest.icon), sb = SIMB_ART[crest.icon], tint = lum(base) > .5 ? "#000000" : "#ffffff"; return sb ? `<g transform="translate(22 34) scale(.58)" opacity=".16">${simbArt(crest.icon, { c: tint, line: base, eye: base, c2: tint })}</g>` : m ? `<g transform="translate(22 34) scale(.58)" opacity=".2">${mascArt(m, { c: lum(base) > .5 ? "#000000" : "#ffffff", line: base, eye: base, c2: base })}</g>` : `<g transform="translate(50 62) scale(1.35) translate(-50 -60)" fill="${wmC}" stroke="${wmC}" opacity=".13">${(crestIcons(base)[crest.icon] || "").replace("LETRA", "")}</g>`; }, wm = tiny || !crest ? "" : k.wm === "sigla" ? wmT() : k.wm === "simbolo" ? wmS() : k.wm === "ambos" ? wmT() + wmS() : "";
  const nvT = Array.from((k.nvt || "").replace(/\s/g, "")), nvx = (k.la && k.la !== "nenhum" ? { esq: 33, dir: 67, centro: 50 } : { esq: 30.5, dir: 69.5, centro: 50 })[k.nv], nvC = k.nv === "centro" && k.pat === "centro" && !k.ton ? contra(c2, c1) : contra(base, k.num || c2);
  const nv = nvx && nvT.length && !back && size >= 40 ? vertTxt(k.nvt, nvx, k.nv === "centro" ? (k.sp ? 51 : 27) : k.sp ? 51 : 38, 90, k.nv === "centro" ? 14 : 6.4, nf, nvC, k.vt, 8, k.nv === "centro" ? "" : otl(nvC)) : "";
  const exk = b => back || size < 40 ? "" : `<g clip-path="url(#${id})">${exSVG(k, (k.ex || []).filter(e => !!e.b === !!b), base, nf, size < 60)}</g>`;
  // volume do tecido
  const vol = `<linearGradient id="${id}s"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".2" stop-color="#000" stop-opacity=".02"/><stop offset=".38" stop-color="#fff" stop-opacity=".1"/><stop offset=".62" stop-color="#fff" stop-opacity=".02"/><stop offset=".82" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>`;
  const fold = tiny ? "" : `<g fill="none" stroke="#000" stroke-linecap="round" opacity=".17"><path d="M24 40 C30 46 34 48 41 49" stroke-width="1.6"/><path d="M76 40 C70 46 66 48 59 49" stroke-width="1.6"/><path d="M24 90 C32 84 38 82 46 83" stroke-width="1.4"/><path d="M75 82 C68 78 64 77 57 79" stroke-width="1.3"/><path d="M13 27 C15 32 16 37 15.5 44" stroke-width="1.2"/><path d="M87 27 C85 32 84 37 84.5 44" stroke-width="1.2"/></g><g fill="none" stroke="#fff" stroke-linecap="round" opacity=".13"><path d="M25 43 C31 49 35 51 42 52" stroke-width="1.2"/><path d="M75 43 C69 49 65 51 58 52" stroke-width="1.2"/></g>`;
  const seam = `<g fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".9"><path d="M27.5 9 C24 17 23.3 27 23.5 36.5"/><path d="M72.5 9 C76 17 76.7 27 76.5 36.5"/></g>`;
  // aplicações: escudo, marca, patrocínio, números
  const cr = !back && crest && !k.nb && size >= 34 ? (() => { const w = big ? 12.5 : 14, s = crestSVG(Object.assign({}, crest, { stars: size >= 90 ? crest.stars : 0, __ch: null }), 40), vb = (s.match(/viewBox="([^"]+)"/) || [])[1].split(" ").map(Number), h = w * vb[3] / vb[2]; return s.replace(/width="[\d.]+" height="[\d.]+"/, `x="${65.5 - w / 2}" y="${27 - h / 2}" width="${w}" height="${h.toFixed(1)}"`); })() : "";
  const fo = !back && FORN[k.fo] && size >= 60 ? `<g transform="translate(29.5 24) scale(.82)" fill="${contra(base, nc)}" color="${contra(base, nc)}">${FORN[k.fo]}</g>` : "";
  const spC = k.spc || contra(base, nc), spT = String(k.sp || "").toUpperCase(), spy = 43;
  const spw = Math.min(42, 8 + spT.length * 4.6);
  const sp = !spT || back || size < 50 ? "" : k.sps === "placa" ? `<rect x="${50 - spw / 2}" y="${spy - 5}" width="${spw}" height="10" rx="1.4" fill="${spC}"/>${fitTxt(spT, 50, spy, spw - 5, 8.4, "sans", contra(spC, base))}` : k.sps === "contorno" ? `<rect x="${50 - spw / 2}" y="${spy - 5}" width="${spw}" height="10" rx="5" fill="none" stroke="${spC}" stroke-width="1.1"/>${fitTxt(spT, 50, spy, spw - 7, 7.6, "sans", spC, otl(spC))}` : k.sps === "inclinado" ? `<g transform="translate(50 ${spy}) skewX(-14) translate(-50 ${-spy})">${fitTxt(spT, 50, spy, 42, 11, "russo", spC, otl(spC))}</g>` : fitTxt(spT, 50, spy, 42, 10.5, "sans", spC, otl(spC));
  const nst = !k.nc && otl(nc, 4) || `stroke="${k.nc || (Math.abs(lum(nc) - lum(base)) < .25 ? contra(nc, "#000000") : "none")}" stroke-width="${k.nc ? 2.4 : 1.6}" stroke-linejoin="round" paint-order="stroke"`, N = num === "" ? "" : String(num || 10);
  const nome = back ? fitTxt(String(o.nome || "").toUpperCase(), 50, 22, 38, 8, nf, nc, nst) + fitTxt(N, 50, 52, 38, 50, nf, nc, nst) + (k.sp2 && size >= 60 ? fitTxt(k.sp2.toUpperCase(), 50, 84, 30, 6.4, "sans", spC) : "")
    : !N || k.np === "nenhum" ? "" : k.np === "peito" && size >= 50 ? fitTxt(N, 36, k.fo && k.fo !== "nenhum" ? 33 : 28, 12, 11, nf, nc, nst) : fitTxt(N, nv && k.nv === "esq" ? 54 : nv && k.nv === "dir" ? 46 : 50, spT && size >= 50 ? 70 : nv && k.nv === "centro" ? 200 : 62, 32, spT && size >= 50 ? 26 : 34, nf, nc, nst);
  const ch = k.__ch && size >= 34 ? `<g transform="translate(88 31) rotate(28)"><circle r="4.6" fill="#f5c542" stroke="#7a5300" stroke-width="1"/><polygon points="${starPts(0, .3, 3, 1.3, 5)}" fill="#7a5300"/></g>` : "";
  return `<svg class="kitsvg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${KBODY}"/></clipPath>${L.defs}${vol}</defs>${inner}<g clip-path="url(#${id})">${L.layers}${wm}${exk(1)}${la}${om}${trim}<rect width="100" height="100" fill="url(#${id}s)"/>${fold}${seam}</g><path d="${KBODY}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="1.3" stroke-linejoin="round"/>${GO}${fo}${cr}${ch}${sp}${nv}${nome}${exk(0)}</svg>`;
}
// uniforme completo: camisa, calção e meião
function kitFull(k, w, num, crest, o) {
  k = k || {}; const c1 = k.c1 || "#f5c542", sh = k.sh || c1, s2 = k.sh2 || k.c2 || "#111318", mi = k.mi || c1, m2 = k.mi2 || k.c2 || "#111318", id = "kf" + (CREST_N++), nc = contra(sh, k.num || s2);
  const cam = kitSVG(k, 200, num, crest, o).replace(/width="200" height="200"/, 'x="0" y="0" width="100" height="100"');
  const SH = "M24 90 C40 93 60 93 76 90 L83 128 C73 132 62 132 53 130 L50 108 L47 130 C38 132 27 132 17 128 Z", ME = x => `M${x - 6.5} 140 C${x - 3} 141.4 ${x + 3} 141.4 ${x + 6.5} 140 L${x + 5.4} 168 C${x + 5} 174 ${x - 5} 174 ${x - 5.4} 168 Z`;
  return `<svg class="kitfull" viewBox="0 0 100 176" width="${w}" height="${Math.round(w * 1.76)}" aria-hidden="true"><defs><linearGradient id="${id}"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".3" stop-color="#fff" stop-opacity=".08"/><stop offset=".5" stop-color="#000" stop-opacity=".22"/><stop offset=".7" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient><clipPath id="${id}c"><path d="${SH}"/></clipPath></defs>
  <g clip-path="url(#${id}c)"><rect y="86" width="100" height="50" fill="${sh}"/><path d="M24 90 L17 128 L22.5 130 L28.5 90 Z M76 90 L83 128 L77.5 130 L71.5 90 Z" fill="${s2}"/><rect y="86" width="100" height="50" fill="url(#${id})"/></g><path d="${SH}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="1.2" stroke-linejoin="round"/>${o && o.back ? "" : fitTxt(String(num || 10), 32, 120, 11, 11, k.nf || "display", nc)}
  ${[33, 67].map((x, i) => `<clipPath id="${id}m${i}"><path d="${ME(x)}"/></clipPath><g clip-path="url(#${id}m${i})"><rect x="${x - 8}" y="138" width="16" height="38" fill="${mi}"/><rect x="${x - 8}" y="143" width="16" height="2.6" fill="${m2}"/><rect x="${x - 8}" y="147.4" width="16" height="2.6" fill="${m2}"/><rect x="${x - 7}" y="138" width="14" height="38" fill="url(#${id})"/></g><path d="${ME(x)}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="1.2"/>`).join("")}${cam}</svg>`;
}
