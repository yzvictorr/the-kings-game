/* ===== PARTIDA AO VIVO: tela, campo animado, animações e escolhas ===== */
const LV = { fid: null, animSeq: 0, queue: [], playing: false, sigCtrl: "", sigPrompt: "", sigFeed: -1, canvas: null, ctx: null, rp: {}, ball: { x: .5, y: .5 }, parts: [], shake: 0, goalFlash: null };

function initLive() {
  const root = $("#live");
  root.innerHTML = `<div class="lbox">
    <div class="row" style="justify-content:space-between;gap:8px"><span class="phase" id="l-stage"></span><div class="row" id="l-host" style="gap:6px"></div></div>
    <div class="sbstrip" id="l-sb"></div>
    <div class="lgrid">
      <div class="lmain">
        <div class="board" id="l-board"></div>
        <div class="pitchwrap"><canvas id="pitch" width="900" height="520" aria-label="Campo da partida"></canvas><div id="ovl" class="ovl"></div></div>
        <div class="timeline" id="l-tl" aria-hidden="true"></div>
        <div class="reacts" id="l-reacts">${REACTS.map(e => `<button class="rbtn" data-a="react" data-e="${e}" aria-label="Reagir ${e}">${e}</button>`).join("")}</div>
      </div>
      <div class="lside">
        <div id="l-prompt"></div>
        <div id="l-ctrl" class="lctrl"></div>
        <div id="l-feed" class="feed"></div>
      </div>
    </div>
  </div>`;
  LV.canvas = $("#pitch"); LV.ctx = LV.canvas.getContext("2d");
  requestAnimationFrame(frame);
}
// a partida ao vivo foi desenhada no escuro (estádio à noite): enquanto ela está aberta, a página fica no modo escuro
// e volta ao modo claro quando a partida fecha (para quem usa o modo claro)
function liveDark(on) { const h = document.documentElement; if (on) { if (h.classList.contains("light")) { h.classList.remove("light"); h.dataset.wl = "1"; } } else if (h.dataset.wl) { delete h.dataset.wl; h.classList.add("light"); } }
function liveVisible() { return LIVE && LIVE.status && !UI.hideLive; }
function renderLive(force) {
  const root = $("#live");
  if (!LIVE || !LIVE.status || LIVE.status === "none") { const was = LV.fid != null || root.classList.contains("on"); root.classList.remove("on"); liveDark(false); document.body.style.overflow = ""; LV.fid = null; if (was && S) render(); return; }
  if (LV.fid !== LIVE.fid) {
    LV.fid = LIVE.fid; LV.rp = {}; LV.queue = []; LV.parts = []; UI.hideLive = false; UI.gate = null; LV.hist = []; LV.lastGoal = null; LV.replay = null;
    LV.animSeq = LIVE.seq > 4 ? LIVE.seq : 0; LV.sigCtrl = ""; LV.sigPrompt = ""; LV.sigFeed = -1;
    if (S) render();
  }
  if (UI.hideLive) { root.classList.remove("on"); liveDark(false); document.body.style.overflow = ""; return; }
  root.classList.add("on"); liveDark(true); document.body.style.overflow = "hidden";
  const M = LIVE, H = M.t[0], A = M.t[1];
  $("#l-sb").innerHTML = liveStrip();
  $("#l-stage").textContent = (M.stage === "Liga" ? `Rodada ${M.round + 1}` : M.stage) + (M.status === "done" ? " · encerrado" : " · ao vivo");
  const host = isHost();
  $("#l-host").innerHTML = (host && M.status === "playing" ? `${[1, 2, 4].map(s => `<button class="btn sm ${(M.speed || 1) === s ? "gold" : ""}" data-a="lspeed" data-v="${s}">${s}x</button>`).join("")}
    <button class="btn sm" data-a="lpause">${M.paused ? "Continuar" : "Pausar"}</button><button class="btn sm ghost" data-a="lff">Simular até o fim</button>` : "")
    + (LV.lastGoal ? `<button class="btn sm" data-a="replay" title="Rever o último gol">▶ Replay: ${esc(shortName(LV.lastGoal.who || "gol"))}</button>` : "")
    + (isAdmin() ? `<button class="btn sm ghost" data-a="liveadm" title="Abrir a tela do administrador sem sair da partida">⚙️ Adm</button>` : "")
    + `<button class="btn sm ghost" data-a="help" title="Regras">📖</button><button class="btn sm ghost" data-a="hidelive">${M.status === "done" ? "Fechar" : "Minimizar"}</button>`;
  const ph = phaseLabel(M);
  const mm = Math.floor(M.min), ss = Math.round((M.min - mm) * 60);
  $("#l-board").innerHTML = `<div class="tn" style="color:${H.color}"><span class="bcrest">${crestSVG(S && S.managers[H.mi] ? tcrest(S.managers[H.mi]) : null, 34)}</span>${esc(H.name)}<small>pres. ${esc(H.pres)} · ${M.t[0].tac.form} · ${STYLES[H.tac.style].n}</small></div>
    <div><div class="score num">${M.score[0]}<span class="muted">:</span>${M.score[1]}</div>
    <div class="min num">${M.status === "done" ? "FIM" : M.phase === "so" ? "SHOOTOUTS" : (mm >= 36 ? "36'+" : `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`)}</div>
    ${M.so ? `<div class="muted num" style="text-align:center">shootouts ${M.so[0]}-${M.so[1]}</div>` : ""}
    <div style="text-align:center;margin-top:6px"><span class="phase ${ph.k}">${esc(ph.t)}</span>${M.paused ? ' <span class="phase mb">pausado</span>' : ""}</div></div>
    <div class="tn" style="text-align:right;color:${A.color}"><span class="bcrest">${crestSVG(S && S.managers[A.mi] ? tcrest(S.managers[A.mi]) : null, 34)}</span>${esc(A.name)}<small>pres. ${esc(A.pres)} · ${A.tac.form} · ${STYLES[A.tac.style].n}</small></div>`;
  const zone = (a, b, c) => `<div class="z" style="left:${a / 40 * 100}%;width:${(b - a) / 40 * 100}%;background:${c}"></div>`;
  $("#l-tl").innerHTML = zone(0, 6, "rgba(76,201,240,.35)") + zone(6, 17, "rgba(179,146,240,.25)") + zone(17, 20, "rgba(245,197,66,.6)") + zone(20, 23, "rgba(47,212,126,.45)") + zone(23, 36, "rgba(179,146,240,.25)") + zone(36, 40, "rgba(255,77,97,.5)") + `<div class="cur" style="left:${Math.min(39.6, M.min) / 40 * 100}%"></div>`;
  renderPrompt(force); renderCtrl(force); renderFeed(); showReacts(M);
  queueAnims();
}
function phaseLabel(M) {
  if (M.status === "done") return { k: "", t: "Fim de jogo" };
  const n = M.nOut;
  return {
    esc: { k: "", t: `Escalonado ${n}x${n}` }, full: { k: "", t: inWindow(M.min) ? "7x7 · cartas liberadas" : "7x7" }, dob: { k: "dob", t: "Gol dobro (17'-20')" },
    dice: { k: "dice", t: M.dice === 1 ? "Dado: 1x1 com goleiro" : `Dado: ${M.dice}x${M.dice}` }, mb: { k: "mb", t: `Match ball ${MB_LBL[Math.max(0, Math.min(4, M.mbStep))]} · primeiro a ${M.target}` }, so: { k: "mb", t: "Shootouts" }
  }[M.phase] || { k: "", t: "" };
}
function myTeams(M) { // índices de times que este aparelho controla
  if (NET.mode === "local") return [0, 1].filter(ti => !M.t[ti].cpu);
  const mi = myMi(); return [0, 1].filter(ti => M.t[ti].mi === mi && !M.t[ti].cpu);
}

/* ---------- escolhas (pênalti, shootout, coringa) ---------- */
function renderPrompt(force) {
  const M = LIVE, el = $("#l-prompt");
  const p = M.status === "playing" ? M.pending : null;
  const need = p ? chooser(M) : [];
  const mine = myTeams(M);
  const sig = p ? `${M.seq}|${p.k}|${need.map(n => n.team + n.f).join(",")}|${UI.gate}` : "none";
  if (sig === LV.sigPrompt && !force) return;
  LV.sigPrompt = sig;
  if (!p) { el.innerHTML = ""; return; }
  const T = M.t[p.team], O = M.t[1 - p.team];
  const mineNeed = need.filter(n => mine.includes(n.team));
  const pickT = { star: `Star Player: ${esc(T.name)} escolhe o jogador`, sus: `Suspensão: ${esc(T.name)} escolhe quem do ${esc(O.name)} sai`, rev: `Pênalti reverso: ${esc(T.name)} escolhe quem do ${esc(O.name)} vai bater`, cur: `Coringa do ${esc(T.name)}: escolha a carta` };
  const title = p.k === "pen" ? (p.pres ? `Pênalti do presidente: ${esc(T.pres)} (${esc(T.name)})` : p.rev != null ? `Pênalti reverso: ${esc(P(p.shooter).n)} (${esc(T.name)}) bate. Se errar, é gol do ${esc(O.name)}!` : `Pênalti: ${esc(P(p.shooter).n)} (${esc(T.name)})`)
    : p.k === "so" ? `Shootout: ${esc(P(p.shooter).n)} (${esc(T.name)}) contra ${esc(P(O.tac.gk) ? P(O.tac.gk).n : "goleiro")}`
      : p.k === "steal" ? `${esc(O.name)} ativou ${esc(CARDS[p.card].name)}! ${esc(T.name)} tem o Coringa e pode roubar a carta`
      : pickT[p.f] || "Escolha";
  let body = "";
  if (!mineNeed.length) body = `<p class="muted" style="margin:0">Aguardando ${need.map(n => esc(M.t[n.team].name)).join(" e ")} escolher… <span id="pcount" class="num"></span></p>`;
  else {
    const n = mineNeed[0], key = `${M.seq}-${n.team}-${n.f}`;
    const gateNeeded = NET.mode === "local" && mine.length > 1 && p.k !== "pick";
    if (gateNeeded && UI.gate !== key) body = `<div class="row"><b>Vez de ${esc(M.t[n.team].name)} escolher.</b> <span class="muted">O outro não olha!</span><button class="btn gold" data-a="lgate" data-k="${key}">Estou pronto</button></div>`;
    else body = choiceUI(p, n) + `<div class="muted" style="font-size:13px;margin-top:6px">Tempo: <span id="pcount" class="num"></span> · se acabar, escolho aleatório.</div>`;
  }
  el.innerHTML = `<div class="prompt"><h3 style="font-size:22px;margin-bottom:8px">${title}</h3>${body}</div>`;
  tickClocks();
}
function choiceUI(p, n) {
  const ti = n.team;
  if (n.f === "shot") return `<p class="muted" style="margin:0 0 8px">Escolha onde bater. Cantos de cima são mais difíceis de defender, mas podem ir pra fora.</p>
    <div class="goalpick">${[0, 1, 2, 3, 4, 5].map(z => `<button class="gz" data-a="lchoice" data-f="shot" data-v="${z}" data-ti="${ti}" aria-label="${["Alto esquerdo", "Alto meio", "Alto direito", "Baixo esquerdo", "Baixo meio", "Baixo direito"][z]}">${["↖", "↑", "↗", "↙", "↓", "↘"][z]}</button>`).join("")}</div>`;
  if (n.f === "dive") return `<p class="muted" style="margin:0 0 8px">Você é o goleiro. Para onde pular?</p>
    <div class="row">${["Pular à esquerda", "Ficar no meio", "Pular à direita"].map((t, i) => `<button class="btn big" data-a="lchoice" data-f="dive" data-v="${i}" data-ti="${ti}">${t}</button>`).join("")}</div>`;
  if (n.f === "att") return `<p class="muted" style="margin:0 0 8px">Saindo do meio-campo, 1x1 com o goleiro. O que fazer?</p>
    <div class="row"></div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Chute de longe vence quem sai no abafa. Drible vence quem fica na linha. Cavadinha vence quem fecha o ângulo.</p>`;
  if (n.f === "gk") return `<p class="muted" style="margin:0 0 8px">Você é o goleiro no shootout. Como defender?</p>
    <div class="row"></div>`;
  if (n.f === "val") {
    if (p.f === "cur") return `<p class="muted" style="margin:0 0 8px">O Coringa vira qualquer carta, ou rouba a do rival.</p><div class="row">${p.opts.map(k => `<button class="btn ${k === "ROUBAR" ? "gold" : ""}" data-a="lchoice" data-f="val" data-v="${k}" data-ti="${ti}" title="${k === "ROUBAR" ? "Pega a carta do rival e usa a seu favor" : esc(CARDS[k].desc)}">${k === "ROUBAR" ? "Roubar a carta do rival" : esc(CARDS[k].name)}</button>`).join("")}</div>`;
    const hint = { star: "O próximo gol dele vale 2.", sus: "Ele fica 2 minutos fora.", rev: "Escolha quem tem mais chance de errar!" }[p.f];
    return `<p class="muted" style="margin:0 0 8px">${hint}</p><div class="row">${p.opts.map(id => `<button class="btn pickp" data-a="lchoice" data-f="val" data-v="${id}" data-ti="${ti}">${faceHTML(id, "xs")} ${posb(P(id).p)} ${esc(P(id).n)} <span class="muted num">${O(P(id))}</span></button>`).join("")}</div>`;
  }
  if (n.f === "yes") return `<p class="muted" style="margin:0 0 8px">O rival ativou <b>${esc(CARDS[p.card].name)}</b>: ${esc(CARDS[p.card].desc)} Você tem o CORINGA: quer roubar essa carta e usar a favor do seu time? Se roubar, o seu Coringa é gasto.</p>
    <div class="row"><button class="btn gold big" data-a="lchoice" data-f="yes" data-v="1" data-ti="${ti}">Roubar!</button><button class="btn big" data-a="lchoice" data-f="yes" data-v="0" data-ti="${ti}">Guardar</button></div>`;
  return "";
}

/* ---------- painel de controle do técnico ---------- */
function renderCtrl(force) {
  const M = LIVE, el = $("#l-ctrl");
  const mine = myTeams(M);
  const sig = JSON.stringify([M.status, mine, mine.map(ti => { const T = M.t[ti]; return [T.cards, M.t[1 - ti].cards, T.ppUsed, T.star, T.dobLeft > 0, T.out.filter(o => o.until > M.min).length, T.tac, T.field, T.bench, T.autoSub, T.gkMode, T.gkOut, canActCard(M, ti), canActPP(M, ti), (T.tac.slots.concat(T.bench || [])).map(id => Math.round((M.sta[id] || 100) / 5))]; }), Math.floor(M.min) >= 17 && Math.floor(M.min) < 23]);
  if (sig === LV.sigCtrl && !force) return;
  if (!force && editing(el)) { LV.ctrlPending = true; return; }
  LV.sigCtrl = sig;
  if (M.status === "done") {
    const host = isHost(), r = matchResult(M);
    el.innerHTML = `<div class="prompt" style="text-align:center"><h3 style="font-size:30px;color:${M.t[M.w].color}">${esc(M.t[M.w].name)} vence!</h3>
      <p class="muted">${M.so ? `Shootouts ${M.so[0]}-${M.so[1]} · ` : ""}Finalizações ${M.t[0].shots} x ${M.t[1].shots} · Defesas ${M.t[0].saves} x ${M.t[1].saves}${r.mvp ? ` · MVP: <b style="color:var(--ink)">${esc(P(r.mvp).n)}</b>` : ""}</p>
      ${r.nt && r.nt.length ? `<p class="muted">Notas: ${r.nt.slice().sort((x, y) => y[1] - x[1]).slice(0, 4).map(([id, n]) => `<b style="color:var(--ink)">${esc(shortName(P(id).n))}</b> ${n.toFixed(1)}`).join(" · ")}</p>` : ""}
      <p class="muted">Cartas: ${esc(M.t[0].name)} tinha <b>${cardNames(M.t[0].cards.map(c => c.k).join("+"))}</b>, ${esc(M.t[1].name)} tinha <b>${cardNames(M.t[1].cards.map(c => c.k).join("+"))}</b>. Faltas ${M.t[0].fouls || 0}x${M.t[1].fouls || 0} · Cartões: 🟨 ${M.t[0].cardsY}x${M.t[1].cardsY} · 🟥 ${M.t[0].cardsR}x${M.t[1].cardsR}.</p>
      <button class="btn gold big" data-a="closelive">Voltar ao campeonato</button>${Object.values(LIVES).some(x => x.status === "playing") ? `<p class="muted" style="margin-top:8px">Outros jogos da rodada ainda estão rolando: toque no placar lá em cima pra assistir.</p>` : ""}</div>`;
    return;
  }
  if (!mine.length) { el.innerHTML = `<p class="muted" style="text-align:center">Você está assistindo. Os técnicos dos dois times controlam cartas, pênaltis e táticas.</p>`; return; }
  const win = M.min < 5 ? "Cartas liberadas no 5'." : M.min < 17 ? "Liberadas até o 17'." : M.min < 23 ? "Bloqueadas até o 23'." : M.min < 36 ? "Liberadas até o 36'." : "Encerradas.";
  el.innerHTML = mine.map(ti => {
    const T = M.t[ti], cc = canActCard(M, ti), cp = canActPP(M, ti);
    const fieldSlots = T.tac.slots.filter(x => x != null);
    return `<div class="card lpanel" style="border-top:3px solid ${T.color}">
      <div class="row" style="justify-content:space-between"><b>${esc(T.name)}</b><span class="muted" style="font-size:12.5px">${win}</span></div>
      ${T.star || T.dobLeft > 0 || T.out.some(o => o.until > M.min) ? `<div class="row" style="gap:6px">${T.star ? `<span class="pill you">⭐ Star: ${esc(P(T.star.id).n)}</span>` : ""}${T.dobLeft > 0 ? `<span class="pill you">x2 Gol dobro: ${T.dobLeft} min</span>` : ""}${T.out.filter(o => o.until > M.min).map(o => `<span class="pill">${o.why === "red" ? "🟥" : o.why === "yel" ? "🟨" : "⛔"} ${esc(P(o.id).n)} fora</span>`).join("")}</div>` : ""}
      <div class="row" style="align-items:stretch">
        ${T.cards.length ? T.cards.map((cd, ci) => `<div class="mycard kcw ${cd.used ? "used" : ""}">${kcardHTML(cd.k, { w: 96, used: cd.used, cls: "tilt" })}<div class="kcinfo"><div class="muted" style="font-size:11px">${T.cards.length > 1 ? `CARTA SECRETA ${ci + 1}${ci ? " (bônus do desafio)" : ""}` : "SUA CARTA SECRETA"}</div><b>${CARDS[cd.k].name}</b><span title="${esc(CARDS[cd.k].desc)}">${KC_SHORT[cd.k]}</span>
          <button class="btn gold sm" data-a="lcard" data-ti="${ti}" data-idx="${ci}" ${cc && !cd.used ? "" : "disabled"}>${cd.used ? "Usada" : "Ativar carta"}</button></div></div>`).join("") : `<div class="mycard kcw">${kcardHTML("CUR", { w: 96, flip: true })}<div class="kcinfo"><b>Carta na caixa</b><span>Tire a sua carta secreta antes do apito.</span></div></div>`}
        <div class="mycard kcw rival">${(() => { const R = M.t[1 - ti], u = R.cards.filter(x => x.used); return R.cards.map(x => kcardHTML(x.k, { w: 58, flip: !x.used, used: x.used })).join("") || kcardHTML("CUR", { w: 58, flip: true }); })()}<div class="kcinfo"><div class="muted" style="font-size:11px">CARTA DO RIVAL</div><b>${M.t[1 - ti].cards.some(x => x.used) ? "Já foi usada" : "Escondida"}</b><span>${M.t[1 - ti].cards.some(x => x.used) ? esc(M.t[1 - ti].cards.filter(x => x.used).map(x => CARDS[x.k].name).join(", ")) : "Você só descobre quando ele usar."}</span></div></div>
        <div class="mycard pp ${T.ppUsed ? "used" : ""}"><div class="muted" style="font-size:11px">PÊNALTI DO PRESIDENTE</div><b>${esc(T.pres)}</b><span>Você bate e escolhe o canto.</span>
          <button class="btn gold sm" data-a="lpp" data-ti="${ti}" ${cp ? "" : "disabled"}>${T.ppUsed ? "Usado" : "Cobrar agora"}</button></div>
      </div>
      <div class="muted" style="font-size:12px;margin-top:4px">ESTILO</div>
      <div class="row" style="gap:6px">${Object.entries(STYLES).map(([k, v]) => `<button class="btn sm ${T.tac.style === k ? "gold" : ""}" data-a="lstyle" data-v="${k}" data-ti="${ti}">${v.n}</button>`).join("")}</div>
      <div class="row" style="align-items:flex-end;margin-top:6px;gap:10px">
        <label class="f" for="l-form-${ti}">Formação<select id="l-form-${ti}" data-ti="${ti}" class="lform">${Object.keys(FORMS).map(f => `<option ${f === T.tac.form ? "selected" : ""}>${f}</option>`).join("")}</select></label>
        <span class="muted" style="font-size:12.5px;flex:1">${LV.subSel && LV.subSel[ti] ? `<b style="color:var(--gold)">Sai ${esc(shortName(P(LV.subSel[ti]).n))}.</b> Agora toque em quem entra (banco).` : "Substituição: toque em quem sai (em campo) e depois em quem entra (banco)."}</span>
      </div>
      <div class="subgrid">
        <div><div class="muted" style="font-size:11px;margin-bottom:4px">EM CAMPO</div><div class="subrow">${fieldSlots.map(id => subChip(M, ti, id, "f")).join("")}</div></div>
        <div><div class="muted" style="font-size:11px;margin-bottom:4px">BANCO</div><div class="subrow">${(T.bench || []).map(id => subChip(M, ti, id, "b")).join("") || '<span class="muted">sem reservas</span>'}</div></div>
      </div>
      <div class="row" style="gap:14px;align-items:flex-end">
        <label class="row" for="l-auto-${ti}" style="gap:6px;font-size:13.5px"><input id="l-auto-${ti}" class="lauto" data-ti="${ti}" type="checkbox" ${T.autoSub ? "checked" : ""}> Substituições automáticas</label>
        <label class="f" for="l-gk-${ti}">Goleiro linha ${T.gkOut ? '<b style="color:var(--gold)">· NA LINHA AGORA</b>' : ""}<select id="l-gk-${ti}" class="lgk" data-ti="${ti}">${[["auto", "Automático"], ["sempre", "Sempre que der"], ["nunca", "Nunca"]].map(([k, v]) => `<option value="${k}" ${T.gkMode === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      </div>
      </div>`;
  }).join("");
}
document.addEventListener("change", e => {
  if (e.target.classList && e.target.classList.contains("lauto")) { const ti = +e.target.dataset.ti; act({ t: "m", a: { t: "mauto", v: e.target.checked, ti }, mi: liveMi(ti) }); }
  if (e.target.classList && e.target.classList.contains("lgk")) { const ti = +e.target.dataset.ti; act({ t: "m", a: { t: "mgk", v: e.target.value, ti }, mi: liveMi(ti) }); }
  if (e.target.classList && e.target.classList.contains("lform")) { const ti = +e.target.dataset.ti; act({ t: "m", a: { t: "mform", form: e.target.value, ti }, mi: liveMi(ti) }); }
});
// aviso pro rival: quando o outro técnico mexe no time (troca, estilo ou formação), aparece um alerta na tela
function rivalNotice(M) {
  const mine = myTeams(M); if (!mine.length || M.status !== "playing") { LV.rivSeen = M.ev.length; return; }
  if (LV.rivFid !== M.fid) { LV.rivFid = M.fid; LV.rivSeen = M.ev.length; return; }
  const novos = M.ev.slice(LV.rivSeen || 0); LV.rivSeen = M.ev.length;
  const e = novos.reverse().find(x => (x.type === "sub" || x.type === "tac") && x.team != null && !mine.includes(x.team) && !/automática|1x1:|adianta a marcação|fecha a casinha/.test(x.text || ""));
  if (!e) return;
  const box = document.getElementById("l-notice") || (() => { const d = document.createElement("div"); d.id = "l-notice"; document.body.appendChild(d); return d; })();
  box.innerHTML = `<div class="rivn" style="--c:${M.t[e.team].color}"><b>${e.type === "sub" ? "⇄ O rival mexeu no time" : "📋 O rival mudou a tática"}</b><span>${esc(e.text)}</span></div>`;
  box.classList.remove("on"); void box.offsetWidth; box.classList.add("on"); clearTimeout(LV.rivT); LV.rivT = setTimeout(() => box.classList.remove("on"), 4200);
  try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (_) { }
}
function renderFeed() {
  const M = LIVE; if (LV.sigFeed === M.seq) return; LV.sigFeed = M.seq; rivalNotice(M);
  const icon = e => ({ goal: "⚽", card: "🃏", pp: "👔", penres: "🥅", sores: "🥅", chance: "↗", so: e.ok ? "⚽" : "✖", end: "🏁", phase: "⏱", dice: "🎲", foul: "🦶", inj: "🩹", yellow: "🟨", red: "🟥", sub: "⇄", tac: "📋", gkl: "🧤", info: "•" }[e.type] || "•");
  $("#l-feed").innerHTML = M.ev.filter(e => e.text).slice(-14).reverse().map(e => `<div class="ev k-${e.type}" style="--c:${e.team === 0 ? M.t[0].color : e.team === 1 ? M.t[1].color : "#555"}"><div class="m num">${e.type === "so" ? "SO" : Math.floor(e.m) + "'"}</div><div class="ic">${icon(e)}</div><div class="t">${esc(e.text)}${e.type === "goal" ? ` <span class="muted num">${e.s[0]}-${e.s[1]}</span>` : ""}</div></div>`).join("");
}

function subChip(M, ti, id, side) {
  const T = M.t[ti], p = P(id), v = Math.round(M.sta[id] || 100), sel = side === "f" && LV.subSel && LV.subSel[ti] === id;
  const out = T.out.some(o => o.id === id && o.until > M.min) || T.banned.includes(id);
  const slot = side === "f" ? FORMS[T.tac.form][T.tac.slots.indexOf(id)] : null, fit = slot ? fitOf(p, slot) : "";
  return `<button class="subchip ${fit} ${sel ? "sel" : ""} ${out ? "off" : ""}" data-a="lsubpick" data-ti="${ti}" data-id="${id}" data-side="${side}" ${side === "b" && T.banned.includes(id) ? "disabled" : ""}>
    <span class="lup">${slot || p.p}</span><b>${esc(shortName(p.n))}${T.banned.includes(id) && (T.injR || []).some(x => x[0] === id) ? " 🩹" : ""}</b><span class="num muted">${O(p)}</span>
    <i class="stbar"><i style="width:${v}%;background:${v > 70 ? "var(--pitch)" : v > 50 ? "var(--gold)" : "var(--red)"}"></i></i></button>`;
}
/* ---------- reações dos amigos ---------- */
function showReacts(M) {
  const rs = M.reacts || []; if (LV.rfid !== M.fid) { LV.rfid = M.fid; LV.rseen = rs.length ? rs[rs.length - 1].i : 0; return; }
  rs.filter(r => r.i > (LV.rseen || 0)).forEach(r => {
    const el = document.createElement("div"); el.className = "rfloat"; el.style.left = (10 + Math.random() * 80) + "%";
    el.innerHTML = `<span>${r.e}</span><small style="color:${r.c}">${esc(r.n)}</small>`;
    const ov = $("#ovl"); if (ov) { ov.appendChild(el); setTimeout(() => el.remove(), 2600); }
  });
  if (rs.length) LV.rseen = Math.max(LV.rseen || 0, rs[rs.length - 1].i);
}
/* ---------- animações em sobreposição ---------- */
function queueAnims() {
  const M = LIVE;
  const fresh = M.ev.filter(e => e.i > LV.animSeq && ["goal", "card", "pp", "dice", "penres", "sores", "phase", "so", "end", "gkl", "yellow", "red"].includes(e.type));
  const g = fresh.filter(e => e.type === "goal").pop();
  if (g && M.status !== "done") setTimeout(() => { if (LV.hist && LV.hist.length > 10) { LV.lastGoal = { frames: LV.hist.slice(-48), who: g.who, team: g.team }; LV.sigCtrl = ""; renderLive(true); setTimeout(() => { if (!LV.replay && LV.lastGoal && LIVE && LIVE.status !== "done") LV.replay = { frames: LV.lastGoal.frames, i: 0 }; }, 1300); } }, 1300); // replay automático do gol, como na TV
  if (M.ev.length) LV.animSeq = Math.max(LV.animSeq, M.ev[M.ev.length - 1].i);
  if (M.status === "done" && fresh.length > 3) { LV.queue = fresh.filter(e => e.type === "end"); }
  else fresh.forEach(e => LV.queue.push(e));
  if (LV.queue.length > 4) LV.queue = LV.queue.slice(-3);
  if (!LV.playing) playNext();
}
function playNext() {
  const e = LV.queue.shift(); if (!e) { LV.playing = false; return; }
  LV.playing = true;
  const M = LIVE; if (!M) { LV.playing = false; return; }
  const ov = $("#ovl"), col = e.team >= 0 ? M.t[e.team].color : "#f5c542";
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let html = "", dur = 1400;
  if (e.type === "goal") {
    const masc = mascotSVG(M.t[e.team].crest, 120); html = `<div class="ov ov-goal" style="--c:${col}">${masc ? `<div class="masc">${masc}</div>` : ""}<div class="big">GOOOL!</div><div class="who">${esc(e.who || "")}</div>${e.v === 2 ? '<div class="x2">VALE 2</div>' : ""}<div class="team">${esc(M.t[e.team].name)} ${e.s[0]}-${e.s[1]}</div></div>`;
    dur = 2300; burst(e.team, col); if (typeof tvLower === "function") tvLower({ k: "goal", tag: "GOL", min: minLabel(M), txt: e.who || "", sub: `${M.t[0].name} ${M.score[0]} x ${M.score[1]} ${M.t[1].name}`, c: col }); LV.shake = 14; LV.goalAt = LV.goalAt || {}; LV.goalAt[e.team] = performance.now() / 1000;
  } else if (e.type === "card") {
    const key = e.card;
    html = `<div class="ov ov-card"><div class="flip" style="--c:${col}"><div class="fin"><div class="fback">${CROWN}<span>CARTA SECRETA</span></div><div class="ffront" style="border-color:${col}"><small>${esc(M.t[e.team].name)}</small><b>${esc(CARDS[key].name)}</b>${e.stolen ? `<em>roubou: ${esc(CARDS[e.stolen].name)}</em>` : `<em>${esc(CARDS[key].desc)}</em>`}</div></div></div></div>`;
    dur = 2400;
  } else if (e.type === "pp") {
    html = `<div class="ov ov-pp" style="--c:${col}"><div class="tie">👔</div><div class="big">PÊNALTI DO PRESIDENTE</div><div class="who">${esc(M.t[e.team].pres)} vai pra bola</div></div>`;
    dur = 1800;
  } else if (e.type === "dice") {
    html = `<div class="ov ov-dice"><div class="die" id="die">1</div><div class="who">O DADO VAI DECIDIR</div></div>`;
    dur = 2600;
    setTimeout(() => { const d = $("#die"); if (!d) return; let k = 0; const it = setInterval(() => { k++; d.textContent = 1 + (k % 3); if (k > 12) { clearInterval(it); d.textContent = e.n; d.classList.add("land"); const w = d.nextElementSibling; if (w) w.textContent = `${e.n}x${e.n} até o 23'!`; } }, 90); }, 50);
  } else if (e.type === "penres") {
    const zx = [16, 50, 84][e.shot % 3], zy = e.shot < 3 ? 28 : 72, dx = [18, 50, 82][e.dive];
    const res = e.res === "gol" ? "GOL!" : e.res === "defesa" ? "DEFENDEU!" : "PRA FORA!";
    html = `<div class="ov ov-pen"><div class="gframe"><div class="keeper" id="kp"></div><div class="pball" id="pb"></div></div><div class="who res-${e.res}">${res}</div></div>`;
    dur = 2400;
    setTimeout(() => { const k = $("#kp"), b = $("#pb"); if (k) { k.style.left = dx + "%"; k.classList.add(e.dive === 1 ? "stay" : e.dive === 0 ? "dl" : "dr"); } if (b) { b.style.left = (e.res === "fora" ? zx + (zx < 50 ? -14 : 14) : zx) + "%"; b.style.top = (e.res === "fora" ? -12 : zy) + "%"; b.style.transform = "translate(-50%,-50%) scale(.7)"; } }, 120);
  } else if (e.type === "sores" || e.type === "so") {
    const ok = e.ok;
    html = `<div class="ov ov-so" style="--c:${col}"><div class="big">${ok ? "GOL!" : "DEFENDEU!"}</div>${e.so ? `<div class="team">shootouts ${e.so[0]}-${e.so[1]}</div>` : ""}</div>`;
    dur = 1800;
  } else if (e.type === "gkl") {
    html = `<div class="ov ov-phase ph-dob"><div class="big">🧤 GOLEIRO LINHA</div><div class="who">${esc(M.t[e.team].name)}</div></div>`; dur = 1500;
  } else if (e.type === "phase") {
    const t = { esc: e.n === 1 ? "ESCALONADO · 1x1" : null, full: "7x7", dob: "GOL DOBRO", mb: `MATCH BALL · PRIMEIRO A ${e.target}`, so: "SHOOTOUTS", mbn: e.gl ? "1x1 · GOLEIRO LINHA LIBERADO" : (e.n === 6 ? "7x7" : `${e.n}x${e.n}`) }[e.ph];
    if (!t) { playNext(); return; }
    html = `<div class="ov ov-phase ph-${e.ph}"><div class="big">${t}</div></div>`; dur = 1500;
  } else if (e.type === "yellow" || e.type === "red") {
    if (typeof tvLower === "function") tvLower({ tag: e.type === "red" ? "🟥" : "🟨", min: minLabel(M), txt: P(e.pid).n, sub: e.type === "red" ? "expulso · 5 min com um a menos" : "2 min fora", c: e.type === "red" ? "#ff4d61" : "#ffd23f" });
    html = `<div class="ov ov-ref"><div class="refcard ${e.type}"></div><div class="who">${e.type === "red" ? "VERMELHO" : "AMARELO"} · ${esc(P(e.pid).n)}</div><div class="team">${e.type === "red" ? "5 min com um a menos · não volta" : "2 min fora"}</div></div>`;
    dur = 1700;
  } else if (e.type === "end") {
    html = `<div class="ov ov-goal" style="--c:${col}"><div class="big" style="font-size:clamp(38px,8vw,80px)">FIM DE JOGO</div><div class="who">${esc(M.t[e.team].name)} vence</div></div>`;
    dur = 2600; burst(e.team, col);
  }
  if (reduce) dur = Math.min(dur, 1200);
  ov.innerHTML = html;
  setTimeout(() => { ov.innerHTML = ""; setTimeout(playNext, 120); }, dur);
}
function burst(ti, col) {
  const W = LV.canvas.width, Hh = LV.canvas.height;
  const gx = ti === 0 ? W * 0.95 : W * 0.05;
  for (let i = 0; i < 90; i++) LV.parts.push({ x: gx, y: Hh / 2, vx: (Math.random() - 0.5) * 14 + (ti === 0 ? -4 : 4), vy: -Math.random() * 12 - 2, life: 70 + Math.random() * 40, c: Math.random() < 0.5 ? col : "#f5c542", s: 3 + Math.random() * 4 });
}

/* ---------- campo (canvas) ---------- */
function frame(ts) {
  requestAnimationFrame(frame);
  if (!liveVisible() || !LV.ctx) return;
  const cv = LV.canvas, wrap = cv.parentElement;
  // o campo cabe no espaço livre da tela, sempre na mesma proporção (sem precisar minimizar)
  const narrow = window.innerWidth <= 1000, r = wrap.clientWidth < 600 ? 0.86 : 0.68;
  const availH = narrow ? window.innerHeight * 0.46 : Math.max(200, wrap.clientHeight);
  const cw = Math.max(240, Math.floor(Math.min(wrap.clientWidth, availH / r))), ch = Math.round(cw * r);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + "px"; cv.style.height = ch + "px"; }
  const c = LV.ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = cw, HT = ch, SH = Math.round(ch * 0.15), pad = 22;
  const H = HT - 2 * SH; // altura do gramado
  const fx = x => pad + x * (W - 2 * pad), fy = y => SH + 14 + y * (H - 28);
  const M = LIVE;
  let sx = 0, sy = 0; if (LV.shake > 0) { sx = (Math.random() - .5) * LV.shake; sy = (Math.random() - .5) * LV.shake; LV.shake *= 0.88; if (LV.shake < .5) LV.shake = 0; }
  c.save(); c.translate(sx, sy);
  // câmera de TV: aproxima e acompanha a bola (no replay, um pouco mais perto)
  const zt = LV.camOff ? 1 : (LV.replay ? 1.5 : narrow ? 1.12 : 1.28);
  LV.cam = LV.cam || { x: .5, y: .5, z: 1 };
  LV.cam.z += (zt - LV.cam.z) * 0.05; LV.cam.x += ((LV.ball.x || .5) - LV.cam.x) * 0.045; LV.cam.y += ((LV.ball.y || .5) - LV.cam.y) * 0.03;
  { const z = LV.cam.z, cxp = Math.max(W / 2 / z, Math.min(W - W / 2 / z, fx(LV.cam.x))), cyp = Math.max(HT / 2 / z, Math.min(HT - HT / 2 / z, fy(LV.cam.y)));
    c.translate(W / 2, HT / 2); c.scale(z, z); c.translate(-cxp, -cyp); }
  const t0 = ts / 1000;
  drawStands(c, M, W, HT, SH, t0);
  // gramado: faixas de corte, luz do estádio e linhas
  const stripes = 12;
  for (let i = 0; i < stripes; i++) { c.fillStyle = i % 2 ? "#17181b" : "#101113"; c.fillRect(i * W / stripes, SH, W / stripes + 1, H); }
  if (!LV.grassTx || LV.grassTx.w !== W || LV.grassTx.h !== H) { const g2 = document.createElement("canvas"); g2.width = Math.max(1, Math.round(W)); g2.height = Math.max(1, Math.round(H)); const x2 = g2.getContext("2d"); for (let i = 0; i < W * H / 26; i++) { x2.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.035)"; x2.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4); } const vg = x2.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.7); vg.addColorStop(0, "rgba(255,255,255,.04)"); vg.addColorStop(1, "rgba(0,0,0,.45)"); x2.fillStyle = vg; x2.fillRect(0, 0, W, H); LV.grassTx = { w: W, h: H, cv: g2 }; }
  c.drawImage(LV.grassTx.cv, 0, SH);
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2;
  c.strokeRect(fx(0), fy(0), fx(1) - fx(0), fy(1) - fy(0));
  c.beginPath(); c.moveTo(fx(.5), fy(0)); c.lineTo(fx(.5), fy(1)); c.stroke();
  c.beginPath(); c.arc(fx(.5), fy(.5), (H - 28) * 0.16, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(fx(.5), fy(.5), 3, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill();
  [[0, 1], [1, -1]].forEach(([x0, d]) => {
    c.strokeRect(Math.min(fx(x0), fx(x0 + d * .14)), fy(.25), Math.abs(fx(x0 + d * .14) - fx(x0)), fy(.75) - fy(.25));
    c.strokeRect(Math.min(fx(x0), fx(x0 + d * .05)), fy(.38), Math.abs(fx(x0 + d * .05) - fx(x0)), fy(.62) - fy(.38));
    c.beginPath(); c.arc(fx(x0 + d * .1), fy(.5), 2.5, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill();
    // gol com rede
    const gx = d > 0 ? fx(0) - 12 : fx(1), gy0 = fy(.4), gh = fy(.6) - fy(.4);
    c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(gx, gy0, 12, gh); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1;
    for (let k = 0; k <= gh; k += 4) { c.beginPath(); c.moveTo(gx, gy0 + k); c.lineTo(gx + 12, gy0 + k); c.stroke(); }
    c.fillStyle = "#fff"; c.fillRect(d > 0 ? fx(0) - 2 : fx(1) - 1, gy0 - 2, 3, gh + 4);
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2;
  });
  // cantos com o neon roxo/amarelo da arena
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b2]) => { c.beginPath(); c.arc(fx(a), fy(b2), 7, a ? (b2 ? Math.PI : Math.PI / 2) : (b2 ? -Math.PI / 2 : 0), (a ? (b2 ? Math.PI : Math.PI / 2) : (b2 ? -Math.PI / 2 : 0)) + Math.PI / 2); c.stroke(); });
  c.fillStyle = "rgba(245,197,66,.09)"; c.font = `900 ${Math.round(H * 0.11)}px "Big Shoulders Display", sans-serif`; c.textAlign = "center"; c.fillText("KINGS LEAGUE", fx(.5), fy(.5) + H * 0.038);
  // alvos
  const t = ts / 1000;
  const bwx = M.ball.t === 0 ? M.ball.x : 1 - M.ball.x, bwy = M.ball.y;
  const targets = {};
  M.t.forEach((T, ti) => {
    const poss = M.ball.t === ti;
    const toWorld = (x, y) => [ti === 0 ? x : 1 - x, ti === 0 ? y : 1 - y];
    const bxT = ti === 0 ? bwx : 1 - bwx, byT = ti === 0 ? bwy : 1 - bwy;
    const gk = T.tac.gk;
    if (gk != null) { const [x, y] = T.gkOut ? toWorld(poss ? 0.55 : 0.32, 0.5 + (byT - 0.5) * 0.5 + Math.sin(t + ti) * 0.05) : toWorld(0.035 + (poss ? 0.03 : 0), 0.5 + (byT - 0.5) * 0.3); targets[gk] = { x, y, ti, gk: true }; }
    const fxy = FORM_XY[T.tac.form];
    T.field.forEach(id => {
      const s = T.tac.slots.indexOf(id); if (s < 0) return;
      let [x, y] = fxy[s];
      x += poss ? 0.1 : -0.06; x += (bxT - x) * 0.15; y += (byT - y) * 0.22;
      x += Math.sin(t * 1.3 + id) * 0.012; y += Math.cos(t * 1.1 + id * 2) * 0.015;
      x = Math.max(0.03, Math.min(0.97, x)); y = Math.max(0.05, Math.min(0.95, y));
      const [wx, wy] = toWorld(x, y); targets[id] = { x: wx, y: wy, ti };
    });
    T.out.filter(o => o.until > M.min).forEach((o, k) => { targets[o.id] = { x: 0.5 + (ti ? 0.06 + k * 0.03 : -0.06 - k * 0.03), y: -0.06, ti, out: true }; });
  });
  // bancos: quem não está em campo vai/fica na lateral
  Object.keys(LV.rp).forEach(id => { if (!targets[id]) { const r = LV.rp[id]; targets[id] = { x: 0.5 + (r.ti ? 0.12 : -0.12), y: 1.07, ti: r.ti, bench: true }; } });
  Object.entries(targets).forEach(([id, tg]) => {
    let r = LV.rp[id];
    if (!r) r = LV.rp[id] = { x: 0.5 + (tg.ti ? 0.1 : -0.1), y: 1.07, ti: tg.ti };
    const k = tg.bench ? 0.04 : 0.06;
    r.x += (tg.x - r.x) * k; r.y += (tg.y - r.y) * k; r.gk = tg.gk; r.bench = tg.bench; r.out = tg.out;
  });
  // bola: segue o jogador mais perto do alvo da bola
  let bt = { x: bwx, y: bwy };
  if (M.ball.goal) bt = { x: M.ball.t === 0 ? 1.01 : -0.01, y: 0.5 };
  else {
    const T = M.t[M.ball.t]; let best = null, bd = 9;
    T.field.forEach(id => { const r = LV.rp[id]; if (!r) return; const d = Math.hypot(r.x - bwx, r.y - bwy); if (d < bd) { bd = d; best = r; } });
    if (best) bt = { x: best.x + (M.ball.t === 0 ? 0.012 : -0.012), y: best.y + 0.01 };
    LV.near = best ? +Object.keys(LV.rp).find(k => LV.rp[k] === best) : null;
  }
  LV.ball.x += (bt.x - LV.ball.x) * 0.09; LV.ball.y += (bt.y - LV.ball.y) * 0.09;
  // replay do gol: grava as últimas posições e, quando pedido, reproduz em câmera lenta
  if (!LV.replay) {
    if (!LV.recT || ts - LV.recT > 90) { LV.recT = ts; LV.hist = LV.hist || []; const rp = {}; Object.entries(LV.rp).forEach(([id, r]) => { rp[id] = { x: r.x, y: r.y, gk: r.gk, bench: r.bench, out: r.out, ti: r.ti }; }); LV.hist.push({ rp, b: { x: LV.ball.x, y: LV.ball.y } }); if (LV.hist.length > 70) LV.hist.shift(); }
  } else {
    const fr = LV.replay.frames[Math.min(LV.replay.frames.length - 1, Math.floor(LV.replay.i))];
    Object.entries(fr.rp).forEach(([id, r]) => { if (LV.rp[id]) Object.assign(LV.rp[id], r); });
    LV.ball.x = fr.b.x; LV.ball.y = fr.b.y; LV.replay.i += 0.4;
    if (LV.replay.i >= LV.replay.frames.length + 8) LV.replay = null;
  }
  // jogadores
  const rad = Math.max(10, Math.min(16, W / 58));
  const kits = teamKits(M);
  c.textAlign = "center";
  Object.entries(LV.rp).forEach(([id, r]) => {
    const T = M.t[r.ti]; const p = P(+id); if (!p) return;
    const X = fx(r.x), Y = fy(Math.min(1.1, r.y));
    c.globalAlpha = r.bench ? 0.35 : r.out ? 0.55 : 1;
    c.beginPath(); c.ellipse(X, Y + rad * 0.95, rad * 0.95, rad * 0.35, 0, 0, Math.PI * 2); c.fillStyle = "rgba(0,0,0,.35)"; c.fill();
    drawToken(c, X, Y, rad, +id, kits[r.ti], r.gk, M.ball.t === r.ti && LV.near === +id);
    if (!r.bench) { const nm = shortName(p.n), fs = Math.max(9, Math.round(rad * 0.78)); c.font = `700 ${fs}px Archivo, sans-serif`; const tw = c.measureText(nm).width + 8; c.fillStyle = "rgba(0,0,0,.6)"; shRR(c, X - tw / 2, Y + rad + 3, tw, fs + 5, 4); c.fill(); c.fillStyle = "#fff"; c.fillText(nm, X, Y + rad + fs + 3); }
    c.globalAlpha = 1;
  });
  // bola
  { const bx = fx(LV.ball.x), by = fy(LV.ball.y), br = rad * 0.42; c.beginPath(); c.ellipse(bx + 2, by + br, br, br * 0.4, 0, 0, Math.PI * 2); c.fillStyle = "rgba(0,0,0,.4)"; c.fill(); const bg = c.createRadialGradient(bx - br * .4, by - br * .4, 1, bx, by, br); bg.addColorStop(0, "#fff"); bg.addColorStop(1, "#c9ced6"); c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fillStyle = bg; c.fill(); c.strokeStyle = "#222"; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(bx, by, br * 0.38, 0, Math.PI * 2); c.fillStyle = "#222"; c.fill(); }
  // confete
  LV.parts = LV.parts.filter(q => q.life > 0);
  LV.parts.forEach(q => { q.x += q.vx; q.y += q.vy; q.vy += 0.35; q.vx *= 0.99; q.life--; c.fillStyle = q.c; c.globalAlpha = Math.min(1, q.life / 40); c.fillRect(q.x, q.y, q.s, q.s * 0.6); });
  c.globalAlpha = 1;
  // faixa de fase no campo
  if (M.phase === "dob") { c.fillStyle = "rgba(245,197,66,.13)"; c.fillRect(0, SH, W, H); }
  if (M.phase === "mb") { c.fillStyle = "rgba(255,77,97,.10)"; c.fillRect(0, SH, W, H); }
  M.t.forEach((T, ti) => { if (T.dobLeft > 0 && M.phase === "full") { c.fillStyle = T.color; c.globalAlpha = .2; c.fillRect(ti === 0 ? W / 2 : 0, SH, W / 2, H); c.globalAlpha = 1; } });
  if (LV.replay) { c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(0, SH, W, H); c.fillStyle = "#ff4d61"; c.font = `900 ${Math.round(H * 0.07)}px "Big Shoulders Display", sans-serif`; c.textAlign = "left"; c.fillText("● REPLAY", fx(0) + 8, fy(0) + H * 0.09); c.textAlign = "center"; }
  c.restore();
}
/* ---------- uniformes, torcida e mosaico ---------- */
function hex2rgb(h) { const n = parseInt((h || "#888888").slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function cdist(a, b) { const x = hex2rgb(a), y = hex2rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }
// uniforme de cada time em campo: se as camisas forem parecidas, o visitante usa o reserva
function teamKits(M, raw) {
  const base = T => Object.assign({ c1: T.color, c2: "#111111", pat: "liso", num: "#0b0d12" }, T.kit || {});
  const k = M.t.map(base);
  if (raw) return k;
  if (cdist(k[0].c1, k[1].c1) < 90) {
    const alt = M.t[1].kit2 ? Object.assign({ c2: "#111111", pat: "liso", num: "#ffffff" }, M.t[1].kit2) : null;
    if (alt && cdist(k[0].c1, alt.c1) >= 90) k[1] = alt;
    else k[1] = Object.assign({}, k[1], { c1: k[1].c2, c2: k[1].c1, num: cdist(k[1].c2, "#ffffff") < 200 ? "#111111" : "#ffffff" });
  }
  return k;
}
function drawKit(c, X, Y, r, k, gk) {
  c.save();
  c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.closePath();
  c.fillStyle = gk ? "#15171c" : k.c1; c.fill();
  c.clip();
  const tx = !gk && kitTex(k);
  if (tx) { c.drawImage(tx, X - r, Y - r, 2 * r, 2 * r); c.restore(); c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.lineWidth = 2.2; c.strokeStyle = "rgba(255,255,255,.7)"; c.stroke(); return; }
  c.fillStyle = gk ? k.c1 : k.c2;
  if (!gk) {
    if (k.pat === "listras") for (let i = -2; i <= 2; i += 2) c.fillRect(X + i * r * 0.38 - r * 0.16, Y - r, r * 0.32, 2 * r);
    else if (k.pat === "horizontais") for (let i = -2; i <= 2; i += 2) c.fillRect(X - r, Y + i * r * 0.38 - r * 0.16, 2 * r, r * 0.32);
    else if (k.pat === "faixa") { c.beginPath(); c.moveTo(X - r, Y - r * 0.6); c.lineTo(X - r * 0.4, Y - r); c.lineTo(X + r, Y + r * 0.6); c.lineTo(X + r * 0.4, Y + r); c.closePath(); c.fill(); }
    else if (k.pat === "metade") c.fillRect(X, Y - r, r, 2 * r);
    else if (k.pat === "centro") c.fillRect(X - r * 0.22, Y - r, r * 0.44, 2 * r);
    else if (k.pat === "ombros") c.fillRect(X - r, Y - r, 2 * r, r * 0.65);
    else if (k.pat === "v") { c.beginPath(); c.moveTo(X - r, Y - r * 0.5); c.lineTo(X, Y + r * 0.3); c.lineTo(X + r, Y - r * 0.5); c.lineTo(X + r, Y - r * 0.15); c.lineTo(X, Y + r * 0.65); c.lineTo(X - r, Y - r * 0.15); c.closePath(); c.fill(); }
    else if (k.pat === "finas") for (let i = -3; i <= 3; i++) c.fillRect(X + i * r * 0.28 - r * 0.05, Y - r, r * 0.1, 2 * r);
    else if (k.pat === "xadrez") { c.fillRect(X - r, Y - r, r, r); c.fillRect(X, Y, r, r); }
    else if (k.pat === "gola") { c.beginPath(); c.arc(X, Y - r * 0.9, r * 0.55, 0, Math.PI); c.fill(); }
  } else { c.fillRect(X - r, Y - r * 0.25, 2 * r, r * 0.5); }
  c.restore();
  c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.lineWidth = 2.2; c.strokeStyle = gk ? k.c1 : "rgba(255,255,255,.7)"; c.stroke();
}
// token do jogador: foto oficial dentro do anel com a camisa do time
function photoImg(id) {
  LV.ph = LV.ph || {}; const ex = LV.ph[id]; if (ex) return ex.ok ? ex : null;
  const f = typeof photoURL === "function" ? photoURL(id) : null; const o = LV.ph[id] = { ok: false };
  if (!f) return null; const im = new Image(); im.referrerPolicy = "no-referrer"; im.onload = () => { o.ok = true; }; im.src = f.u; o.im = im; o.crop = f.crop; return null;
}
function drawToken(c, X, Y, r, id, k, gk, hasBall) {
  const ph = hid() ? null : photoImg(id);
  if (!ph) { drawKit(c, X, Y, r, k, gk); const p = P(id); c.fillStyle = gk ? k.c1 : k.num; c.font = `800 ${Math.round(r * 1.05)}px "Big Shoulders Display", sans-serif`; c.textAlign = "center"; c.strokeStyle = "rgba(0,0,0,.55)"; c.lineWidth = 2.5; const tx = hid() ? (gk ? "G" : "") : String(p.o); c.strokeText(tx, X, Y + r * 0.38); c.fillText(tx, X, Y + r * 0.38); }
  else {
    drawKit(c, X, Y, r, k, gk);
    const im = ph.im, nw = im.naturalWidth, nh = im.naturalHeight; let sx = 0, sy = 0, sw = nw, sh = nh;
    if (ph.crop) { sx = (ph.crop.cx - ph.crop.hw) * nw; sw = 2 * ph.crop.hw * nw; sh = Math.min(nh * ph.crop.yb, sw); }
    else { sh = Math.min(nh, nw); sw = sh; sx = (nw - sw) / 2; sy = nh * 0.04; if (sy + sh > nh) sy = nh - sh; }
    const ri = r * 0.8; c.save(); c.beginPath(); c.arc(X, Y, ri, 0, Math.PI * 2); c.clip(); c.fillStyle = "#1b2130"; c.fillRect(X - ri, Y - ri, 2 * ri, 2 * ri);
    try { c.drawImage(im, sx, sy, sw, sh, X - ri, Y - ri, 2 * ri, 2 * ri); } catch (e) { }
    c.restore();
  }
  if (hasBall) { c.beginPath(); c.arc(X, Y, r + 3.5, 0, Math.PI * 2); c.strokeStyle = "rgba(245,197,66,.9)"; c.lineWidth = 2; c.stroke(); }
}
function mosaicFor(M, ti) {
  LV.mos = LV.mos || {};
  const T = M.t[ti]; const key = JSON.stringify(T.crest || {}) + ti;
  const ex = LV.mos[ti];
  if (ex && ex.key === key) return ex.ready ? ex : null;
  const o = LV.mos[ti] = { key, ready: false, cols: 26, rows: 10 };
  const svg = crestSVG(T.crest || {}, 60);
  const img = new Image();
  img.onload = () => {
    try {
      const cv = document.createElement("canvas"); cv.width = o.cols; cv.height = o.rows;
      const x = cv.getContext("2d");
      const h = o.rows, w = Math.round(h / 1.2);
      x.drawImage(img, Math.round((o.cols - w) / 2), 0, w, h);
      o.data = x.getImageData(0, 0, o.cols, o.rows).data; o.ready = true;
    } catch (e) { }
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
  return null;
}
function drawStands(c, M, W, HT, SH, t) {
  const kits = teamKits(M, true);
  [0, 1].forEach(ti => {
    const y0 = ti === 0 ? 0 : HT - SH;
    // concreto da arquibancada
    const g = c.createLinearGradient(0, y0, 0, y0 + SH);
    g.addColorStop(0, ti === 0 ? "#1a1f29" : "#232a36"); g.addColorStop(1, ti === 0 ? "#232a36" : "#1a1f29");
    c.fillStyle = g; c.fillRect(0, y0, W, SH);
    const k = kits[ti], CR = M.t[ti].crest || {}, sty = CR.tor || "mosaico", A1 = CR.t1 || k.c1, A2 = CR.t2 || k.c2 || "#111111", mos = sty === "mosaico" ? mosaicFor(M, ti) : null;
    const cell = Math.max(4, Math.floor(SH / 11));
    const cols = Math.floor(W / cell), rows = Math.floor((SH - 6) / cell);
    const goalAt = (LV.goalAt || {})[ti] || -99, cheer = t - goalAt < 2.6;
    const mx0 = Math.floor(cols / 2 - 13), my0 = Math.floor((rows - 10) / 2);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const seed = (q * 73 + r * 151 + ti * 977) % 997;
      let col;
      const mq = q - mx0, mr = r - my0;
      if (mos && mq >= 0 && mq < mos.cols && mr >= 0 && mr < mos.rows) {
        const i4 = (mr * mos.cols + mq) * 4;
        col = mos.data[i4 + 3] > 60 ? `rgb(${mos.data[i4]},${mos.data[i4 + 1]},${mos.data[i4 + 2]})` : (seed % 2 ? k.c1 : k.c2);
      } else if (sty === "listras") col = seed % 13 === 0 ? "#3a4252" : Math.floor(q / 3) % 2 ? A2 : A1;
      else if (sty === "xadrez") col = seed % 13 === 0 ? "#3a4252" : (Math.floor(q / 2) + Math.floor(r / 2)) % 2 ? A2 : A1;
      else if (sty === "ondas") col = r < rows / 2 + Math.sin(q / 3 - t * 2.2) * rows * 0.3 ? A1 : A2;
      else col = seed % 9 === 0 ? "#3a4252" : seed % 3 === 0 ? A2 : A1;
      const jump = cheer ? Math.abs(Math.sin(t * 9 + seed)) * cell * 0.5 : Math.sin(t * 2 + seed) * 0.6;
      c.fillStyle = col;
      c.fillRect(q * cell + 1, y0 + 3 + r * cell - (ti === 0 ? jump : -jump * 0) - (ti === 1 ? jump : 0), cell - 1.5, cell - 1.5);
    }
    if (sty === "bandeiras") for (let f = 0; f < 7; f++) { // bandeiras tremulando
      const px = (f + 0.5) * W / 7 + ((f * 37) % 23) - 11, top = y0 + 2, ph = t * 4 + f;
      c.fillStyle = "#d7dbe3"; c.fillRect(px, top, 1.5, SH - 8);
      for (let s2 = 0; s2 < 12; s2++) { const w2 = 2.2, xx = px + 1.5 + s2 * w2, yy = top + Math.sin(ph + s2 * 0.5) * 2.2; c.fillStyle = s2 % 4 < 2 ? A1 : A2; c.fillRect(xx, yy, w2 + 0.3, Math.min(16, SH * 0.45)); }
    }
    if (sty === "sinalizadores") for (let f = 0; f < 6; f++) { // sinalizadores com fumaça nas cores do time
      const px = (f + 0.5) * W / 6 + ((f * 53) % 31) - 15, py = y0 + SH * (0.35 + ((f * 7) % 4) * 0.12), fl = 0.6 + Math.abs(Math.sin(t * 13 + f * 3)) * 0.4;
      for (let s2 = 0; s2 < 5; s2++) { const a = ((t * 0.6 + s2 * 0.2 + f * 0.13) % 1); c.globalAlpha = 0.28 * (1 - a); c.fillStyle = s2 % 2 ? A1 : A2; c.beginPath(); c.arc(px + Math.sin(a * 6 + f) * 6, py - a * SH * 0.8, 4 + a * 12, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = `rgba(255,${Math.round(80 + fl * 90)},40,${fl})`; c.beginPath(); c.arc(px, py, 3.2 * fl + 1.5, 0, Math.PI * 2); c.fill();
    }
    // faixa com o nome do time
    c.fillStyle = "rgba(0,0,0,.55)"; const by = ti === 0 ? y0 + SH - 14 : y0; c.fillRect(0, by, W, 14);
    c.fillStyle = k.c1; c.font = `800 11px "Big Shoulders Display", sans-serif`; c.textAlign = "center";
    const fx = (CR.fx || M.t[ti].name).toUpperCase(); c.fillStyle = A1;
    c.fillText(`${fx} · ${fx} · ${fx}`, W / 2, by + 11);
  });
}
function shortName(n) { const s = n.replace(/'/g, "").split(" "); const w = s.length > 1 && s[0].length <= 3 ? s[1] : s[0]; return w.length > 9 ? w.slice(0, 8) + "." : w; }

(window.claude && window.claude.hot && window.claude.hot.ready) ? window.claude.hot.ready(boot) : boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
/* ==== KLV2: caixa de cartas, cartas em relevo, pênalti e shootout de habilidade ==== */
function kcIcon(k) {
  const P0 = {
    DOB: `<text x="50" y="66" text-anchor="middle" font-family="'Big Shoulders Display',Impact,sans-serif" font-weight="900" font-size="54">x2</text>`,
    SUS: `<path d="M30 16h40v8c0 10-12 18-12 26s12 16 12 26v8H30v-8c0-10 12-18 12-26S30 34 30 24z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><path d="M38 76c4-8 8-10 12-10s8 2 12 10z"/><path d="M40 30h20c-2 6-6 10-10 12-4-2-8-6-10-12z"/>`,
    SO: `<path d="M56 8L24 54h20l-8 38 34-50H50z"/>`,
    STAR: `<path d="M50 8l12 26 28 3-21 19 6 28-25-15-25 15 6-28-21-19 28-3z"/>`,
    PEN: `<path d="M12 22h76v8H20v40h-8z M80 30h8v40h-8z" /><path d="M20 30h60" stroke="currentColor" stroke-width="2" opacity=".5"/><g opacity=".55" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M28 30v40M40 30v40M52 30v40M64 30v40M20 42h60M20 54h60"/></g><circle cx="50" cy="84" r="9"/>`,
    REV: `<path d="M18 38h48l-10-12 8-6 22 22-22 22-8-6 10-12H18z"/><path d="M82 66H34l10 12-8 6-22-22 22-22 8 6-10 12h48z" opacity=".85"/>`,
    CUR: `<path d="M14 40l18 14 18-30 18 30 18-14-8 38H22z"/><circle cx="14" cy="36" r="6"/><circle cx="50" cy="18" r="6"/><circle cx="86" cy="36" r="6"/><rect x="22" y="82" width="56" height="8" rx="2"/>`
  };
  return P0[k] || P0.CUR;
}
function kcardHTML(k, o) {
  o = o || {}; const id = "kc" + (++KC_N), cd = CARDS[k] || { name: "?" };
  const gold = `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".35" stop-color="#e6b94a"/><stop offset=".6" stop-color="#9c6b14"/><stop offset="1" stop-color="#f7d777"/></linearGradient>
    <filter id="${id}e" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/><feSpecularLighting in="b" surfaceScale="4" specularConstant=".9" specularExponent="18" lighting-color="#fff6d0" result="s"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feOffset in="SourceAlpha" dx="1.2" dy="1.6" result="o"/><feFlood flood-color="#000" flood-opacity=".75"/><feComposite in2="o" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="s2"/></feMerge></filter></defs>`;
  const front = `<div class="kc-face kc-front"><div class="kc-frame"></div><div class="kc-brand">${CROWN}<span>KINGS LEAGUE</span></div>
    <svg class="kc-ico" viewBox="0 0 100 100" aria-hidden="true">${gold}<g fill="url(#${id}g)" color="url(#${id}g)" stroke="none" filter="url(#${id}e)" style="color:#e6b94a">${kcIcon(k)}</g></svg>
    <div class="kc-name">${esc(cd.name)}</div><div class="kc-desc">${esc(KC_SHORT[k] || "")}</div><i class="kc-foil"></i></div>`;
  const back = `<div class="kc-face kc-back"><div class="kc-pat"></div><div class="kc-medal">${CROWN}</div><div class="kc-bt">CARTA<br>SECRETA</div><i class="kc-foil"></i></div>`;
  return `<div class="kc ${o.cls || ""} ${o.flip ? "flipped" : ""} ${o.used ? "used" : ""}" style="${o.w ? `--kw:${o.w}px;` : ""}${o.c ? `--tc:${o.c};` : ""}" ${o.attr || ""}><div class="kc-in">${front}${back}</div>${o.tag ? `<span class="kc-tag">${o.tag}</span>` : ""}</div>`;
}
// a carta reage à inclinação do mouse (brilho do foil)
document.addEventListener("pointermove", e => { const c = e.target.closest && e.target.closest(".kc.tilt"); if (!c) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.setProperty("--rx", (-y * 14) + "deg"); c.style.setProperty("--ry", (x * 18) + "deg"); c.style.setProperty("--fx", (x * 100 + 50) + "%"); });
document.addEventListener("pointerleave", e => { const c = e.target.closest && e.target.closest(".kc.tilt"); if (c) { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); } }, true);

/* ---------- modal das escolhas grandes (caixa, pênalti, shootout) ---------- */
function kmod() { let m = document.getElementById("kmod"); if (!m) { m = document.createElement("div"); m.id = "kmod"; m.className = "kmod"; const lb = document.querySelector("#live"); (lb || document.body).appendChild(m); } return m; }
function kmodClose() { const m = document.getElementById("kmod"); if (m) { m.classList.remove("on"); m.innerHTML = ""; m.dataset.k = ""; } }
function photoURL(id) {
  const key = "p" + id; if (typeof PHOTOS !== "undefined" && PHOTOS[key]) return { u: PHOTOS[key] };
  const def = typeof FOTOS_PADRAO !== "undefined" ? FOTOS_PADRAO[key] : null; if (!def) return null;
  const cr = String(def).split("|"); if (cr.length === 4) return { u: FOTOS_BASE + cr[0], crop: { cx: +cr[1], hw: +cr[2], yb: +cr[3] } };
  return { u: FOTOS_BASE + def };
}
function faceHTML(id, cls) { // rosto redondo do jogador (foto oficial; sem foto: iniciais)
  const p = P(id); if (!p) return "";
  const f = photoURL(id), ini = esc(shortName(p.n).slice(0, 2).toUpperCase());
  if (!f) return `<span class="face ${cls || ""}"><b>${ini}</b></span>`;
  if (f.crop) { const ar = (2 * f.crop.hw * 472) / (f.crop.yb * 300); return `<span class="face ${cls || ""}"><b>${ini}</b><span class="fcw" style="aspect-ratio:${ar.toFixed(3)}"><img src="${esc(f.u)}" referrerpolicy="no-referrer" loading="lazy" alt="" onerror="this.remove()" style="width:${(100 / (2 * f.crop.hw)).toFixed(1)}%;left:${(-(f.crop.cx - f.crop.hw) / (2 * f.crop.hw) * 100).toFixed(1)}%"></span></span>`; }
  return `<span class="face ${cls || ""}"><b>${ini}</b><img src="${esc(f.u)}" referrerpolicy="no-referrer" loading="lazy" alt="" onerror="this.remove()"></span>`;
}

/* ---------- CAIXA: cada técnico tira uma carta às cegas antes do apito ---------- */
function boxUI(M) {
  const p = M.pending, mine = myTeams(M), need = chooser(M), mod = kmod();
  const myNeed = need.filter(n => mine.includes(n.team));
  const localTwo = NET.mode === "local" && mine.length > 1;
  const cur = myNeed[0];
  const gate = cur && localTwo && UI.gate !== "box" + cur.team;
  const owner = {}; [0, 1].forEach(ti => p.picks[ti].forEach(i => owner[i] = ti));
  const revealTi = mine.filter(ti => p.picks[ti].length && !(localTwo && UI.kboxHide && UI.kboxHide[ti]));
  const sig = JSON.stringify([M.fid, p.picks, need, UI.gate, revealTi, UI.kboxHide]);
  if (mod.dataset.k === "box" && mod.dataset.sig === sig) return;
  mod.dataset.k = "box"; mod.dataset.sig = sig; mod.classList.add("on");
  const teamTag = ti => { const T = M.t[ti], done = p.picks[ti].length >= p.need[ti]; return `<div class="kbt ${done ? "done" : ""}" style="--c:${T.color}"><span class="bcrest">${crestSVG(S && S.managers[T.mi] ? tcrest(S.managers[T.mi]) : null, 30)}</span><b>${esc(T.name)}</b><small>${done ? "já tirou a carta" : T.cpu ? "o robô vai tirar" : "escolhendo…"}</small></div>`; };
  const showRev = !gate && revealTi.length ? revealTi[revealTi.length - 1] : -1;
  if (showRev >= 0) { LV.revSeen = LV.revSeen && LV.revSeen.fid === M.fid ? LV.revSeen : { fid: M.fid, t: {} }; LV.revSeen.t[showRev] = 1; }
  const cards = p.box.map((k, i) => {
    const ow = owner[i], can = cur && !gate && ow == null;
    return `<button class="kslot ${ow != null ? "taken" : ""}" style="--i:${i};--c:${ow != null ? M.t[ow].color : "transparent"}" data-a="kdraw" data-v="${i}" data-ti="${cur ? cur.team : -1}" ${can ? "" : "disabled"} aria-label="Carta ${i + 1}">${kcardHTML(k, { w: 84, flip: true, cls: "mini" })}${ow != null ? `<span class="kown">${esc(shortName(M.t[ow].name))}</span>` : ""}</button>`;
  }).join("");
  let foot = "";
  if (gate) foot = `<div class="kgate"><b>Vez de ${esc(M.t[cur.team].name)} tirar a carta.</b> <span class="muted">Só o técnico dele olha!</span><button class="btn gold" data-a="lgate" data-k="box${cur.team}">Sou eu, mostrar a caixa</button></div>`;
  else if (cur) foot = `<div class="khint">Toque numa carta para tirar da caixa. <b>Você só vê qual é depois de escolher</b>, e o rival nunca vê a sua.</div>`;
  else if (!mine.length) foot = `<div class="khint">Os técnicos estão tirando as cartas secretas da caixa…</div>`;
  else foot = `<div class="khint">Esperando o rival tirar a carta dele… <span id="pcount" class="num"></span></div>`;
  let rev = "";
  if (showRev >= 0) {
    const T = M.t[showRev], ks = p.picks[showRev].map(i => p.box[i]);
    rev = `<div class="krev"><div class="krl">SUA CARTA SECRETA${ks.length > 1 ? "S" : ""} · ${esc(T.name)}</div><div class="krc">${ks.map((k, j) => kcardHTML(k, { w: 170, cls: "tilt reveal", attr: `style="--d:${j * 0.25}s"` })).join("")}</div>
      <div class="muted" style="font-size:13px">${esc(CARDS[ks[0]].desc)}</div><div class="muted" style="font-size:12px">Pode usar entre 5' e 17' ou entre 23' e 36'. O rival só vê o verso.</div>
      ${localTwo ? `<button class="btn sm" data-a="kboxhide" data-ti="${showRev}">Esconder e passar o aparelho</button>` : ""}</div>`;
  }
  mod.innerHTML = `<div class="kbox-wrap"><div class="kbox-h"><div class="kcrown">${CROWN}</div><div><h2>A caixa das cartas secretas</h2><p>Antes do apito, cada técnico tira uma carta às cegas, como na Kings League.</p></div><span class="kclock num" id="pcount"></span></div>
    <div class="kbts">${teamTag(0)}<span class="kvs">VS</span>${teamTag(1)}</div>
    ${rev || `<div class="kcase"><div class="kcase-lid"></div><div class="kcase-in">${cards}</div><div class="kcase-front"><span>${CROWN} KINGS LEAGUE</span></div></div>`}
    ${rev ? "" : foot}</div>`;
  tickClocks();
}

/* ---------- PÊNALTI: canto + força (batedor) contra lado + tempo do pulo (goleiro) ---------- */
const ZN = ["↖", "↑", "↗", "↙", "↓", "↘"], DV = ["⟵", "•", "⟶"];
function penHist(M, p, side) { // o que já se viu nesta partida (para "ler" o adversário)
  const L = M.penLog || [];
  if (side === "shooter") return L.filter(x => x.pid === (p.shooter || "pres:" + p.team));
  return L.filter(x => x.gk === M.t[1 - p.team].tac.gk);
}
function penSkill(M, p) { const T = M.t[p.team], sh = p.shooter ? P(p.shooter) : null; return p.pres ? (T.presPen || 55) : sh ? (sh.pk != null ? sh.pk : sh.at) : 60; }
function penUI(M, n) {
  const p = M.pending, mod = kmod(), ti = n.team, T = M.t[p.team], O = M.t[1 - p.team];
  const key = `${M.fid}|${M.seq}|pen|${n.f}|${ti}`;
  if (!LV.pk || LV.pk.key !== key) LV.pk = { key, zone: null, dive: null, step: 0 };
  const st = LV.pk;
  const sig = key + "|" + st.zone + "|" + st.dive + "|" + st.step;
  if (mod.dataset.k === "pen" && mod.dataset.sig === sig) return;
  mod.dataset.k = "pen"; mod.dataset.sig = sig; mod.classList.add("on");
  const shN = p.pres ? T.pres : P(p.shooter).n, gkId = O.tac.gk, gkN = P(gkId) ? P(gkId).n : "goleiro";
  const head = `<div class="kpen-h" style="--c:${T.color}"><div class="kpl">${p.shooter ? faceHTML(p.shooter, "lg") : `<span class="face lg"><b>👔</b></span>`}<div><small>${p.pres ? "PÊNALTI DO PRESIDENTE" : p.rev != null ? "PÊNALTI REVERSO" : "PÊNALTI"}</small><b>${esc(shN)}</b><span>${esc(T.name)}</span></div></div><span class="kvs">x</span><div class="kpl r">${gkId != null ? faceHTML(gkId, "lg") : ""}<div><small>GOLEIRO</small><b>${esc(gkN)}</b><span>${esc(O.name)}</span></div></div></div>`;
  let body = "";
  if (n.f === "shot") {
    const H = penHist(M, p, "gk"), sk = penSkill(M, p);
    const read = H.length ? `<div class="kread"><b>Leitura do goleiro</b> ${H.slice(-5).map(x => `<span class="rd ${x.res}">${x.wait ? "esperou" : "pulou " + DV[x.dive]}</span>`).join("")}</div>` : `<div class="kread"><b>Leitura do goleiro</b> <span class="muted">ainda não pegou pênalti nesta partida</span></div>`;
    if (st.step === 0) body = `${read}<p class="kstep"><b>1.</b> Escolha o canto</p><div class="kgoal">${[0, 1, 2, 3, 4, 5].map(z => `<button class="kz ${st.zone === z ? "on" : ""}" data-a="kpz" data-v="${z}">${ZN[z]}</button>`).join("")}<i class="kgk"></i></div>
      <p class="muted kfine">Cantos de cima: o goleiro quase não alcança, mas com força demais a bola vai por cima.</p>`;
    else body = `${read}<p class="kstep"><b>2.</b> Pare a barra de força <span class="muted">(toque em qualquer lugar ou espaço)</span></p>
      <div class="kpow" id="kpow" data-a="kpstop"><i class="zw" style="left:0;width:40%"></i><i class="zg" style="left:62%;width:26%"></i><i class="zr" style="left:94%;width:6%"></i><b id="kpowc" style="left:0%"></b><span style="left:20%">fraca</span><span style="left:75%">no ponto</span><span style="left:97%">fora</span></div>
      <div class="row" style="justify-content:space-between"><span class="muted kfine">Canto: <b>${ZN[st.zone]}</b> · pontaria do batedor ${sk} (quanto maior, mais devagar a barra)</span><button class="btn sm ghost" data-a="kpback">Trocar canto</button></div>`;
  } else {
    const H = penHist(M, p, "shooter");
    const read = H.length ? `<div class="kread"><b>Histórico do batedor</b> ${H.slice(-5).map(x => `<span class="rd ${x.res}">${ZN[x.zone]} ${x.pow > 88 ? "forte" : x.pow < 40 ? "fraca" : ""}</span>`).join("")}</div>` : `<div class="kread"><b>Histórico do batedor</b> <span class="muted">primeira cobrança dele no jogo</span></div>`;
    body = `${read}<p class="kstep"><b>1.</b> Para que lado?</p><div class="kgoal dive">${[0, 1, 2].map(d => `<button class="kd ${st.dive === d ? "on" : ""}" data-a="kdv" data-v="${d}">${["Esquerda", "Meio", "Direita"][d]}</button>`).join("")}</div>
      <p class="kstep"><b>2.</b> Quando pular?</p><div class="row kwait"><button class="btn big gold" data-a="kdgo" data-v="0" ${st.dive == null ? "disabled" : ""}>Pular antes<small>adivinha o canto: pega até os altos, mas se errar o lado não tem volta</small></button><button class="btn big" data-a="kdgo" data-v="1" ${st.dive == null ? "disabled" : ""}>Esperar a batida<small>lê o chute: pega os fracos e o do meio, mas não chega nos cantos fortes</small></button></div>`;
  }
  mod.innerHTML = `<div class="kpen">${head}${body}<div class="kfoot">Tempo <span id="pcount" class="num"></span> · se acabar, o jogo escolhe por você.</div></div>`;
  tickClocks();
  if (n.f === "shot" && st.step === 1) penBar(M, p, sk => sk);
}
function penBar(M, p) {
  const sk = penSkill(M, p), per = Math.max(0.55, Math.min(1.6, 0.75 + (sk - 70) * 0.025)); // segundos para ir e voltar... maior pontaria = mais lento
  const t0 = performance.now(); LV.pk.t0 = t0; LV.pk.per = per;
  const loop = ts => { const c = document.getElementById("kpowc"); if (!c || !LV.pk || LV.pk.sent) return; const ph = ((ts - t0) / 1000 / per) % 2, v = ph < 1 ? ph : 2 - ph; LV.pk.v = Math.round(v * 100); c.style.left = (v * 100) + "%"; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
function penSend(ti, f, v) { LV.pk.sent = true; act({ t: "m", a: { t: "mchoice", f, v, ti }, mi: liveMi(ti) }); kmodClose(); }

/* ---------- SHOOTOUT: 5 segundos ao vivo ---------- */
function soUI(M, n) {
  const p = M.pending, mod = kmod(), ti = n.team, T = M.t[p.team], O = M.t[1 - p.team];
  const key = `${M.fid}|${M.seq}|so|${n.f}|${ti}`;
  if (!LV.so || LV.so.key !== key) LV.so = { key, f: n.f, ti, acts: [], run: false, t0: 0, done: false };
  if (mod.dataset.k === "so" && mod.dataset.sig === key) return;
  mod.dataset.k = "so"; mod.dataset.sig = key; mod.classList.add("on");
  const att = n.f === "att", gkId = O.tac.gk;
  const btns = att ? `<div class="sob"><button class="sbt" data-a="soact" data-v="dl">◀ Driblar</button><button class="sbt" data-a="soact" data-v="dr">Driblar ▶</button></div>
      <div class="sob"><button class="sbt sh" data-a="soact" data-v="sl">Chutar ◀</button><button class="sbt cav" data-a="soact" data-v="cav">Cavadinha</button><button class="sbt sh" data-a="soact" data-v="sr">Chutar ▶</button></div>`
    : `<div class="sob"><button class="sbt" data-a="soact" data-v="l">◀ Fechar</button><button class="sbt sh" data-a="soact" data-v="out">Sair do gol</button><button class="sbt" data-a="soact" data-v="r">Fechar ▶</button></div>`;
  mod.innerHTML = `<div class="kso"><div class="kpen-h" style="--c:${T.color}"><div class="kpl">${faceHTML(p.shooter, "lg")}<div><small>SHOOTOUT${p.tb ? ` · ${M.so[0]}-${M.so[1]}` : ""}</small><b>${esc(P(p.shooter).n)}</b><span>${esc(T.name)}</span></div></div><span class="kvs">x</span><div class="kpl r">${gkId != null ? faceHTML(gkId, "lg") : ""}<div><small>GOLEIRO</small><b>${esc(P(gkId) ? P(gkId).n : "goleiro")}</b><span>${esc(O.name)}</span></div></div></div>
    <p class="kstep">${att ? "Você sai do meio-campo com a bola. <b>Drible</b> quando o goleiro chegar perto, <b>chute</b> no canto quando estiver na cara do gol, ou dê uma <b>cavadinha</b> se ele sair." : "Você é o goleiro. <b>Sair do gol</b> fecha o ângulo e pode roubar a bola, mas abre a cavadinha e o drible. <b>Fechar</b> um lado cobre aquele canto."} O rival faz a jogada dele ao mesmo tempo, sem ver a sua.</p>
    <div class="socv"><canvas id="socv" width="420" height="300"></canvas><div class="sotime"><i id="sobar"></i></div><div class="sogo" id="sogo"><button class="btn gold big" data-a="sostart">COMEÇAR · 5 segundos</button></div></div>
    ${btns}<div class="kfoot">Teclado: ${att ? "← → driblar · A / D chutar · W cavadinha" : "↑ sair · ← → fechar"} · Tempo pra começar <span id="pcount" class="num"></span></div></div>`;
  tickClocks(); soDraw(0);
}
function soDraw(t, merged) {
  const cv = document.getElementById("socv"); if (!cv) return; const c = cv.getContext("2d"), W = cv.width, H = cv.height;
  const st = LV.so, M = LIVE;
  let tr;
  if (merged) tr = merged;
  else {
    const mine = st.acts, ghost = st.f === "att" ? [] : [];
    tr = st.f === "att" ? soTrack(mine, ghost, t) : soTrack([], mine, t);
  }
  const fr = tr.fr[tr.fr.length - 1] || { ax: 0, ay: 1, kx: 0, ky: 0.03 };
  // gramado em perspectiva de cima
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#17181b" : "#101113"; c.fillRect(0, i * H / 8, W, H / 8 + 1); }
  const X = x => W / 2 + x * W * 0.62, Y = y => 26 + y * (H - 40);
  c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2;
  c.strokeRect(X(-0.75), Y(0), X(0.75) - X(-0.75), H); c.strokeRect(X(-0.45), Y(0), X(0.45) - X(-0.45), Y(0.26) - Y(0));
  c.beginPath(); c.arc(W / 2, Y(1) + 14, 46, Math.PI, 0); c.stroke();
  // gol
  c.fillStyle = "rgba(255,255,255,.15)"; c.fillRect(X(-0.3), 4, X(0.3) - X(-0.3), Y(0) - 4); c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.moveTo(X(-0.3), Y(0)); c.lineTo(X(-0.3), 6); c.lineTo(X(0.3), 6); c.lineTo(X(0.3), Y(0)); c.stroke();
  const kits = teamKits(M), p = M.pending || {}, at = p.team != null ? p.team : (LV.soRes ? LV.soRes.team : 0);
  // rastro
  c.strokeStyle = "rgba(255,255,255,.25)"; c.setLineDash([4, 5]); c.beginPath(); tr.fr.forEach((q, i) => i ? c.lineTo(X(q.ax), Y(q.ay)) : c.moveTo(X(q.ax), Y(q.ay))); c.stroke(); c.setLineDash([]);
  // goleiro
  const gkGhost = !merged && st && st.f === "att";
  const gkId = M.t[1 - at].tac.gk, atId = merged && LV.soRes ? LV.soRes.pid : p.shooter;
  c.globalAlpha = gkGhost ? 0.45 : 1; if (gkId != null && !gkGhost) drawToken(c, X(fr.kx), Y(fr.ky) + 8, 15, gkId, kits[1 - at], true); else drawKit(c, X(fr.kx), Y(fr.ky) + 8, 15, kits[1 - at], true); c.globalAlpha = 1;
  if (gkGhost) { c.fillStyle = "#fff"; c.font = "800 13px Archivo"; c.textAlign = "center"; c.fillText("?", X(fr.kx), Y(fr.ky) + 13); }
  // atacante
  const atGhost = !merged && st && st.f === "gk";
  c.globalAlpha = atGhost ? 0.5 : 1; if (atId != null) drawToken(c, X(fr.ax), Y(fr.ay), 15, atId, kits[at], false); else drawKit(c, X(fr.ax), Y(fr.ay), 15, kits[at], false); c.globalAlpha = 1;
  // bola
  let bx = fr.ax + 0.02, by = fr.ay - 0.035;
  if (tr.shot && merged && t >= tr.shot.t) { const k = Math.min(1, Math.max(0, (t - tr.shot.t) / 0.45)); const tx = tr.shot.a === "sl" ? -0.24 : tr.shot.a === "sr" ? 0.24 : 0, ty = LV.soRes && !LV.soRes.ok ? (tr.shot.a === "cav" ? fr.ky : Math.max(fr.ky, 0.02)) : -0.03; bx = tr.shot.ax + (tx - tr.shot.ax) * k; by = tr.shot.ay + (ty - tr.shot.ay) * k; if (tr.shot.a === "cav") by -= Math.sin(k * Math.PI) * 0.0; }
  const lift = tr.shot && tr.shot.a === "cav" && merged ? Math.sin(Math.min(1, Math.max(0, (t - tr.shot.t) / 0.45)) * Math.PI) * 10 : 0;
  c.beginPath(); c.arc(X(bx), Y(by) - lift, 5 + lift * 0.25, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#111"; c.lineWidth = 1.5; c.stroke();
  // relógio
  c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(W - 70, H - 34, 62, 26); c.fillStyle = t > 4 ? "#ff4d61" : "#fff"; c.font = "900 20px 'Big Shoulders Display',sans-serif"; c.textAlign = "center"; c.fillText((Math.max(0, 5 - t)).toFixed(1), W - 39, H - 14);
}
function soStart() {
  const st = LV.so; if (!st || st.run || st.done) return;
  st.run = true; st.t0 = performance.now(); const g = document.getElementById("sogo"); if (g) g.style.display = "none";
  const loop = ts => {
    if (!LV.so || LV.so !== st || st.done) return;
    const t = (ts - st.t0) / 1000; soDraw(Math.min(5, t)); const b = document.getElementById("sobar"); if (b) b.style.width = Math.max(0, 100 - t * 20) + "%";
    const shot = st.f === "att" && st.acts.some(e => ["sl", "sr", "cav"].includes(e.a));
    if (t >= 5 || (shot && t > st.acts[st.acts.length - 1].t + 0.6)) { st.done = true; soDraw(Math.min(5, t)); setTimeout(() => { act({ t: "m", a: { t: "mchoice", f: st.f, v: st.acts, ti: st.ti }, mi: liveMi(st.ti) }); kmodClose(); }, 350); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function soAct(a) {
  const st = LV.so; if (!st || st.done) return; if (!st.run) soStart();
  const t = Math.round(Math.max(0.05, (performance.now() - st.t0) / 1000) * 100) / 100;
  if (st.f === "att" && st.acts.some(e => ["sl", "sr", "cav"].includes(e.a))) return;
  st.acts.push({ t, a }); try { if (navigator.vibrate) navigator.vibrate(25); } catch (_) { }
  document.querySelectorAll(`.sbt[data-v="${a}"]`).forEach(b => { b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); });
}
document.addEventListener("keydown", e => {
  const m = document.getElementById("kmod"); if (!m || !m.classList.contains("on")) return;
  if (m.dataset.k === "so" && LV.so) {
    const map = LV.so.f === "att" ? { ArrowLeft: "dl", ArrowRight: "dr", a: "sl", A: "sl", d: "sr", D: "sr", w: "cav", W: "cav", ArrowUp: "cav" } : { ArrowUp: "out", ArrowLeft: "l", ArrowRight: "r" };
    if (map[e.key]) { e.preventDefault(); soAct(map[e.key]); } else if (e.key === " " || e.key === "Enter") { e.preventDefault(); soStart(); }
  }
  if (m.dataset.k === "pen" && LV.pk && (e.key === " " || e.key === "Enter") && document.getElementById("kpowc")) { e.preventDefault(); kpStop(); }
});
function kpStop() { const M = LIVE, p = M && M.pending; if (!p || !LV.pk || LV.pk.sent || LV.pk.zone == null) return; const ti = p.team; const v = LV.pk.v == null ? 50 : LV.pk.v; const c = document.getElementById("kpowc"); if (c) c.classList.add("stop"); setTimeout(() => penSend(ti, "shot", LV.pk.zone * 1000 + v), 260); LV.pk.sent = true; }
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
  if (a === "kdraw") { const ti = +b.dataset.ti; if (ti < 0) return; b.classList.add("pull"); UI.kboxHide = UI.kboxHide || {}; delete UI.kboxHide[ti]; setTimeout(() => act({ t: "m", a: { t: "mchoice", f: "draw", v: +b.dataset.v, ti }, mi: liveMi(ti) }), 380); }
  else if (a === "kboxhide") { UI.kboxHide = UI.kboxHide || {}; UI.kboxHide[+b.dataset.ti] = 1; UI.gate = null; renderPrompt(true); }
  else if (a === "krevok") { if (LV.postRev) LV.postRev.until = 0; kmodClose(); renderPrompt(true); }
  else if (a === "kpz") { LV.pk.zone = +b.dataset.v; LV.pk.step = 1; renderPrompt(true); }
  else if (a === "kpback") { LV.pk.step = 0; renderPrompt(true); }
  else if (a === "kpstop") kpStop();
  else if (a === "kdv") { LV.pk.dive = +b.dataset.v; renderPrompt(true); }
  else if (a === "kdgo") { const p = LIVE.pending; if (LV.pk.dive == null) return; penSend(1 - p.team, "dive", LV.pk.dive * 10 + +b.dataset.v); }
  else if (a === "sostart") soStart();
  else if (a === "soact") soAct(b.dataset.v);
});
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("#kpow")) { e.preventDefault(); kpStop(); } });

// placar estilo transmissão da Kings (canto do campo) + barra de pressão
const _renderLive0 = renderLive;
renderLive = function (force) {
  _renderLive0(force);
  const M = LIVE; if (!M || !M.status || M.status === "none" || UI.hideLive) return;
  const pw = document.querySelector("#live .pitchwrap"); if (!pw) return;
  let bug = document.getElementById("l-bug"); if (!bug) { bug = document.createElement("div"); bug.id = "l-bug"; bug.className = "tvbug"; pw.appendChild(bug); const mo = document.createElement("div"); mo.id = "l-mom"; mo.className = "tvmom"; mo.innerHTML = "<i></i><i></i><b>PRESSÃO</b>"; pw.appendChild(mo); }
  const ab = n => esc((n || "").replace(/[^A-Za-zÀ-ú0-9 ]/g, "").split(" ").filter(w => w.length > 2 && !/^(fc|ec|sc|clube|the)$/i.test(w))[0] || n || "").slice(0, 3).toUpperCase();
  const ph = phaseLabel(M), H = M.t[0], A = M.t[1];
  const cr = T => crestSVG(S && S.managers[T.mi] ? tcrest(S.managers[T.mi]) : null, 22);
  const sig = [M.score, M.so, Math.floor(M.min * 4), ph.t, M.status, H.dobLeft > 0, A.dobLeft > 0].join("|");
  if (bug.dataset.sig === sig) return; bug.dataset.sig = sig;
  const mm = Math.floor(M.min), ss = Math.floor((M.min - mm) * 60);
  bug.innerHTML = `<div class="tb-l">${CROWN}</div><div class="tb-t" style="--c:${H.color}"><span>${cr(H)}</span><b>${ab(H.name)}</b>${H.dobLeft > 0 ? "<em>x2</em>" : ""}</div><div class="tb-s num">${M.score[0]}<i>-</i>${M.score[1]}</div><div class="tb-t r" style="--c:${A.color}">${A.dobLeft > 0 ? "<em>x2</em>" : ""}<b>${ab(A.name)}</b><span>${cr(A)}</span></div>
    <div class="tb-c num">${M.status === "done" ? "FIM" : M.phase === "so" ? `SO ${M.so ? M.so[0] + "-" + M.so[1] : ""}` : mm >= 36 ? "36'+" : `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`}</div>${ph.t ? `<div class="tb-p ${ph.k}">${esc(ph.t)}</div>` : ""}`;
};
// pressão: quem está com a bola no campo de ataque empurra a barra
setInterval(() => { const M = LIVE, el = document.getElementById("l-mom"); if (!M || !el || M.status !== "playing") return; const att = M.ball.t === 0 ? M.ball.x : -M.ball.x; LV.mom = (LV.mom || 0) + (att * 1.2 - (LV.mom || 0)) * 0.08; const v = Math.max(-1, Math.min(1, LV.mom)); const [a, b] = el.querySelectorAll("i"); a.style.background = M.t[0].color; b.style.background = M.t[1].color; a.style.width = (50 + v * 45) + "%"; b.style.width = (50 - v * 45) + "%"; }, 200);
// depois que os dois tiram: quem ainda não viu a própria carta vê agora (a do rival continua escondida)
function postReveal(M) {
  if (M.status !== "playing" || !M.t[0].cards.length || M.min > 1) return false;
  const seen = LV.revSeen && LV.revSeen.fid === M.fid ? LV.revSeen : (LV.revSeen = { fid: M.fid, t: {} });
  const mine = myTeams(M).filter(ti => !seen.t[ti]);
  if (LV.postRev && LV.postRev.fid === M.fid) { if (performance.now() < LV.postRev.until) return true; return false; }
  if (!mine.length) return false;
  const ti = mine[mine.length - 1]; seen.t[ti] = 1; const T = M.t[ti], mod = kmod();
  LV.postRev = { fid: M.fid, until: performance.now() + 4200 };
  mod.dataset.k = "rev"; mod.dataset.sig = ""; mod.classList.add("on");
  mod.innerHTML = `<div class="kbox-wrap"><div class="krev"><div class="krl">SUA CARTA SECRETA${T.cards.length > 1 ? "S" : ""} · ${esc(T.name)}</div><div class="krc">${T.cards.map((c, j) => kcardHTML(c.k, { w: 190, cls: "tilt reveal", attr: `style="--d:${j * 0.25}s"` })).join("")}</div>
    <div class="muted" style="font-size:13.5px;max-width:460px">${esc(CARDS[T.cards[0].k].desc)}</div><div class="muted" style="font-size:12px">Use entre 5' e 17' ou entre 23' e 36'. O rival só vê o verso.</div><button class="btn gold" data-a="krevok">Bora pro jogo</button></div></div>`;
  setTimeout(() => { if (LV.postRev && LV.postRev.fid === M.fid) { LV.postRev.until = 0; const m = document.getElementById("kmod"); if (m && m.dataset.k === "rev") kmodClose(); renderPrompt(true); } }, 4300);
  return true;
}
// prompt: a caixa, o pênalti e o shootout abrem em tela grande; o resto continua no painel
const _renderPrompt0 = renderPrompt;
renderPrompt = function (force) {
  const M = LIVE, p = M && M.status === "playing" ? M.pending : null;
  if (!p || !["draw", "pen", "so"].includes(p.k)) {
    if (M && postReveal(M)) return _renderPrompt0(force);
    const m = document.getElementById("kmod"); if (m && m.dataset.k) kmodClose(); return _renderPrompt0(force); }
  if (p.k === "draw") { $("#l-prompt").innerHTML = ""; return boxUI(M); }
  const need = chooser(M), mine = myTeams(M), mn = need.filter(n => mine.includes(n.team));
  const n = mn[0];
  const gateNeeded = n && NET.mode === "local" && mine.length > 1, gkey = n ? `${M.seq}-${n.team}-${n.f}` : "";
  if (!n || (gateNeeded && UI.gate !== gkey)) { const m = document.getElementById("kmod"); if (m && m.dataset.k) kmodClose(); return _renderPrompt0(force); }
  $("#l-prompt").innerHTML = `<div class="prompt"><p class="muted" style="margin:0">Sua jogada está aberta na tela.</p></div>`;
  if (p.k === "pen") penUI(M, n); else soUI(M, n);
};
function keeperSVG(T) { const k = teamKits(LIVE, true)[LIVE.t.indexOf(T)] || {}, c = k.c2 && k.c2 !== "#111111" ? k.c2 : "#39d98a";
  return `<svg viewBox="0 0 100 120" aria-hidden="true"><g stroke="#0006" stroke-width="1.5"><path d="M18 36 L4 14" stroke="${c}" stroke-width="11" stroke-linecap="round"/><path d="M82 36 L96 14" stroke="${c}" stroke-width="11" stroke-linecap="round"/><circle cx="4" cy="12" r="8" fill="#f4f4f4"/><circle cx="96" cy="12" r="8" fill="#f4f4f4"/>
    <path d="M26 30 Q50 22 74 30 L72 72 L28 72 Z" fill="${c}"/><path d="M28 72 h44 v14 h-44z" fill="#151820"/><path d="M33 86 l-3 28 h10 l4-28z M67 86 l3 28 h-10 l-4-28z" fill="${c}" opacity=".85"/><circle cx="50" cy="17" r="11" fill="#d8a57a"/><path d="M39 14 q11-12 22 0" fill="#2a1d14"/></g></svg>`; }
/* ---------- animações novas: carta revelada, pênalti e shootout ---------- */
const _playNext0 = playNext;
playNext = function () {
  const e = LV.queue[0], M = LIVE;
  if (!e || !M || !["card", "penres", "so", "sores", "draw"].includes(e.type)) return _playNext0();
  LV.queue.shift(); LV.playing = true;
  const ov = $("#ovl"), col = e.team >= 0 ? M.t[e.team].color : "#f5c542";
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dur = 1600, after = null;
  const fin = () => { ov.innerHTML = ""; setTimeout(playNext, 120); };
  if (e.type === "draw") { if (!myTeams(M).length) { setTimeout(playNext, 10); return; } ov.innerHTML = `<div class="ov ov-kdraw" style="--c:${col}">${kcardHTML("CUR", { w: 90, flip: true, cls: "slide" })}<div class="who">${esc(M.t[e.team].name)} tirou a carta</div></div>`; dur = 1100; }
  else if (e.type === "card") {
    const key = e.card, T = M.t[e.team], side = e.team === 0 ? "l" : "r";
    ov.innerHTML = `<div class="ov ov-kcard s-${side}" style="--c:${col}"><div class="rays"></div>
      <div class="kcpair">${e.stolen ? kcardHTML(e.stolen, { w: 150, flip: true, cls: "fly stolen" }) : ""}${kcardHTML(key, { w: 190, flip: true, cls: "fly main" })}</div>
      <div class="kcl"><small>${esc(T.name)}${e.stolen ? " usa o Coringa" : " ativou a carta"}</small><b>${esc(CARDS[e.stolen || key].name)}</b>${e.stolen ? `<span class="stamp">ROUBADA!</span>` : ""}</div></div>`;
    setTimeout(() => ov.querySelectorAll(".kc.main").forEach(c => c.classList.remove("flipped")), reduce ? 50 : 650);
    if (e.stolen) setTimeout(() => ov.querySelectorAll(".kc.stolen").forEach(c => { c.classList.remove("flipped"); c.classList.add("go"); }), 1400);
    if (typeof tvLower === "function") setTimeout(() => tvLower({ tag: "🃏 CARTA", min: minLabel(M), txt: CARDS[e.stolen || key].name, sub: `${T.name} · ${KC_SHORT[e.stolen || key] || ""}`, c: col }), 900);
    dur = e.stolen ? 3400 : 2700;
  } else if (e.type === "penres") {
    const zx = [17, 50, 83][e.shot % 3], zy = e.shot < 3 ? 30 : 70, dx = [20, 50, 80][e.dive], pw = e.pow == null ? 70 : e.pow;
    const res = e.res === "gol" ? "GOL!" : e.res === "defesa" ? "DEFENDEU!" : "PRA FORA!";
    const bt = (0.75 - pw / 100 * 0.5).toFixed(2), sh = e.pid ? P(e.pid) : null, keeperDelay = e.wait ? +bt * 1000 * 0.55 : 0;
    ov.innerHTML = `<div class="ov ov-pen2" style="--c:${col}"><div class="pg"><div class="net"></div><div class="post"></div><div class="keeper2" id="kp2">${keeperSVG(M.t[1 - e.team])}</div><div class="pball2" id="pb2" style="transition-duration:${bt}s"></div></div>
      <div class="pinfo">${sh ? faceHTML(sh.id, "sm") : ""}<span>${e.pres ? "Presidente" : sh ? esc(shortName(sh.n)) : ""} · ${ZN[e.shot]} · força ${pw}${pw > 94 ? " (demais)" : pw >= 62 && pw <= 88 ? " (no ponto)" : pw < 40 ? " (fraca)" : ""}</span><span>goleiro ${e.wait ? "esperou a batida" : "pulou antes"} ${DV[e.dive]}</span></div>
      <div class="who res-${e.res}" id="pres2">${res}</div></div>`;
    setTimeout(() => {
      const k = $("#kp2"), b = $("#pb2"); if (!b) return;
      b.style.left = (e.res === "fora" ? zx + (zx < 50 ? -15 : zx > 50 ? 15 : 0) : zx) + "%"; b.style.top = (e.res === "fora" ? -14 : zy) + "%"; b.style.transform = "translate(-50%,-50%) scale(.55)";
      setTimeout(() => { if (k) { k.style.left = (e.res === "defesa" ? zx : dx) + "%"; k.classList.add(e.dive === 1 && e.res !== "defesa" ? "stay" : (e.res === "defesa" ? zx : dx) < 50 ? "dl" : (e.res === "defesa" ? zx : dx) > 50 ? "dr" : "stay"); if (e.res === "defesa" && zy < 50) k.classList.add("hi"); } }, keeperDelay);
    }, 250);
    dur = 2900;
  } else {
    const at = e.team, merged = soTrack(e.att || [], e.gk || []);
    LV.soRes = { team: at, ok: e.ok, pid: e.pid };
    const sh = e.pid ? P(e.pid) : null;
    ov.innerHTML = `<div class="ov ov-so2" style="--c:${col}"><div class="sohd">${sh ? faceHTML(sh.id, "sm") : ""}<b>${sh ? esc(shortName(sh.n)) : ""}</b><span>shootout${e.so ? ` · ${e.so[0]}-${e.so[1]}` : ""}</span></div><div class="socv big"><canvas id="socv" width="420" height="300"></canvas></div><div class="who" id="sores2"></div></div>`;
    const end = Math.min(5, (merged.shot ? merged.shot.t + 0.6 : merged.tackled !== false ? merged.tackled + 0.5 : 5)), t0 = performance.now(), spd = reduce ? 4 : 1;
    const saveSo = LV.so; LV.so = null;
    const loop = ts => { const t = Math.min(end, (ts - t0) / 1000 * spd); soDraw(t, { fr: merged.fr.filter(q => q.t <= t + 1e-6), shot: merged.shot }); if (t < end) requestAnimationFrame(loop); else { const r = $("#sores2"); if (r) { r.innerHTML = `${e.ok ? "GOL!" : "DEFENDEU!"}<small>${esc(e.why || "")}</small>`; r.className = "who " + (e.ok ? "res-gol" : "res-defesa"); } if (e.ok) burst(at, col); } };
    requestAnimationFrame(loop); LV.so = saveSo;
    dur = end / spd * 1000 + 1700;
  }
  if (reduce) dur = Math.min(dur, 1600);
  setTimeout(fin, dur);
};
/* ==== /KLV2 ==== */
/* ==== SHOWG: ganchos do jogo para o SHOW ==== */
function vezTxt() {
  if (!S || S.phase !== "draft" || !S.draft || typeof draftPicker !== "function") return null;
  const mi = draftPicker(S), m = S.managers && S.managers[mi]; if (!m || mi === myMi()) return null;
  return { who: m.team || m.name, txt: "está escolhendo no draft", av: typeof crestSVG === "function" ? crestSVG(tcrest(m), 34) : "", c: m.color || "#f5c542", dl: S.deadline };
}
// imagem do resultado: campeão, campanha de cada time, placar da final e destaques
function shareData() {
  const se = S && S.season; if (!se || se.champion == null) return null; const M = S.managers, w = M[se.champion], cup = se.fmt === "cup", ts = topScorers(S);
  const lv = { 5: "Campeão", 4: "Vice", 3: "Semifinal", 2: "Quartas", 1: "Play-in", 0: cup ? "Grupos" : "Liga" }, svg = m => crestSVG(tcrest(m), 90);
  const fin = se.fixtures.filter(f => f.stage === "Final" && f.res).pop(), aw = [], mv = {};
  if (ts[0]) aw.push({ ic: "⚽", t: "Artilheiro", who: P(ts[0].id).n, why: `${ts[0].n} gols` });
  se.fixtures.forEach(f => { if (f.res && f.res.mvp) mv[f.res.mvp] = (mv[f.res.mvp] || 0) + 1; }); const mb = Object.entries(mv).sort((a, b) => b[1] - a[1])[0];
  if (mb) aw.push({ ic: "⭐", t: "Craque da temporada", who: P(+mb[0]).n, why: `melhor em ${mb[1]} ${mb[1] === 1 ? "jogo" : "jogos"}` });
  const at = standings(S).sort((a, b) => b.gf - a.gf)[0]; if (at) aw.push({ ic: "🔥", t: "Melhor ataque", who: M[at.i].team, why: `${at.gf} gols` });
  return { logo: MARCA, title: "The Kings Game", file: "kings-resultado", mode: cup ? "Kings Cup" : "Split", kick: cup ? "Campeão da Kings Cup" : "Campeão do Split", winner: { name: w.team, av: svg(w) }, reason: "Presidente " + w.name, line: `${w.team} (${w.name}) é campeão!`, unit: "campanha", head: "A campanha de cada time", awards: aw,
    rows: finalOrder(S).map(i => { const l = reachLv(S, i); return { name: M[i].team + (M[i].cpu ? "" : ` (${M[i].name})`), v: l + .4, label: lv[l], color: M[i].color, av: svg(M[i]) }; }),
    art: fin ? { t: "A final", async draw(c, b, T) {
      const s = Math.min(110, b.h * .5), cx = b.x + b.w / 2, cy = b.y + b.h * .4, A = [fin.h, fin.a]; c.textAlign = "center"; c.fillStyle = T.ink; c.font = `400 60px ${T.disp}`; c.fillText(`${fin.res.s[0]} × ${fin.res.s[1]}`, cx, cy + 22);
      for (let t = 0; t < 2; t++) { const x = b.x + b.w * (t ? .84 : .16), im = await shSvgImg(svg(M[A[t]])); if (im) c.drawImage(im, x - s / 2, cy - s / 2, s, s); c.textAlign = "center"; c.fillStyle = T.ink; c.font = `700 21px ${T.body}`; c.fillText(shClip(c, M[A[t]].team, b.w * .36), x, cy + s / 2 + 30); }
      if (fin.res.so) { c.font = `700 20px ${T.body}`; c.fillText(`shootouts ${fin.res.so[0]} × ${fin.res.so[1]}`, cx, cy + 56); }
    } } : null };
}
/* ==== /SHOWG ==== */
/* ==== SHOW: suspense antes das revelações, "vez de fulano", placar de TV e troféu 3D ==== */
const SHOW = { rk: null, ac: null };
function showMuted() { return typeof UI !== "undefined" && UI && UI.mute; }
function showAC() { try { return SHOW.ac || (SHOW.ac = new (window.AudioContext || window.webkitAudioContext)()); } catch (e) { return null; } }
// rufar de tambor: batidas de caixa cada vez mais rápidas e um prato no fim
function drumroll(ms) {
  if (showMuted()) return; const A = showAC(); if (!A) return;
  try {
    const len = Math.floor(A.sampleRate * 0.12), buf = A.createBuffer(1, len, A.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const hit = (when, vol, f) => { const s = A.createBufferSource(), bp = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; bp.type = "bandpass"; bp.frequency.value = f || 1900; bp.Q.value = 0.9; g.gain.value = vol; s.connect(bp); bp.connect(g); g.connect(A.destination); s.start(A.currentTime + when); };
    const T = (ms || 700) / 1000; let t = 0, gap = 0.075;
    while (t < T - 0.05) { hit(t, 0.16 + 0.22 * (t / T)); t += gap; gap = Math.max(0.028, gap * 0.9); }
    hit(T, 0.5, 5200); hit(T + 0.02, 0.32, 3200);
  } catch (e) { }
}
function suspense(ms) {
  ms = ms || 700; if (document.querySelector(".suspense")) return;
  const el = document.createElement("div"); el.className = "suspense";
  el.innerHTML = `<div class="sp-spot"></div><b class="sp-dots"><i></i><i></i><i></i></b>`;
  document.body.appendChild(el); drumroll(ms);
  try { if (typeof buzz === "function") buzz([30, 40, 30, 40, 30]); } catch (e) { }
  setTimeout(() => el.classList.add("out"), ms); setTimeout(() => el.remove(), ms + 450);
}
// cada jogo diz o que é "uma revelação" em revealKey(); quando ela muda, a tela escurece antes de mostrar
(function () {
  try {
    if (typeof render !== "function") return; const R = render;
    render = function () {
      try { if (typeof revealKey === "function") { const k = revealKey() || ""; if (k && SHOW.rk !== null && k !== SHOW.rk) suspense(); SHOW.rk = k; } } catch (e) { }
      return R.apply(this, arguments);
    };
  } catch (e) { }
})();

/* ---- "vez de fulano": no celular, quando não é a sua vez, mostra ao vivo o que o outro está fazendo ---- */
function vezLoop() {
  let el = document.getElementById("vezbar"), v = null;
  try { if (typeof vezTxt === "function" && typeof S !== "undefined" && S && window.innerWidth < 900) v = vezTxt(); } catch (e) { v = null; }
  if (!v) { if (el) el.classList.remove("on"); return; }
  if (!el) { el = document.createElement("div"); el.id = "vezbar"; document.body.appendChild(el); }
  const k = v.who + "|" + v.txt + "|" + (v.av || "");
  if (el.dataset.k !== k) {
    el.dataset.k = k; el.style.setProperty("--c", v.c || "var(--acc)");
    el.innerHTML = `${v.av ? `<i class="vz-av">${v.av}</i>` : ""}<span class="vz-t"><small>agora</small><span><b>${esc(v.who)}</b> ${esc(v.txt)}<em class="vz-dots"><i></i><i></i><i></i></em></span></span>${v.dl ? `<b class="vz-dl num" data-vzdl="${v.dl}"></b>` : ""}`;
  }
  const d = el.querySelector("[data-vzdl]"); if (d) { const s = Math.max(0, Math.ceil((+d.dataset.vzdl - (typeof now === "function" ? now() : Date.now())) / 1000)); d.textContent = s ? s + "s" : ""; }
  el.classList.add("on");
}
setInterval(vezLoop, 300);

/* ---- placar de TV: tarja que desliza com o lance e replay curto do gol ---- */
function tvLower(o) {
  // o: { tag: "GOL", min: "23'", txt: "Fulano", sub: "FLA 1 x 0 VAS", c: cor }
  let box = document.getElementById("tvlow"); if (!box) { box = document.createElement("div"); box.id = "tvlow"; document.body.appendChild(box); }
  const el = document.createElement("div"); el.className = "tvl " + (o.k || ""); el.style.setProperty("--c", o.c || "var(--acc)");
  el.innerHTML = `<span class="tvl-tag">${esc(o.tag || "")}</span>${o.min ? `<span class="tvl-min num">${esc(o.min)}</span>` : ""}<span class="tvl-txt"><b>${esc(o.txt || "")}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</span>`;
  box.appendChild(el); while (box.children.length > 2) box.firstChild.remove();
  setTimeout(() => el.classList.add("out"), o.ms || 3200); setTimeout(() => el.remove(), (o.ms || 3200) + 500);
}
function tvReplay(o) {
  // replay em miniatura: a jogada sai do campo de defesa e termina na rede (o: { right: ataca pra direita, c: cor, c2: cor do rival, who, sub })
  const old = document.getElementById("tvrep"); if (old) old.remove();
  const R = o.right !== false, X = x => R ? x : 200 - x, rnd = (a, b) => a + Math.random() * (b - a);
  const pts = [[rnd(40, 70), rnd(30, 100)], [rnd(80, 110), rnd(20, 110)], [rnd(120, 145), rnd(25, 105)], [rnd(150, 168), rnd(40, 90)]];
  const gy = rnd(56, 74), path = "M" + pts.map(p => X(p[0]).toFixed(1) + " " + p[1].toFixed(1)).join(" L") + ` L${X(199).toFixed(1)} ${gy.toFixed(1)}`;
  const opp = [[X(178), 64], [X(160), 46], [X(160), 84], [X(132), 64]];
  const el = document.createElement("div"); el.id = "tvrep"; el.style.setProperty("--c", o.c || "#f7c948"); el.style.setProperty("--c2", o.c2 || "#ffffff");
  el.innerHTML = `<div class="tvr-top"><span class="tvr-rec">● REPLAY</span><b>${esc(o.who || "")}</b></div>
    <svg viewBox="0 0 200 130"><rect width="200" height="130" fill="#1c6b3a"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${i * 40}" width="20" height="130" fill="#1f7540"/>`).join("")}
      <g fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"><rect x="3" y="3" width="194" height="124"/><path d="M100 3V127"/><circle cx="100" cy="65" r="15"/><rect x="3" y="38" width="24" height="54"/><rect x="173" y="38" width="24" height="54"/><rect x="3" y="53" width="8" height="24"/><rect x="189" y="53" width="8" height="24"/></g>
      <rect class="tvr-net" x="${R ? 197 : 0}" y="54" width="3" height="22"/>
      ${opp.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.4" class="tvr-o"/>`).join("")}
      ${pts.map((p, i) => `<circle cx="${X(p[0]).toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.6" class="tvr-p" style="animation-delay:${(i * 0.42).toFixed(2)}s"/>`).join("")}
      <path d="${path}" class="tvr-trail" pathLength="100"/>
      <circle r="2.4" class="tvr-ball"><animateMotion dur="2.3s" fill="freeze" path="${path}" keyTimes="0;1" keyPoints="0;1" calcMode="spline" keySplines=".35 0 .65 1"/></circle></svg>
    ${o.sub ? `<div class="tvr-sub">${esc(o.sub)}</div>` : ""}`;
  document.body.appendChild(el); setTimeout(() => el.classList.add("gol"), 2300);
  setTimeout(() => el.classList.add("out"), 3900); setTimeout(() => el.remove(), 4400);
  el.onclick = () => el.remove();
}

/* ---- troféu 3D girando na tela de campeão ---- */
function trofeu3d(o) {
  // o: { img: url do escudo, html: camisa/ícone, c: cor }
  o = o || {};
  const cup = `<path d="M24 8H76V36C76 58 64 70 50 72C36 70 24 58 24 36Z"/><path d="M24 16H12C10 34 18 44 28 46" fill="none" stroke-width="7"/><path d="M76 16H88C90 34 82 44 72 46" fill="none" stroke-width="7"/><path d="M45 72H55L57 92H43Z"/><rect x="32" y="91" width="36" height="8" rx="2"/><rect x="26" y="99" width="48" height="17" rx="3"/>`;
  let sl = ""; for (let i = -6; i <= 6; i++) sl += `<svg class="tf-l" viewBox="0 0 100 120" style="transform:translateZ(${i * 1.15}px)"><g fill="#8a6410" stroke="#8a6410">${cup}</g></svg>`;
  const face = (front) => `<div class="tf-f ${front ? "fr" : "bk"}"><svg viewBox="0 0 100 120"><defs><linearGradient id="tfg${front ? 1 : 0}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#f7c948"/><stop offset=".7" stop-color="#c8901a"/><stop offset="1" stop-color="#8a6410"/></linearGradient></defs>
    <g fill="url(#tfg${front ? 1 : 0})" stroke="url(#tfg${front ? 1 : 0})">${cup}</g><path d="M32 14C32 40 38 56 46 64" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round"/><rect x="34" y="103" width="32" height="9" rx="2" fill="rgba(0,0,0,.28)"/></svg>
    ${front ? `<div class="tf-med">${o.img ? `<img src="${o.img}" alt="">` : o.html || ""}</div>` : ""}</div>`;
  return `<div class="tf" style="--c:${o.c || "var(--acc)"}"><div class="tf-glow"></div><div class="tf-rot">${sl}${face(true)}${face(false)}</div><div class="tf-sh"></div></div>`;
}
// coloca o troféu na vinheta de campeão (os jogos que têm a vinheta)
(function () {
  try {
    if (typeof vinCamp !== "function") return;
    const mo = new MutationObserver(() => { const k = document.querySelector(".vinheta .vin-kit:not(.tfok)"); if (!k) return; k.classList.add("tfok"); let o = {}; try { o = typeof trofeuDe === "function" ? trofeuDe() || {} : { html: k.innerHTML }; } catch (e) { o = { html: k.innerHTML }; } if (!o.img && !o.html) o.html = k.innerHTML; k.innerHTML = trofeu3d(o); });
    mo.observe(document.body, { childList: true });
  } catch (e) { }
})();

/* ---- sala de espera viva: quem chega entra com animação; contagem regressiva quando a partida começa ---- */
SHOW.seenP = new Set(); SHOW.ph = null;
(function () {
  try {
    const mark = () => document.querySelectorAll(".people > *").forEach(el => { const k = (el.textContent || "").trim().slice(0, 24); if (!k || SHOW.seenP.has(k)) return; SHOW.seenP.add(k); if (SHOW.seenP.size > 1 || SHOW.lob) el.classList.add("pin"); });
    new MutationObserver(mark).observe(document.body, { childList: true, subtree: true });
  } catch (e) { }
})();
function countdown() {
  if (document.querySelector(".cdown")) return; const el = document.createElement("div"); el.className = "cdown"; document.body.appendChild(el);
  const seq = ["3", "2", "1", "JÁ!"]; seq.forEach((n, i) => setTimeout(() => { el.innerHTML = `<b class="${i === 3 ? "go" : ""}">${n}</b>`; try { if (!showMuted()) { const A = showAC(); if (A) { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = i === 3 ? 1320 : 660; g.gain.setValueAtTime(.12, A.currentTime); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + .25); o.connect(g); g.connect(A.destination); o.start(); o.stop(A.currentTime + .3); } } } catch (e) { } }, i * 650));
  setTimeout(() => el.classList.add("out"), seq.length * 650); setTimeout(() => el.remove(), seq.length * 650 + 450);
}
setInterval(() => {
  if (typeof S === "undefined" || !S) { SHOW.ph = null; return; }
  const ph = S.phase; if (ph === "lobby") SHOW.lob = 1;
  if ((SHOW.ph === "lobby" || SHOW.ph === "final") && ph && ph !== "lobby" && ph !== "final" && ph !== "lobbyx") countdown(); // começo e revanche
  SHOW.ph = ph;
}, 150);

/* ---- linha do tempo do fim de jogo: como cada um subiu e caiu ---- */
function timelineHTML(tl, o) {
  o = o || {}; if (!tl || tl.length < 2 || typeof S === "undefined" || !S) return "";
  const P = S.players.filter(p => tl.some(r => r[p.pid] != null)); if (!P.length) return "";
  const W = 720, H = 250, L = 46, R = 96, T = 16, B = 42, n = tl.length;
  let mx = 0; tl.forEach(r => P.forEach(p => { mx = Math.max(mx, r[p.pid] || 0); })); mx = mx || 1;
  const X = i => L + i * (W - L - R) / (n - 1), Y = v => T + (H - T - B) * (1 - (v || 0) / mx);
  const fmt = o.fmt || (v => v);
  const grid = [0, .25, .5, .75, 1].map(f => `<line x1="${L}" x2="${W - R}" y1="${Y(mx * f)}" y2="${Y(mx * f)}" class="tlg"/><text x="${L - 6}" y="${Y(mx * f) + 4}" class="tly">${esc(String(fmt(Math.round(mx * f))))}</text>`).join("");
  const step = Math.max(1, Math.ceil(n / 8)); let xs = ""; for (let i = 0; i < n; i += step) xs += `<text x="${X(i)}" y="${H - 24}" class="tlx">${i + 1}</text>`;
  const fin = P.map(p => ({ p, v: tl[n - 1][p.pid] || 0 })).sort((a, b) => b.v - a.v);
  const lab = fin.map((f, k) => ({ f, y: Y(f.v) })); for (let k = 1; k < lab.length; k++) if (lab[k].y - lab[k - 1].y < 15) lab[k].y = lab[k - 1].y + 15;
  const lines = P.map(p => { const pts = tl.map((r, i) => `${X(i).toFixed(1)},${Y(r[p.pid]).toFixed(1)}`).join(" "); return `<polyline points="${pts}" class="tll" style="--c:${p.color}"/><circle cx="${X(n - 1)}" cy="${Y(tl[n - 1][p.pid])}" r="4.5" fill="${p.color}"/>`; }).join("");
  const labels = lab.map(({ f, y }) => `<text x="${W - R + 10}" y="${y + 4}" class="tln" style="fill:${f.p.color}">${esc(f.p.name.slice(0, 11))}</text>`).join("");
  // o que aconteceu: trocas de liderança e a maior virada
  const leaderAt = r => P.slice().sort((a, b) => (r[b.pid] || 0) - (r[a.pid] || 0))[0].pid;
  let swaps = 0; for (let i = 1; i < n; i++) if (leaderAt(tl[i]) !== leaderAt(tl[i - 1])) swaps++;
  const w = fin[0].p; let worst = 1, wr = 0; tl.forEach((r, i) => { const rk = P.slice().sort((a, b) => (r[b.pid] || 0) - (r[a.pid] || 0)).findIndex(x => x.pid === w.pid) + 1; if (rk > worst) { worst = rk; wr = i; } });
  const notes = [];
  if (worst > 1 && P.length > 2) notes.push(`<b>Virada:</b> ${esc(w.name)} estava em ${worst}º na rodada ${wr + 1} e terminou na frente`);
  else if (worst === 1) notes.push(`<b>De ponta a ponta:</b> ${esc(w.name)} não perdeu a liderança`);
  if (swaps > 1) notes.push(`a liderança trocou de mãos ${swaps} vezes`);
  return `<div class="card col tlcard"><h3>${esc(o.title || "Como foi a partida")}</h3>${notes.length ? `<p class="tlnote">${notes.join(" · ")}</p>` : ""}<svg viewBox="0 0 ${W} ${H}" class="tlsvg">${grid}${xs}${lines}${labels}<text x="${(L + W - R) / 2}" y="${H - 4}" class="tlx" opacity=".6">${esc(o.xl || "rodada")}</text></svg></div>`;
}

// ajusta a altura da tela cheia ao espaço real entre o topo e as abas
function fitFS() {
  const el = document.querySelector(".fsm"); if (!el || window.innerWidth >= 900) return;
  const nav = document.querySelector(".bnav"), nh = nav ? nav.getBoundingClientRect().height : 0, top = el.getBoundingClientRect().top + window.scrollY;
  const h = Math.max(440, Math.round(window.innerHeight - top - nh - 6)); if (el.style.height !== h + "px") el.style.height = h + "px";
}
setInterval(fitFS, 400); window.addEventListener("resize", fitFS);

/* ---- fim de jogo: revanche com um toque + imagem do resultado para compartilhar ---- */
/* prêmios de fim de jogo: além do campeão, quem marcou a partida */
function awFromTL(tl, o) {
  o = o || {}; if (!tl || tl.length < 3 || typeof S === "undefined" || !S) return [];
  const P = S.players.filter(p => tl.some(r => r[p.pid] != null)); if (P.length < 2) return [];
  const f = o.fmt || (v => String(v)), xl = o.xl || "rodada", out = [], val = (r, id) => r[id] == null ? 0 : r[id];
  const rankAt = r => P.slice().sort((a, b) => val(r, b.pid) - val(r, a.pid)).map(p => p.pid);
  const lead = {}, last = {}; tl.forEach(r => { const rk = rankAt(r), top = val(r, rk[0]), bot = val(r, rk[rk.length - 1]); if (rk.length > 1 && top !== val(r, rk[1])) lead[rk[0]] = (lead[rk[0]] || 0) + 1; if (P.length >= 3 && bot !== val(r, rk[rk.length - 2])) last[rk[rk.length - 1]] = (last[rk[rk.length - 1]] || 0) + 1; });
  const best = m => Object.entries(m).sort((a, b) => b[1] - a[1])[0];
  const L = best(lead); if (L) out.push({ ic: "👑", t: "Dono da liderança", pid: L[0], why: `liderou em ${L[1]} de ${tl.length} momentos` });
  let up = null, dn = null; for (let i = 1; i < tl.length; i++) P.forEach(p => { const d = val(tl[i], p.pid) - val(tl[i - 1], p.pid); if (!up || d > up.d) up = { pid: p.pid, d, i }; if (!dn || d < dn.d) dn = { pid: p.pid, d, i }; });
  if (up && up.d > 0) out.push({ ic: "🚀", t: "Arrancada", pid: up.pid, why: `+${f(up.d)} numa ${xl} só` });
  if (dn && dn.d < 0) out.push({ ic: "🎢", t: "Montanha-russa", pid: dn.pid, why: `perdeu ${f(-dn.d)} numa ${xl} só` });
  const mid = rankAt(tl[Math.floor(tl.length / 2)]), end = rankAt(tl[tl.length - 1]); let vir = null; P.forEach(p => { const g = mid.indexOf(p.pid) - end.indexOf(p.pid); if (g >= 2 && (!vir || g > vir.g)) vir = { pid: p.pid, g }; });
  if (vir) out.push({ ic: "🔁", t: "Rei da virada", pid: vir.pid, why: `subiu ${vir.g} posições da metade pro fim` });
  const F = best(last); if (F && F[1] >= 2) out.push({ ic: "🧊", t: "Pé-frio", pid: F[0], why: `ficou em último em ${F[1]} momentos` });
  return out;
}
function awBox(list) {
  if (!list || !list.length || typeof S === "undefined" || !S) return "";
  const pl2 = id => S.players.find(p => p.pid === id);
  return `<div class="card col awards"><h3>Prêmios da partida</h3><div class="awg">${list.filter(a => pl2(a.pid)).slice(0, 6).map((a, i) => { const p = pl2(a.pid); return `<div class="aw" style="--c:${p.color};--d:${i * 120}ms"><span class="aw-ic">${a.ic}</span><b class="aw-t">${esc(a.t)}</b><span class="aw-p">${typeof AV === "function" ? `<i class="av">${AV(p)}</i>` : ""}${esc(p.name)}</span><small>${esc(a.why)}</small></div>`; }).join("")}</div></div>`;
}
function endBar(o) {
  o = o || {}; const h = typeof isHost === "function" && isHost();
  let aw = ""; try { aw = typeof awardsData === "function" ? awBox(awardsData()) : ""; } catch (e) { }
  return aw + `<div class="endbar2">${h ? `<button class="btn gold big" data-a="rematch">${typeof ico === "function" ? ico("setas") : ""} Revanche</button><button class="btn" data-a="again">${esc(o.again || "Mudar as configurações")}</button>` : `<button class="btn gold big" data-a="askrematch">Pedir revanche</button><span class="small muted">o anfitrião começa com um toque</span>`}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest('[data-a="rematch"],[data-a="askrematch"],[data-a="sharecard"],[data-a="sharedl"],[data-a="sharego"],[data-a="shareclose"],[data-a="sharecopy"]'); if (!b) return;
  const a = b.dataset.a; e.stopPropagation(); e.preventDefault();
  if (a === "rematch" && typeof act === "function") act({ t: "rematch" });
  if (a === "askrematch" && typeof act === "function") { act({ t: "chat", txt: "🔁 Bora revanche!" }); b.disabled = true; b.textContent = "Pedido enviado"; }
  if (a === "sharecard") shareCard();
  if (a === "sharecopy" && SHOW.card) shCopy(b);
  if (a === "shareclose") { const m = document.querySelector(".sharem"); if (m) m.remove(); }
  if (a === "sharedl" && SHOW.card) { const l = document.createElement("a"); l.href = URL.createObjectURL(SHOW.card.blob); l.download = SHOW.card.name; document.body.appendChild(l); l.click(); l.remove(); }
  if (a === "sharego" && SHOW.card) { const f = new File([SHOW.card.blob], SHOW.card.name, { type: "image/png" }); navigator.share({ files: [f], title: SHOW.card.title, text: SHOW.card.text }).then(() => { const m = document.querySelector(".sharem"); if (m) m.remove(); }).catch(() => { }); }
}, true);
function shSvgImg(svg) {
  return new Promise(res => {
    if (!svg) return res(null); let x = String(svg).trim(); if (!/xmlns=/.test(x)) x = x.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x);
  });
}
function shCssv(n, d) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || d; }
/* botão de destaque logo abaixo do campeão, em toda tela final */
function shareTop() { return `<div class="shtop"><button class="btn big shwa" data-a="sharecard">${typeof ico === "function" ? ico("balao") : ""} Mandar o resultado no WhatsApp</button></div>`; }
// imagem do resultado (1080 × 1350): campeão, classificação, um painel próprio de cada jogo (D.art), prêmios e o endereço para jogar
async function shareCard() {
  let D; try { D = typeof shareData === "function" ? shareData() : null; } catch (e) { D = null; }
  if (!D) return;
  const W = 1080, H = 1350, X = 70, IW = W - X * 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  const paper = shCssv("--paper", "#0c0d10"), ink = shCssv("--ink", "#f4f1ea"), acc = D.acc || shCssv("--acc", "#f7c948"), acc2 = shCssv("--acc2", "#3fa9f5"), onAcc = D.acc ? "#fff" : shCssv("--on-acc", "#111");
  const disp = shCssv("--display", "Anton, sans-serif"), body = shCssv("--body", "Archivo, sans-serif"), light = document.documentElement.classList.contains("light");
  try { await Promise.all([document.fonts.load(`90px ${disp}`), document.fonts.load(`700 30px ${body}`)]); } catch (e) { }
  const T = { ink, acc, acc2, disp, body, light, onAcc, soft: light ? "rgba(0,0,0,.09)" : "rgba(255,255,255,.1)", box: light ? "rgba(255,255,255,.78)" : "rgba(0,0,0,.38)" };
  const tx = (t, x, y, font, col, al, a) => { c.font = font; c.fillStyle = col || ink; c.textAlign = al || "left"; c.globalAlpha = a == null ? 1 : a; c.fillText(t, x, y); c.globalAlpha = 1; };
  const panel = (x, y, w, h, t) => { c.fillStyle = T.box; shRR(c, x, y, w, h, 24); c.fill(); if (t) { c.font = `800 21px ${body}`; tx(shClip(c, t.toUpperCase(), w - 56), x + 28, y + 40, `800 21px ${body}`, light ? ink : acc); } };
  // fundo: cor do tema, dois focos de luz, listras e granulado
  c.fillStyle = paper; c.fillRect(0, 0, W, H);
  const g1 = c.createRadialGradient(140, 120, 0, 140, 120, 820); g1.addColorStop(0, shAl(c, acc, .36)); g1.addColorStop(1, shAl(c, acc, 0)); c.fillStyle = g1; c.fillRect(0, 0, W, H);
  const g2 = c.createRadialGradient(W - 80, H - 200, 0, W - 80, H - 200, 760); g2.addColorStop(0, shAl(c, acc2, .28)); g2.addColorStop(1, shAl(c, acc2, 0)); c.fillStyle = g2; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = .045; c.fillStyle = ink; for (let x = -H; x < W; x += 46) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22, 0); c.lineTo(x + 22 + H, H); c.lineTo(x + H, H); c.fill(); } c.restore();
  c.save(); for (let i = 0; i < 6000; i++) { c.globalAlpha = Math.random() * .06; c.fillStyle = Math.random() < .5 ? "#000" : "#fff"; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); } c.restore();
  c.strokeStyle = acc; c.lineWidth = 6; shRR(c, 26, 26, W - 52, H - 52, 34); c.stroke();
  // topo: logo e data
  const logo = await shSvgImg(D.logo); if (logo) { const r = logo.height / logo.width || .48, lw = Math.min(360, 170 / r); c.drawImage(logo, X, 52, lw, lw * r); }
  tx(new Date().toLocaleDateString("pt-BR"), W - X, 112, `800 28px ${body}`, ink, "right"); if (D.mode) { c.font = `700 24px ${body}`; tx(shClip(c, D.mode, 420), W - X, 148, `700 24px ${body}`, ink, "right", .75); }
  // campeão
  const av = await shSvgImg(D.winner.av), hy = 246;
  if (D.trophy !== 0) shTrophy(c, X + 104, hy, 1.62);
  c.save(); c.beginPath(); c.arc(X + 104, hy + 92, 60, 0, Math.PI * 2); c.fillStyle = "#fffbea"; c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 18; c.fill(); c.shadowBlur = 0; c.lineWidth = 6; c.strokeStyle = D.trophy === 0 ? acc : "#c8901a"; c.stroke(); c.clip(); if (av) c.drawImage(av, X + 52, hy + 40, 104, 104); c.restore();
  const nx = X + 244, nw = W - X - nx, kick = (D.kick || "Campeão").toUpperCase(); c.font = `800 24px ${body}`; const kw = c.measureText(kick).width + 36;
  c.fillStyle = acc; shRR(c, nx, hy + 4, kw, 42, 21); c.fill(); tx(kick, nx + 18, hy + 34, `800 24px ${body}`, onAcc);
  const nm = D.winner.name.toUpperCase(), ns = shFit(c, nm, disp, 104, nw); c.font = `400 ${ns}px ${disp}`; tx(shClip(c, nm, nw), nx, hy + 152, `400 ${ns}px ${disp}`, ink);
  c.font = `600 28px ${body}`; c.fillStyle = ink; c.textAlign = "left"; c.globalAlpha = .88; shWrap(c, D.reason || "", nx, hy + 200, nw, 36, 2); c.globalAlpha = 1;
  // classificação: linhas com barra até 6 pessoas; duas colunas quando a sala é grande
  const all = D.rows || [], big = all.length > 6 || D.two, y = 508, foot = H - 122;
  const cols = big ? 2 : 1, per = Math.ceil(all.length / cols), roomy = all.length <= 4 && !big, rh = big ? Math.min(56, Math.floor(400 / per)) : roomy ? 66 : all.length > 5 ? 50 : 56, ph = 62 + per * rh + 12;
  panel(X, y, IW, ph, D.unit ? D.head || "Classificação · " + D.unit : "Classificação");
  const mx = Math.max(1, ...all.map(r => +r.v || 0));
  for (let i = 0; i < all.length; i++) {
    const r = all[i], col = Math.floor(i / per), cw = IW / cols, x0 = X + col * cw, ry = y + 58 + (i % per) * rh, cy = ry + rh / 2, isz = Math.min(rh - 8, 50), x1 = x0 + cw - 28;
    if (!D.nopos) tx(String(i + 1), x0 + 46, cy + 12, `400 ${big ? 28 : 36}px ${disp}`, i === 0 ? (light ? ink : acc) : ink, "center");
    const ax = x0 + (D.nopos ? 26 : 72), im = await shSvgImg(r.av); if (im) c.drawImage(im, ax, cy - isz / 2, isz, isz);
    const lb = r.label != null ? String(r.label) : String(r.v), lf = `400 ${big ? 24 : 32}px ${disp}`; c.font = lf; const lw = c.measureText(lb).width;
    if (big) { c.fillStyle = shAl(c, r.color || acc, .24); shRR(c, x1 - lw - 20, cy - 19, lw + 32, 38, 19); c.fill(); tx(lb, x1 - 4, cy + 9, lf, ink, "right"); }
    else tx(lb, x1, cy + 12, lf, ink, "right");
    const nmx = ax + isz + 14, bw = big ? 0 : 240, bx = x1 - Math.max(lw, 120) - 24 - bw; c.font = `700 ${big ? 24 : 29}px ${body}`;
    tx(shClip(c, r.name, (big ? x1 - lw - 30 : bx - 16) - nmx), nmx, cy + 10, `700 ${big ? 24 : 29}px ${body}`, ink);
    if (!big) { c.fillStyle = T.soft; shRR(c, bx, cy - 10, bw, 20, 10); c.fill(); c.fillStyle = r.color || acc; shRR(c, bx, cy - 10, Math.max(20, bw * Math.max(0, +r.v || 0) / mx), 20, 10); c.fill(); }
  }
  // painel do jogo à esquerda, prêmios à direita
  const top = y + ph + 20, h = foot - top; let aw = (D.awards || []).slice(0, Math.max(1, Math.floor((h - 56) / 84)));
  const tl = D.tl && D.tl.length > 1 && D.tl.some(r => Object.values(r).some(v => v > 0)) ? D.tl : null, art = D.art || (tl ? { t: "Como foi a partida", draw: (c, b, T) => shLine(c, b, T, tl) } : null);
  if (h > 150) {
    const aW = art && aw.length ? 390 : IW, gW = aw.length ? IW - aW - 20 : IW;
    if (art) { panel(X, top, gW, h, art.t); c.save(); try { await art.draw(c, { x: X + 28, y: top + 60, w: gW - 56, h: h - 84 }, T); } catch (e) { console.warn("painel da imagem", e); } c.restore(); c.globalAlpha = 1; }
    if (aw.length) {
      const ax = X + IW - aW; panel(ax, top, aW, h, "Prêmios da partida"); const sh = Math.min(104, (h - 64) / aw.length);
      aw.forEach((a, i) => { const ay = top + 58 + i * sh + (sh - 76) / 2; tx(a.ic, ax + 28, ay + 48, `42px ${body}`, ink); c.font = `800 18px ${body}`; tx(shClip(c, a.t.toUpperCase(), aW - 118), ax + 92, ay + 18, `800 18px ${body}`, ink, "left", .72); c.font = `400 30px ${disp}`; tx(shClip(c, a.who, aW - 118), ax + 92, ay + 49, `400 30px ${disp}`, ink); let ws = 18; do { c.font = `600 ${ws}px ${body}`; } while (c.measureText(a.why || "").width > aW - 118 && ws-- > 15); ws = Math.max(15, ws); c.font = `600 ${ws}px ${body}`; tx(shClip(c, a.why || "", aW - 118), ax + 92, ay + 73, `600 ${ws}px ${body}`, ink, "left", .8); });
    }
  }
  // rodapé: convite com o endereço do jogo
  c.fillStyle = acc; shRR(c, X, H - 104, IW, 58, 29); c.fill(); c.font = `800 27px ${body}`; tx(shClip(c, "Bora jogar? " + location.host, IW - 60), W / 2, H - 66, `800 27px ${body}`, onAcc, "center");
  let blob = null; try { blob = await new Promise(r => cv.toBlob(r, "image/png")); } catch (e) { } if (!blob) { if (typeof toast === "function") toast("Não deu para gerar a imagem."); return; }
  shShow(blob, (D.file || "resultado") + ".png", D.title || "Resultado", `🏆 ${D.title}: ${D.line || D.winner.name + " venceu!"}\nBora jogar? ${location.origin}`);
}
// mostra a imagem pronta. No celular abre a lista de apps (WhatsApp); no computador copia para colar na conversa
function shShow(blob, name, title, text) {
  SHOW.card = { blob, name, title, text }; const url = URL.createObjectURL(blob), mob = matchMedia("(pointer:coarse)").matches;
  let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [new File([blob], name, { type: "image/png" })] })); } catch (e) { }
  const cp = !mob && !!(navigator.clipboard && window.ClipboardItem), go = can && (mob || !cp);
  const old = document.querySelector(".sharem"); if (old) old.remove();
  const m = document.createElement("div"); m.className = "sharem"; m.innerHTML = `<div class="sharebox"><img src="${url}" alt="Imagem do resultado"><div class="row">${go ? `<button class="btn big shwa" data-a="sharego">Mandar no WhatsApp</button>` : cp ? `<button class="btn big shwa" data-a="sharecopy">Copiar a imagem</button>` : ""}<button class="btn ${go || cp ? "" : "big shwa"}" data-a="sharedl">Baixar</button><button class="btn ghost" data-a="shareclose">Fechar</button></div><p class="shhint" role="status">${go ? "Escolha o WhatsApp na lista e depois o grupo." : cp ? "Depois é só colar na conversa do WhatsApp com Ctrl+V." : "Baixe a imagem e mande no grupo."}</p></div>`;
  m.addEventListener("click", ev => { if (ev.target === m) m.remove(); }); document.body.appendChild(m);
}
async function shCopy(b) {
  const h = document.querySelector(".sharem .shhint");
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": SHOW.card.blob })]); b.textContent = "Copiada!"; if (h) h.textContent = "Agora abra o WhatsApp e cole na conversa com Ctrl+V."; }
  catch (e) { if (h) h.textContent = "O navegador não deixou copiar. Use o botão Baixar."; }
}
// gráfico de linhas da partida
function shLine(c, b, T, tl) {
  const n = tl.length, R = b.x + b.w - 12, B = b.y + b.h - 10; let m = 1; tl.forEach(r => Object.values(r).forEach(v => m = Math.max(m, v || 0)));
  c.strokeStyle = T.soft; c.lineWidth = 2; for (let k = 0; k <= 3; k++) { const y = b.y + (B - b.y) * k / 3; c.beginPath(); c.moveTo(b.x, y); c.lineTo(R, y); c.stroke(); }
  const Y = v => B - (B - b.y) * Math.max(0, v || 0) / m;
  S.players.forEach(p => { if (!tl.some(r => r[p.pid] != null)) return; c.strokeStyle = c.fillStyle = p.color; c.lineWidth = 6; c.lineJoin = c.lineCap = "round"; c.beginPath(); tl.forEach((r, i) => { const x = b.x + (R - b.x) * i / (n - 1); i ? c.lineTo(x, Y(r[p.pid])) : c.moveTo(x, Y(r[p.pid])); }); c.stroke(); c.beginPath(); c.arc(R, Y(tl[n - 1][p.pid]), 10, 0, Math.PI * 2); c.fill(); });
}
function shAwards() { try { return (typeof awardsData === "function" ? awardsData() : []).map(a => ({ ic: a.ic, t: a.t, why: a.why, who: (S.players.find(p => p.pid === a.pid) || {}).name })).filter(a => a.who); } catch (e) { return []; } }
function shAl(c, col, a) { c.fillStyle = "#000"; c.fillStyle = col; const v = c.fillStyle; if (v[0] === "#") { const n = parseInt(v.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; } return v.replace(/rgba?\(([^)]*?)(,\s*[\d.]+)?\)/, (m, x) => `rgba(${x.split(",").slice(0, 3).join(",")},${a})`); }
function shRR(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function shFit(c, t, f, max, w) { let s = max; c.font = `400 ${s}px ${f}`; while (s > 40 && c.measureText(t).width > w) { s -= 4; c.font = `400 ${s}px ${f}`; } return s; }
function shClip(c, t, w) { t = String(t || ""); if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + "…").width > w) t = t.slice(0, -1); return t + "…"; }
function shWrap(c, t, x, y, w, lh, max) { const ws = String(t).split(" "); let line = "", n = 0; for (let i = 0; i < ws.length; i++) { const tt = line ? line + " " + ws[i] : ws[i]; if (c.measureText(tt).width > w && line) { c.fillText(n === max - 1 ? shClip(c, line + " " + ws.slice(i).join(" "), w) : line, x, y + n * lh); n++; line = ws[i]; if (n >= max) return; } else line = tt; } if (line && n < max) c.fillText(line, x, y + n * lh); }
function shTrophy(c, x, y, s) {
  c.save(); c.translate(x - 50 * s, y - 10 * s); c.scale(s, s);
  const g = c.createLinearGradient(0, 0, 100, 120); g.addColorStop(0, "#fff3b0"); g.addColorStop(.35, "#f7c948"); g.addColorStop(.7, "#c8901a"); g.addColorStop(1, "#8a6410");
  c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 24; c.shadowOffsetY = 10;
  c.fillStyle = g; c.strokeStyle = g; c.lineWidth = 7;
  c.beginPath(); c.moveTo(24, 8); c.lineTo(76, 8); c.lineTo(76, 36); c.bezierCurveTo(76, 58, 64, 70, 50, 72); c.bezierCurveTo(36, 70, 24, 58, 24, 36); c.closePath(); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.beginPath(); c.moveTo(24, 16); c.lineTo(12, 16); c.bezierCurveTo(10, 34, 18, 44, 28, 46); c.stroke();
  c.beginPath(); c.moveTo(76, 16); c.lineTo(88, 16); c.bezierCurveTo(90, 34, 82, 44, 72, 46); c.stroke();
  c.beginPath(); c.moveTo(45, 72); c.lineTo(55, 72); c.lineTo(57, 92); c.lineTo(43, 92); c.closePath(); c.fill();
  shRR(c, 32, 91, 36, 8, 2); c.fill(); shRR(c, 26, 99, 48, 17, 3); c.fill();
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(32, 14); c.bezierCurveTo(32, 40, 38, 56, 46, 64); c.stroke();
  c.restore();
}
/* ==== /SHOW ==== */
