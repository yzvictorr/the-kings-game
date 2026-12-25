/* ===== estúdio do clube: identidade completa (escudo, uniformes, cores e torcida) ===== */
CREST_LBL.icon.push("Tigre", "Pantera", "Leão", "Urso", "Gorila", "Javali", "Raposa", "Coruja", "Tubarão", "Dragão", "Rei", "Samurai");
CREST_LBL.fnt.push("Impacto", "Universitária", "Gótica", "Militar", "Bloco", "Tecnológica", "Imperial", "Velocidade");
KIT_NAMES.push("Garras", "Estilhaços", "Curvas de nível", "Escamas", "Pinceladas", "Ondas japonesas", "Triângulos", "Meio-tom", "Chamas", "Raio", "Losangos", "Círculos", "Pixels", "Teia");
KIT_GOLA_LBL.push("Mandarim", "Cruzada"); KIT_FONT_LBL.push(...CREST_LBL.fnt.slice(4));
const LAY_LBL = { anel: "Nome no anel", mascote: "Mascote com placa", topo: "Nome no topo", vertical: "Nome na vertical", mono: "Só a sigla", faixa: "Nome na fita", diag: "Faixa diagonal", letreiro: "Letreiro sem escudo", livre: "Símbolo e sigla" };
const MONO_LBL = ["Entrelaçada", "Empilhada", "Lado a lado", "Em escada", "Letra central"];
const SUBTABS = {
  escudo: [["comp", "Composição"], ["forma", "Formato"], ["simb", "Símbolo"], ["sigla", "Sigla"], ["texto", "Textos e letra"], ["fundo", "Desenho do fundo"], ["acab", "Borda e acabamento"], ["estre", "Estrelas e enfeites"]],
  camisa: [["modelo", "Modelo"], ["gola", "Gola e mangas"], ["det", "Detalhes"], ["nome", "Nome na vertical"], ["num", "Número"], ["patro", "Patrocínio e marca"], ["calcao", "Calção e meião"]]
};
const clubPal = m => { const c = m.crest || {}, k = m.kit || {}; return [c.c1 || "#f5c542", c.c2 || "#111318", c.i2 || k.num || "#ffffff"]; };
function clubNow(m) { return { crest: Object.assign({}, m.crest), kit: Object.assign({}, m.kit), kit2: Object.assign({}, m.kit2 || awayKit(m.kit)) }; }
// guarda o visual anterior para o botão Desfazer
function clubUndo(mi) { const m = mgrOf(mi), s = JSON.stringify(clubNow(m)); UI.undo = (UI.undo || []).filter(x => x.mi === mi); if (!UI.undo.length || UI.undo[UI.undo.length - 1].s !== s) UI.undo.push({ mi, s }); if (UI.undo.length > 30) UI.undo.shift(); }
function setClub(mi, x) { clubUndo(mi); useLook(mi, x); }
function clubTexts(m, q) { // troca o desenho sem perder o que a pessoa escreveu e conquistou
  const c = m.crest || {}, k = m.kit || {};
  ["stars", "spos", "sa", "sac", "scup", "sc", "nch", "tor", "fx", "masc", "mc", "ano"].forEach(f => { if (c[f] != null && c[f] !== "") q.crest[f] = c[f]; });
  if (c.nome) q.crest.nome = c.nome; if (c.txt) q.crest.txt = c.txt; if (c.sub) q.crest.sub = c.sub;
  ["kit", "kit2"].forEach(f => { ["sp", "sp2", "sps", "fo"].forEach(g => { if (k[g]) q[f][g] = k[g]; }); if (k.nvt) q[f].nvt = k.nvt; });
  return q;
}
function applyPal(m, p) { const n = clubNow(m); Object.assign(n.crest, palCrest(p)); ["kit", "kit2"].forEach((f, i) => { const had = n[f].cm; Object.assign(n[f], (i ? palKit2 : palKit)(p)); if (had) n[f].cm = n[f].c2; }); return n; }
function clubClick(a, b) { // botões do estúdio; devolve true quando tratou o clique
  const mi = +b.dataset.mi, f = b.dataset.f; let v = b.dataset.v; if (!/^(cset|kset|clubid|clubpal|clubrot|clubrand|clubundo|clubback)$/.test(a)) return false;
  if (a === "clubback") { UI.kback = !UI.kback; render(true); return true; }
  if (a === "clubundo") { const u = UI.undo && UI.undo.pop(); if (u) useLook(u.mi, JSON.parse(u.s)); return true; }
  const m = mgrOf(mi);
  if (a === "clubid") { setClub(mi, clubTexts(m, makeId(CLUB_IDS[+b.dataset.k], clubPal(m), m.team))); return true; }
  if (a === "clubpal") { setClub(mi, applyPal(m, CLUB_PALS[+b.dataset.k])); return true; }
  if (a === "clubrot") { const p = clubPal(m); setClub(mi, applyPal(m, +b.dataset.k ? [p[1], p[0], p[2]] : [p[2], p[0], p[1]])); return true; }
  if (a === "clubrand") { setClub(mi, clubTexts(m, randClub(null, m.team))); return true; }
  if (b.dataset.t === "b") v = v === "1"; else if (b.dataset.t === "n") v = +v; else if (v === "") v = null;
  clubUndo(mi); const patch = { [f]: v };
  if (a === "cset") {
    const c = m.crest || {};
    if (f === "lay" && !c.nome) patch.nome = limpaTxt(m.team, 18).toUpperCase();
    if (f === "lay" && !c.txt) patch.txt = siglaDe(m.team);
    if (f === "lay" && v === "mascote" && !mascKey(c.icon)) patch.icon = "lobo";
    if (f === "mono" && (c.lay || "livre") === "livre") patch.icon = "letra";
    setCrest(mi, patch); return true;
  }
  const k = (UI.kitTab === 2 ? m.kit2 || awayKit(m.kit) : m.kit) || {};
  if (f === "pat2" && v !== "liso" && !k.c3) patch.c3 = "#ffffff";
  if (f === "nv" && v !== "nenhum" && !k.nvt) patch.nvt = limpaTxt(m.team, 18).toUpperCase();
  if (f === "nv" && v === "centro" && (k.np || "centro") === "centro") patch.np = "peito";
  setKit(mi, patch); return true;
}
// campos de texto e cor
function clubChange(el) {
  const mi = +el.dataset.mi, id = el.id, f = id.slice(2), v = el.value, m = mgrOf(mi);
  if (id.startsWith("p-")) { const p = clubPal(m); p[+f] = v; setClub(mi, applyPal(m, p)); return; }
  clubUndo(mi);
  if (id.startsWith("c-")) {
    const c = m.crest || {}, val = f === "stars" ? +v : f === "nch" ? v === "1" : f === "fx" ? limpaTxt(v, 28) : f === "nome" ? limpaTxt(v, 18).toUpperCase().trim() : f === "sub" ? limpaTxt(v, 20).toUpperCase().trim() : f === "txt" ? v.toUpperCase().replace(/[^A-Z0-9À-Ú]/g, "").slice(0, 3) : f === "ano" ? v.replace(/[^0-9]/g, "").slice(0, 4) : v, patch = { [f]: val };
    if (f === "g2" && (!c.gr || c.gr === "nenhum")) patch.gr = "vertical";
    return setCrest(mi, patch);
  }
  const k = (UI.kitTab === 2 ? m.kit2 || awayKit(m.kit) : m.kit) || {}, patch = { [f]: f === "sp" ? limpaTxt(v, 16).trim() : f === "sp2" ? limpaTxt(v, 12).trim() : f === "nvt" ? limpaTxt(v, 18).toUpperCase().trim() : v };
  if (f === "pc") patch.pu = true;
  if (f === "g2" && (!k.gr || k.gr === "nenhum")) patch.gr = "vertical";
  if (f === "nvt" && v && (!k.nv || k.nv === "nenhum")) patch.nv = "esq";
  setKit(mi, patch);
}
function crestEditor(force) {
  const mis = force != null ? [force] : editableMis(); if (!mis.length) return "";
  if (force == null && (UI.crestMi == null || !mis.includes(UI.crestMi))) UI.crestMi = mis[0];
  const mi = force != null ? force : UI.crestMi, m = mgrOf(mi), c = m.crest || {}, w2 = UI.kitTab === 2;
  const k1 = m.kit || {}, k2 = m.kit2 || awayKit(m.kit), k = w2 ? k2 : k1, tab = UI.etab || "ident", sub = (UI.esub || {})[tab] || (SUBTABS[tab] || [["", ""]])[0][0], lay = c.lay || "livre", nome = c.nome || limpaTxt(m.team, 18).toUpperCase();
  const pal = clubPal(m), at = (o, p) => Object.assign({}, o, p);
  // peças da tela
  const thumb = (a, f, v, on, svg, label, t) => `<button class="cth ${on ? "on" : ""}" data-a="${a}" data-f="${f}" data-v="${v == null ? "" : v}" ${t ? `data-t="${t}"` : ""} data-mi="${mi}" aria-pressed="${!!on}" title="${esc(label)}">${svg}<span>${esc(label)}</span></button>`;
  const cT = (f, v, label, p, s) => thumb("cset", f, v, (c[f] == null || c[f] === "" ? { lay: "livre", ac: "liso", orn: "nenhum", bw: "normal", mono: "entrelacado", fnt: "display", pat: "liso", isz: "m", med: "nenhum", gr: "nenhum", vt: "auto", tpos: "baixo" }[f] : c[f]) === v, crestSVG(at(c, Object.assign({ stars: 0 }, p || { [f]: v })), s || 58), label);
  const kT = (f, v, label, p, s) => thumb("kset", f, v, (k[f] == null || k[f] === "" ? { gl: "padrao", nf: "display", pat2: "liso", gr: "nenhum", np: "centro", sps: "texto", vt: "auto" }[f] || "nenhum" : k[f]) === v, kitSVG(at(k, p || { [f]: v }), s || 74, 10, c), label);
  const grid = (h, big) => `<div class="cgrid ${big ? "big" : ""}">${h}</div>`;
  const chips = (a, o, f, L, t, def) => `<div class="cchips">${L.map(([v, n]) => `<button class="${(o[f] == null ? def : o[f]) === v ? "on" : ""}" data-a="${a}" data-f="${f}" data-v="${v === true ? 1 : v === false ? 0 : v}" ${t ? `data-t="${t}"` : ""} data-mi="${mi}">${n}</button>`).join("")}</div>`;
  const cor = (px, o, f, label, def, opc) => `<div class="ccor ${opc && !o[f] ? "off" : ""}"><label for="${px}-${f}"><input id="${px}-${f}" type="color" data-mi="${mi}" value="${o[f] || def}"><span>${label}${opc && !o[f] ? "<i>automática</i>" : ""}</span></label>${opc && o[f] ? `<button data-a="${px === "c" ? "cset" : "kset"}" data-f="${f}" data-v="" data-mi="${mi}" title="Voltar para a cor automática" aria-label="Voltar para a cor automática: ${label}">✕</button>` : ""}</div>`;
  const cc = (f, l, d, o) => cor("c", c, f, l, d, o), kc = (f, l, d, o) => cor("k", k, f, l, d, o);
  const txt = (id, label, val, max, ph, ex) => `<label class="f" for="${id}">${label}<input id="${id}" type="text" maxlength="${max}" data-mi="${mi}" value="${esc(val || "")}" placeholder="${esc(ph || "")}" ${ex || ""}></label>`;
  const H = (t, h, d) => `<section class="cblk"><h4>${t}</h4>${d ? `<p>${d}</p>` : ""}${h}</section>`, cores = h => `<div class="ccores">${h}</div>`, row = h => `<div class="crow">${h}</div>`;
  const novos = CREST_ICONS.map((x, i) => [x, CREST_LBL.icon[i]]).filter(([x]) => mascKey(x)), simples = CREST_ICONS.map((x, i) => [x, CREST_LBL.icon[i]]).filter(([x]) => !mascKey(x) && x !== "letra" && x !== "nenhum");
  const sIcon = (x, n) => thumb("cset", "icon", x, c.icon === x, `<svg viewBox="0 0 100 100" width="54" height="54">${simbSVG(at(c, { icon: x, ic: c.ic || c.c2 }), 50, 50, 86, "#161a24", { out: "#ffffff" })}</svg>`, n);
  let P = "";
  if (tab === "ident") {
    P = H("Identidades prontas", grid(CLUB_IDS.map((I, i) => { const q = clubTexts(m, makeId(I, pal, m.team)); q.crest.stars = 0; return `<button class="cid" data-a="clubid" data-k="${i}" data-mi="${mi}">${crestSVG(q.crest, 62)}${kitSVG(q.kit, 82, 10, q.crest)}<span>${esc(I.n)}</span></button>`; }).join(""), true), "Escudo e uniformes completos, já com o nome e as cores do seu clube. Escolha um e mude o que quiser nas outras abas.");
  } else if (tab === "cores") {
    P = H("Cores do clube", `<div class="ccores">${["Principal", "Secundária", "Destaque"].map((n, i) => `<div class="ccor"><label for="p-${i}"><input id="p-${i}" type="color" data-mi="${mi}" value="${pal[i]}"><span>${n}</span></label></div>`).join("")}</div>` + row(`<button class="btn sm" data-a="clubrot" data-k="1" data-mi="${mi}">Inverter as duas primeiras</button><button class="btn sm ghost" data-a="clubrot" data-k="0" data-mi="${mi}">Girar as três</button>`), "Mudar aqui pinta o escudo, os dois uniformes, o calção e o meião de uma vez.")
      + H("Combinações prontas", `<div class="cpals">${CLUB_PALS.map((p, i) => `<button data-a="clubpal" data-k="${i}" data-mi="${mi}" class="${p.every((x, j) => x === pal[j]) ? "on" : ""}" aria-label="Combinação ${i + 1}">${p.map(x => `<i style="background:${x}"></i>`).join("")}</button>`).join("")}</div>`)
      + H("Ajuste fino do escudo", cores(cc("c1", "Fundo", "#f5c542") + cc("c2", "Desenho e faixas", "#111318") + cc("c3", "Borda", c.c2 || "#ffffff") + cc("ko", "Contorno de fora", "#ffffff", 1) + cc("ic", "Símbolo ou sigla", c.c2 || "#111318", 1) + cc("i2", "Segunda cor do símbolo", "#ffffff", 1) + cc("ey", "Olhos do mascote", "#ffd23f", 1) + cc("tc", "Textos", c.c2 || "#ffffff", 1)));
  } else if (tab === "escudo") {
    if (sub === "comp") P = H("Composição do escudo", grid(Object.keys(LAY_LBL).map(l => cT("lay", l, LAY_LBL[l], { lay: l, nome, txt: c.txt || siglaDe(m.team), icon: l === "mascote" && !mascKey(c.icon) ? "lobo" : c.icon }, 84)).join(""), true), "É o que mais muda a cara do clube: onde ficam o nome, a sigla e o símbolo.");
    if (sub === "forma") P = (lay === "letreiro" ? `<p class="cnote">No letreiro o escudo não tem moldura. Escolha outra composição para usar um formato.</p>` : lay === "anel" ? `<p class="cnote">O nome no anel pede formatos arredondados.</p>` : "") + H("Formato", grid(CREST_SHAPES.map((s, i) => [s, i]).filter(([s]) => lay !== "anel" || ["redondo", "selo", "octogono", "hexagono", "escudo", "quadrado"].includes(s)).map(([s, i]) => cT("shape", s, CREST_LBL.shape[i])).join("")));
    if (sub === "simb") P = H("Mascotes", grid(novos.map(x => sIcon(x[0], x[1])).join(""))) + H("Símbolos", grid(sIcon("nenhum", "Nenhum") + simples.map(x => sIcon(x[0], x[1])).join("")))
      + H("Ajustes", cores(cc("ic", "Cor", c.c2 || "#111318", 1) + cc("i2", "Segunda cor", "#ffffff", 1) + cc("ey", "Olhos", "#ffd23f", 1)) + chips("cset", c, "isz", [["p", "Pequeno"], ["m", "Médio"], ["g", "Grande"], ["xg", "Gigante"]], "", "m"))
      + (lay === "livre" ? H("Fundo do símbolo", grid(CREST_MEDS.map((x, i) => cT("med", x, ["Nenhum", "Círculo", "Anel", "Losango", "Mini escudo", "Hexágono"][i])).join("")) + cores(cc("mf", "Cor do fundo do símbolo", c.c1 || "#f5c542", 1))) : "");
    if (sub === "sigla") P = H("Letras", row(txt("c-txt", "Sigla (até 3 letras)", c.txt, 3, siglaDe(m.team), 'style="text-transform:uppercase"')), "A sigla aparece no centro do escudo, na manga e nas versões pequenas.")
      + H("Como as letras se juntam", grid(CREST_MONOS.map((x, i) => thumb("cset", "mono", x, (c.mono || "entrelacado") === x, crestSVG(at(c, { lay: "mono", mono: x, txt: c.txt || siglaDe(m.team), stars: 0, orn: "nenhum" }), 80), MONO_LBL[i])).join(""), true)) + (lay !== "mono" ? `<p class="cnote">Para a sigla ser o centro do escudo: ${lay === "livre" ? "ao escolher um estilo ela já troca o símbolo." : "use a composição Só a sigla, ou deixe o símbolo em Nenhum."}</p>` : "")
      + H("Letra", grid(CREST_FONTS.map((x, i) => thumb("cset", "fnt", x, (c.fnt || "display") === x, crestSVG(at(c, { lay: "mono", fnt: x, txt: c.txt || siglaDe(m.team), stars: 0, orn: "nenhum", sub: "", ano: "" }), 58), CREST_LBL.fnt[i])).join("")));
    if (sub === "texto") P = H("O que está escrito", row(txt("c-nome", "Nome no escudo (até 18)", c.nome, 18, nome) + txt("c-sub", "Linha de apoio (até 20)", c.sub, 20, "ex.: FUTEBOL CLUBE") + txt("c-ano", "Ano de fundação", c.ano, 4, "2026", 'inputmode="numeric"')), lay === "livre" ? "Nesta composição só a sigla e o ano aparecem. Escolha outra em Composição para mostrar o nome." : "")
      + (lay === "vertical" ? H("Letras na vertical", chips("cset", c, "vt", [["auto", "Automático"], ["pe", "Em pé, uma sob a outra"], ["deitado", "Texto girado"]], "", "auto")) : "") + (lay === "livre" ? H("Posição da sigla", chips("cset", c, "tpos", [["baixo", "Embaixo"], ["cima", "Em cima"], ["faixa", "Numa fita"]], "", "baixo")) : "")
      + H("Letra", grid(CREST_FONTS.map((x, i) => thumb("cset", "fnt", x, (c.fnt || "display") === x, `<svg viewBox="0 0 120 60" width="96" height="48">${fitTxt(nome, 60, 30, 112, 30, x, "#f2f4f8")}</svg>`, CREST_LBL.fnt[i])).join(""), true)) + H("Cor", cores(cc("tc", "Textos", c.c2 || "#ffffff", 1)));
    if (sub === "fundo") P = H("Desenho do fundo", grid(CREST_PATS.map((x, i) => cT("pat", x, CREST_LBL.pat[i])).join(""))) + H("Cores e degradê", cores(cc("c1", "Fundo", "#f5c542") + cc("c2", "Desenho", "#111318") + cc("g2", "Fim do degradê", c.c2 || "#111318")) + chips("cset", c, "gr", CREST_GR.map((x, i) => [x, CREST_LBL.gr[i]]), "", "nenhum"));
    if (sub === "acab") P = H("Borda", grid(CREST_BW.map((x, i) => cT("bw", x, CREST_LBL.bw[i], null, 70)).join(""))) + H("Acabamento", grid(CREST_ACABS.map((x, i) => cT("ac", x, ["Chapado", "Brilho", "Relevo", "Metal"][i], null, 84)).join(""), true)) + H("Cores", cores(cc("c3", "Borda", c.c2 || "#ffffff") + cc("ko", "Contorno de fora", "#ffffff", 1)));
    if (sub === "estre") P = H("Enfeites", grid(CREST_ORNS.map((x, i) => cT("orn", x, ["Nenhum", "Louros", "Coroa", "Asas"][i], null, 78)).join(""), true))
      + H("Estrelas", chips("cset", c, "sa", [["manual", "Eu escolho"], ["auto", "Pelos títulos deste save"]], "", "manual") + (c.sa === "auto" ? chips("cset", c, "sac", [["todos", "Split e Cup"], ["split", "Só Split"], ["cup", "Só Kings Cup"]], "", "todos") + `<p class="cnote">Agora: ${c.stars | 0} estrela${(c.stars | 0) === 1 ? "" : "s"}. Split é dourada e Cup é prateada.</p>` : chips("cset", c, "stars", [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n, String(n)]), "n", 0)) + chips("cset", c, "spos", [["fora", "Acima do escudo"], ["dentro", "Dentro do escudo"]], "", "fora") + cores(cc("sc", "Estrelas e enfeites", "#f5c542", 1)))
      + H("Selo de campeão", chips("cset", c, "nch", [[false, "Mostrar quando for campeão"], [true, "Não mostrar"]], "b", false), "Campeão ganha borda dourada, a fita CAMPEÃO e um selo na manga, só neste save, até outro time vencer a mesma competição.");
  } else if (tab === "camisa") {
    if (sub === "modelo") P = H("Intensidade do desenho", chips("kset", k, "ton", [[false, "Contraste forte"], [true, "Tom sobre tom"]], "b", false), "Tom sobre tom deixa o desenho discreto, como nas camisas de jogo atuais.") + H("Modelo", grid(KIT_PATS.map((x, i) => kT("pat", x, KIT_NAMES[i])).join("")))
      + H("Cores", cores(kc("c1", "Camisa", "#f5c542") + kc("c2", "Detalhe", "#111318") + kc("g2", "Fim do degradê", k.c2 || "#111318")) + chips("kset", k, "gr", CREST_GR.map((x, i) => [x, CREST_LBL.gr[i]]), "", "nenhum"))
      + (UI.kmais ? H("Segundo desenho por cima", grid(KIT_PATS.map((x, i) => kT("pat2", x, i ? KIT_NAMES[i] : "Nenhum", { pat2: x, c3: k.c3 || "#ffffff" })).join("")) + cores(kc("c3", "Cor do segundo desenho", "#ffffff", 1))) : row(`<button class="btn sm ghost" data-a="kmais">Adicionar um segundo desenho por cima</button>`));
    if (sub === "gola") P = H("Gola", grid(KIT_GOLAS.map((x, i) => kT("gl", x, KIT_GOLA_LBL[i], null, 92)).join(""), true)) + H("Ombros e mangas", grid(KIT_OM.map((x, i) => kT("om", x, ["Lisos", "Fita larga", "Duas fitas", "Fita com a sigla", "Estrelas"][i], null, 92)).join(""), true)) + H("Punhos e barra", chips("kset", k, "pu", [[true, "Com acabamento"], [false, "Sem"]], "b", false)) + H("Cores", cores(kc("gc", "Gola", k.c2 || "#ffffff", 1) + kc("cm", "Mangas", k.c2 || "#ffffff", 1) + kc("pc", "Punhos e barra", k.c2 || "#ffffff", 1)));
    if (sub === "det") P = H("Laterais", grid(KIT_LA.map((x, i) => kT("la", x, ["Sem faixa", "Faixa cheia", "Faixa dupla", "Nome do clube"][i], null, 92)).join(""), true)) + H("Marca-d'água no tecido", grid(KIT_WM.map((x, i) => kT("wm", x, ["Nenhuma", "Sigla gigante", "Símbolo gigante"][i], null, 92)).join(""), true)) + H("Escudo no peito", chips("kset", k, "nb", [[false, "Com escudo"], [true, "Sem escudo"]], "b", false));
    if (sub === "nome") P = H("Onde fica o nome", grid(KIT_NV.map((x, i) => kT("nv", x, ["Sem nome", "Lado esquerdo", "Lado direito", "No centro"][i], { nv: x, nvt: k.nvt || nome, np: x === "centro" ? "peito" : k.np }, 96)).join(""), true), "Combina com a faixa central e com camisas lisas.") + H("Texto", row(txt("k-nvt", "Nome na camisa (até 18)", k.nvt, 18, nome)) + chips("kset", k, "vt", [["auto", "Automático"], ["pe", "Letras em pé"], ["deitado", "Texto girado"]], "", "auto"));
    if (sub === "num") P = H("Número da frente", chips("kset", k, "np", [["centro", "Grande no centro"], ["peito", "Pequeno no peito"], ["nenhum", "Só nas costas"]], "", "centro")) + H("Letra do número", grid(KIT_FONTS.map((x, i) => thumb("kset", "nf", x, (k.nf || "display") === x, `<svg viewBox="0 0 100 70" width="84" height="59">${fitTxt("10", 50, 35, 70, 58, x, k.num || "#ffffff", `stroke="${k.nc || "none"}" stroke-width="3" paint-order="stroke"`)}</svg>`, KIT_FONT_LBL[i])).join(""))) + H("Cores", cores(kc("num", "Número", "#ffffff") + kc("nc", "Contorno do número", "#000000", 1)));
    if (sub === "patro") P = H("Patrocínio", row(txt("k-sp", "Principal, no peito (até 16)", k.sp, 16, "ex.: KINGS PAY") + txt("k-sp2", "Nas costas (até 12)", k.sp2, 12, "ex.: RESENHA")) + grid(KIT_SPS.map((x, i) => kT("sps", x, ["Só o texto", "Placa", "Contorno", "Inclinado"][i], { sps: x, sp: k.sp || "KINGS PAY" }, 92)).join(""), true) + cores(kc("spc", "Cor do patrocínio", k.num || "#ffffff", 1))) + H("Marca do uniforme", grid(KIT_FO.map((x, i) => kT("fo", x, ["Nenhuma", "Asa", "Onda", "Orbe", "Pico"][i], null, 92)).join(""), true), "Marcas inventadas, no lado oposto ao escudo.");
    if (sub === "calcao") P = H("Calção e meião", cores(kc("sh", "Calção", k.c1 || "#f5c542", 1) + kc("sh2", "Lateral do calção", k.c2 || "#111318", 1) + kc("mi", "Meião", k.c1 || "#f5c542", 1) + kc("mi2", "Listras do meião", k.c2 || "#111318", 1)));
  } else if (tab === "torcida") {
    P = H("Mascote da comemoração", grid(thumb("cset", "masc", "nenhum", !c.masc || c.masc === "nenhum", `<svg viewBox="0 0 10 10" width="54" height="54"></svg>`, "Nenhum") + novos.concat(simples).map(([x, n]) => thumb("cset", "masc", x, c.masc === x, mascotSVG(at(c, { masc: x }), 54), n)).join("")) + cores(cc("mc", "Cor do mascote", c.c2 || "#111318", 1)), "Aparece na tela quando seu time faz gol.")
      + H("Torcida", chips("cset", c, "tor", TOR_STYLES.map((x, i) => [x, CREST_LBL.tor[i]]), "", "mosaico") + cores(cc("t1", "Cor 1 da torcida", c.c1 || "#f5c542", 1) + cc("t2", "Cor 2 da torcida", c.c2 || "#111318", 1)) + row(txt("c-fx", "Faixa da torcida (até 28)", c.fx, 28, (m.team || "").toUpperCase())));
  } else if (tab === "salvos") P = looksBox(mi, m);
  const back = !!UI.kback, champ = tcrest(m), ck = tkit(m, k);
  const bug = `<div class="tvbug stbug"><div class="tb-l">${CROWN}</div><div class="tb-t" style="--c:${m.color || c.c1}"><span>${crestSVG(champ, 22)}</span><b>${esc((c.txt || (m.team || "").slice(0, 3)).toUpperCase())}</b></div><div class="tb-s num">2<i>-</i>1</div><div class="tb-t r" style="--c:#4cc9f0"><b>RIV</b></div><div class="tb-c num">17:40</div></div>`;
  const tabs = [["ident", "Identidades"], ["cores", "Cores"], ["escudo", "Escudo"], ["camisa", "Uniformes"], ["torcida", "Torcida"], ["salvos", "Salvos"]];
  return `<div class="sec-title"><h2>Estúdio do clube</h2><span class="muted">monte a identidade completa: escudo, uniformes, cores e torcida</span></div>
  <div class="card club" style="--k1:${c.c1 || "#f5c542"};--k2:${c.c2 || "#111318"}">
    ${mis.length > 1 ? `<div class="cchips cwho">${mis.map(i => `<button class="${i === mi ? "on" : ""}" data-a="crestmi" data-mi="${i}">${esc(S.managers[i].team)}</button>`).join("")}</div>` : ""}
    <div class="cstage"><div class="cbig"><div class="cs-crest">${crestSVG(champ, 150)}</div><div class="cs-kit">${kitFull(ck, 132, 10, champ, back ? { back: true, nome: m.name || "Craque" } : null)}</div></div>
      <div class="cs-name"><b>${esc(m.team || "Meu time")}</b><span>${w2 ? "uniforme reserva" : "uniforme principal"}, ${back ? "costas" : "frente"}</span></div>
      <div class="cs-btns"><div class="cchips"><button class="${w2 ? "" : "on"}" data-a="kittab" data-v="1">Principal</button><button class="${w2 ? "on" : ""}" data-a="kittab" data-v="2">Reserva</button><button data-a="clubback">${back ? "Frente" : "Costas"}</button></div>
      <div class="cchips"><button data-a="clubrand" data-mi="${mi}">Sortear</button><button data-a="clubundo" ${UI.undo && UI.undo.some(x => x.mi === mi) ? "" : "disabled"}>Desfazer</button></div></div>
      <div class="cs-ctx">${bug}<div class="cs-min">${crestSVG(champ, 46)}${crestSVG(champ, 30)}${crestSVG(champ, 20)}${kitSVG(tkit(m, k1), 44, 10, c)}${kitSVG(tkit(m, k2), 44, 10, c)}</div></div></div>
    <div class="cpanel"><div class="ctabs" role="tablist">${tabs.map(([t, n]) => `<button role="tab" aria-selected="${tab === t}" class="${tab === t ? "on" : ""}" data-a="edtab" data-g="etab" data-k="${t}">${n}</button>`).join("")}</div>
      ${SUBTABS[tab] ? `<div class="csubs">${SUBTABS[tab].map(([t, n]) => `<button class="${sub === t ? "on" : ""}" data-a="edsub" data-g="${tab}" data-k="${t}">${n}</button>`).join("")}</div>` : ""}
      ${tab === "camisa" ? `<p class="cnote">Editando o uniforme <b>${w2 ? "reserva" : "principal"}</b>. O reserva entra quando as cores batem com as do rival. <button class="clink" data-a="kittab" data-v="${w2 ? 1 : 2}">Editar o ${w2 ? "principal" : "reserva"}</button></p>` : ""}
      ${P}</div>
    <p class="cfoot">Os escudos oficiais da Kings League são marcas registradas, então tudo aqui é desenho original. Dá para montar o seu com o mesmo estilo.</p>
  </div>`;
}
