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
function liveVisible() { return LIVE && LIVE.status && !UI.hideLive; }
function renderLive(force) {
  const root = $("#live");
  if (!LIVE || !LIVE.status || LIVE.status === "none") { const was = LV.fid != null || root.classList.contains("on"); root.classList.remove("on"); document.body.style.overflow = ""; LV.fid = null; if (was && S) render(); return; }
  if (LV.fid !== LIVE.fid) {
    LV.fid = LIVE.fid; LV.rp = {}; LV.queue = []; LV.parts = []; UI.hideLive = false; UI.gate = null; LV.hist = []; LV.lastGoal = null; LV.replay = null;
    LV.animSeq = LIVE.seq > 4 ? LIVE.seq : 0; LV.sigCtrl = ""; LV.sigPrompt = ""; LV.sigFeed = -1;
    if (S) render();
  }
  if (UI.hideLive) { root.classList.remove("on"); document.body.style.overflow = ""; return; }
  root.classList.add("on"); document.body.style.overflow = "hidden";
  const M = LIVE, H = M.t[0], A = M.t[1];
  $("#l-sb").innerHTML = liveStrip();
  $("#l-stage").textContent = (M.stage === "Liga" ? `Rodada ${M.round + 1}` : M.stage) + (M.status === "done" ? " · encerrado" : " · ao vivo");
  const host = isHost();
  $("#l-host").innerHTML = (host && M.status === "playing" ? `${[1, 2, 4].map(s => `<button class="btn sm ${(M.speed || 1) === s ? "gold" : ""}" data-a="lspeed" data-v="${s}">${s}x</button>`).join("")}
    <button class="btn sm" data-a="lpause">${M.paused ? "Continuar" : "Pausar"}</button><button class="btn sm ghost" data-a="lff">Simular até o fim</button>` : "")
    + (LV.lastGoal ? `<button class="btn sm" data-a="replay" title="Rever o último gol">▶ Replay: ${esc(shortName(LV.lastGoal.who || "gol"))}</button>` : "")
    + (isAdmin() ? `<button class="btn sm ghost" data-a="liveadm" title="Abrir a tela do administrador sem sair da partida">⚙️ Adm</button>` : "")
    + `<button class="btn sm ghost" data-a="hidelive">${M.status === "done" ? "Fechar" : "Minimizar"}</button>`;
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
    <div class="row">${SO_ATT.map((t, i) => `<button class="btn big" data-a="lchoice" data-f="att" data-v="${i}" data-ti="${ti}">${t}</button>`).join("")}</div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Chute de longe vence quem sai no abafa. Drible vence quem fica na linha. Cavadinha vence quem fecha o ângulo.</p>`;
  if (n.f === "gk") return `<p class="muted" style="margin:0 0 8px">Você é o goleiro no shootout. Como defender?</p>
    <div class="row">${SO_GK.map((t, i) => `<button class="btn big" data-a="lchoice" data-f="gk" data-v="${i}" data-ti="${ti}">${t}</button>`).join("")}</div>`;
  if (n.f === "val") {
    if (p.f === "cur") return `<p class="muted" style="margin:0 0 8px">O Coringa vira qualquer carta, ou rouba a do rival.</p><div class="row">${p.opts.map(k => `<button class="btn ${k === "ROUBAR" ? "gold" : ""}" data-a="lchoice" data-f="val" data-v="${k}" data-ti="${ti}" title="${k === "ROUBAR" ? "Pega a carta do rival e usa a seu favor" : esc(CARDS[k].desc)}">${k === "ROUBAR" ? "Roubar a carta do rival" : esc(CARDS[k].name)}</button>`).join("")}</div>`;
    const hint = { star: "O próximo gol dele vale 2.", sus: "Ele fica 2 minutos fora.", rev: "Escolha quem tem mais chance de errar!" }[p.f];
    return `<p class="muted" style="margin:0 0 8px">${hint}</p><div class="row">${p.opts.map(id => `<button class="btn" data-a="lchoice" data-f="val" data-v="${id}" data-ti="${ti}">${posb(P(id).p)} ${esc(P(id).n)} <span class="muted num">${O(P(id))}</span></button>`).join("")}</div>`;
  }
  if (n.f === "yes") return `<p class="muted" style="margin:0 0 8px">O rival ativou <b>${esc(CARDS[p.card].name)}</b>: ${esc(CARDS[p.card].desc)} Você tem o CORINGA: quer roubar essa carta e usar a favor do seu time? Se roubar, o seu Coringa é gasto.</p>
    <div class="row"><button class="btn gold big" data-a="lchoice" data-f="yes" data-v="1" data-ti="${ti}">Roubar!</button><button class="btn big" data-a="lchoice" data-f="yes" data-v="0" data-ti="${ti}">Guardar</button></div>`;
  return "";
}

/* ---------- painel de controle do técnico ---------- */
function renderCtrl(force) {
  const M = LIVE, el = $("#l-ctrl");
  const mine = myTeams(M);
  const sig = JSON.stringify([M.status, mine, mine.map(ti => { const T = M.t[ti]; return [T.cards, T.ppUsed, T.star, T.dobLeft > 0, T.out.filter(o => o.until > M.min).length, T.tac, T.field, T.bench, T.autoSub, T.gkMode, T.gkOut, canActCard(M, ti), canActPP(M, ti), (T.tac.slots.concat(T.bench || [])).map(id => Math.round((M.sta[id] || 100) / 5))]; }), Math.floor(M.min) >= 17 && Math.floor(M.min) < 23]);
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
        ${T.cards.map((cd, ci) => `<div class="mycard ${cd.used ? "used" : ""}"><div class="muted" style="font-size:11px">${T.cards.length > 1 ? `CARTA SECRETA ${ci + 1}${ci ? " (bônus do desafio)" : ""}` : "SUA CARTA SECRETA"}</div><b>${CARDS[cd.k].name}</b><span>${CARDS[cd.k].desc}</span>
          <button class="btn gold sm" data-a="lcard" data-ti="${ti}" data-idx="${ci}" ${cc && !cd.used ? "" : "disabled"}>${cd.used ? "Usada" : "Ativar carta"}</button></div>`).join("")}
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
    html = `<div class="ov ov-so" style="--c:${col}"><div class="big">${ok ? "GOL!" : "DEFENDEU!"}</div><div class="who">${esc(SO_ATT[e.att])} x ${esc(SO_GK[e.gk])}</div>${e.so ? `<div class="team">shootouts ${e.so[0]}-${e.so[1]}</div>` : ""}</div>`;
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
  const t0 = ts / 1000;
  drawStands(c, M, W, HT, SH, t0);
  // gramado
  const stripes = 10;
  for (let i = 0; i < stripes; i++) { c.fillStyle = i % 2 ? "#17181b" : "#101113"; c.fillRect(i * W / stripes, SH, W / stripes + 1, H); }
  c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 2;
  c.strokeRect(fx(0), fy(0), fx(1) - fx(0), fy(1) - fy(0));
  c.beginPath(); c.moveTo(fx(.5), fy(0)); c.lineTo(fx(.5), fy(1)); c.stroke();
  c.beginPath(); c.arc(fx(.5), fy(.5), (H - 28) * 0.16, 0, Math.PI * 2); c.stroke();
  [[0, 1], [1, -1]].forEach(([x0, d]) => {
    c.strokeRect(Math.min(fx(x0), fx(x0 + d * .14)), fy(.25), Math.abs(fx(x0 + d * .14) - fx(x0)), fy(.75) - fy(.25));
    c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(d > 0 ? fx(0) - 8 : fx(1), fy(.4), 8, fy(.6) - fy(.4));
  });
  c.fillStyle = "rgba(245,197,66,.10)"; c.font = `800 ${Math.round(H * 0.09)}px "Big Shoulders Display", sans-serif`; c.textAlign = "center"; c.fillText("KINGS", fx(.5), fy(.5) + H * 0.03);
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
  const rad = Math.max(8, Math.min(13, W / 70));
  const kits = teamKits(M);
  c.textAlign = "center";
  Object.entries(LV.rp).forEach(([id, r]) => {
    const T = M.t[r.ti]; const p = P(+id); if (!p) return;
    const X = fx(r.x), Y = fy(Math.min(1.1, r.y));
    c.globalAlpha = r.bench ? 0.35 : r.out ? 0.55 : 1;
    c.beginPath(); c.arc(X, Y + 2, rad, 0, Math.PI * 2); c.fillStyle = "rgba(0,0,0,.35)"; c.fill();
    drawKit(c, X, Y, rad, kits[r.ti], r.gk);
    c.fillStyle = r.gk ? kits[r.ti].c1 : kits[r.ti].num; c.font = `800 ${Math.round(rad * 1.05)}px "Big Shoulders Display", sans-serif`;
    c.strokeStyle = "rgba(0,0,0,.55)"; c.lineWidth = 2.5; c.strokeText(hid() ? (r.gk ? "G" : String(T.field.indexOf(+id) + 1 || "")) : String(p.o), X, Y + rad * 0.38);
    c.fillText(hid() ? (r.gk ? "G" : String(T.field.indexOf(+id) + 1 || "")) : String(p.o), X, Y + rad * 0.38);
    if (!r.bench) { c.fillStyle = "rgba(255,255,255,.92)"; c.font = `600 ${Math.max(9, Math.round(rad * 0.85))}px Archivo, sans-serif`; c.fillText(shortName(p.n), X, Y + rad + 11); }
    c.globalAlpha = 1;
  });
  // bola
  c.beginPath(); c.arc(fx(LV.ball.x), fy(LV.ball.y), rad * 0.45, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#222"; c.lineWidth = 1.5; c.stroke();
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
/* ==== SHOWG: ganchos do jogo para o SHOW ==== */
function vezTxt() {
  if (!S || S.phase !== "draft" || !S.draft || typeof draftPicker !== "function") return null;
  const mi = draftPicker(S), m = S.managers && S.managers[mi]; if (!m || mi === myMi()) return null;
  return { who: m.team || m.name, txt: "está escolhendo no draft", av: typeof crestSVG === "function" ? crestSVG(tcrest(m), 34) : "", c: m.color || "#f5c542", dl: S.deadline };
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
    if (typeof vinheta !== "function") return;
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
  return aw + `<div class="endbar2">${h ? `<button class="btn gold big" data-a="rematch">${typeof ico === "function" ? ico("setas") : ""} Revanche</button><button class="btn" data-a="again">${esc(o.again || "Mudar as configurações")}</button>` : `<button class="btn gold big" data-a="askrematch">Pedir revanche</button><span class="small muted">o anfitrião começa com um toque</span>`}<button class="btn" data-a="sharecard">${typeof ico === "function" ? ico("balao") : ""} Compartilhar o resultado</button></div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest('[data-a="rematch"],[data-a="askrematch"],[data-a="sharecard"],[data-a="sharedl"],[data-a="sharego"],[data-a="shareclose"]'); if (!b) return;
  const a = b.dataset.a; e.stopPropagation(); e.preventDefault();
  if (a === "rematch" && typeof act === "function") act({ t: "rematch" });
  if (a === "askrematch" && typeof act === "function") { act({ t: "chat", txt: "🔁 Bora revanche!" }); b.disabled = true; b.textContent = "Pedido enviado"; }
  if (a === "sharecard") shareCard();
  if (a === "shareclose") { const m = document.querySelector(".sharem"); if (m) m.remove(); }
  if (a === "sharedl" && SHOW.card) { const l = document.createElement("a"); l.href = URL.createObjectURL(SHOW.card.blob); l.download = SHOW.card.name; document.body.appendChild(l); l.click(); l.remove(); }
  if (a === "sharego" && SHOW.card) { const f = new File([SHOW.card.blob], SHOW.card.name, { type: "image/png" }); navigator.share({ files: [f], title: SHOW.card.title, text: SHOW.card.text }).catch(() => { }); }
}, true);
function svgImg(svg) {
  return new Promise(res => {
    if (!svg) return res(null); let x = String(svg).trim(); if (!/xmlns=/.test(x)) x = x.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x);
  });
}
function cssv(n, d) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || d; }
async function shareCard() {
  let D; try { D = typeof shareData === "function" ? shareData() : null; } catch (e) { D = null; }
  if (!D) return;
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  const paper = cssv("--paper", "#0c0d10"), panel = cssv("--panel", "#14161c"), ink = cssv("--ink", "#f4f1ea"), acc = cssv("--acc", "#f7c948"), acc2 = cssv("--acc2", "#3fa9f5");
  const disp = cssv("--display", "Anton, sans-serif"), body = cssv("--body", "Archivo, sans-serif");
  try { await Promise.all([document.fonts.load(`90px ${disp}`), document.fonts.load(`700 30px ${body}`)]); } catch (e) { }
  const light = document.documentElement.classList.contains("light");
  // fundo: cor do tema, dois focos de luz, listras e granulado
  c.fillStyle = paper; c.fillRect(0, 0, W, H);
  const g1 = c.createRadialGradient(140, 120, 0, 140, 120, 760); g1.addColorStop(0, al(c, acc, .33)); g1.addColorStop(1, "transparent"); c.fillStyle = g1; c.fillRect(0, 0, W, H);
  const g2 = c.createRadialGradient(W - 80, H - 200, 0, W - 80, H - 200, 700); g2.addColorStop(0, al(c, acc2, .27)); g2.addColorStop(1, "transparent"); c.fillStyle = g2; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = light ? .05 : .04; c.fillStyle = ink; for (let x = -H; x < W; x += 46) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22, 0); c.lineTo(x + 22 + H, H); c.lineTo(x + H, H); c.fill(); } c.restore();
  c.save(); for (let i = 0; i < 9000; i++) { c.globalAlpha = Math.random() * .06; c.fillStyle = Math.random() < .5 ? "#000" : "#fff"; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); } c.restore();
  // moldura
  c.strokeStyle = acc; c.lineWidth = 6; c.globalAlpha = .9; rr(c, 30, 30, W - 60, H - 60, 34); c.stroke(); c.globalAlpha = 1;
  // logo
  const logo = await svgImg(D.logo); if (logo) { const lw = 430, lh = lw * (logo.height / logo.width || .48); c.drawImage(logo, (W - lw) / 2, 58, lw, lh); }
  // faixa
  let y = 300; c.font = `800 24px ${body}`; c.textAlign = "center"; const band = `RESULTADO FINAL  ·  ${new Date().toLocaleDateString("pt-BR")}${D.mode ? "  ·  " + D.mode.toUpperCase() : ""}`; const bw = c.measureText(band).width + 60;
  c.fillStyle = acc; rr(c, (W - bw) / 2, y - 34, bw, 50, 25); c.fill(); c.fillStyle = cssv("--on-acc", "#111"); c.fillText(band, W / 2, y);
  // troféu com a camisa do campeão
  y = 360; trophy(c, W / 2, y, 1.65); const av = await svgImg(D.winner && D.winner.av);
  c.save(); c.beginPath(); c.arc(W / 2, y + 92, 58, 0, Math.PI * 2); c.fillStyle = "#fffbea"; c.fill(); c.lineWidth = 6; c.strokeStyle = "#c8901a"; c.stroke(); c.clip(); if (av) c.drawImage(av, W / 2 - 50, y + 42, 100, 100); c.restore();
  // nome do campeão
  y = 700; c.fillStyle = ink; c.font = `400 ${fit(c, D.winner.name.toUpperCase(), disp, 120, W - 160)}px ${disp}`; c.fillText(D.winner.name.toUpperCase(), W / 2, y);
  c.font = `600 30px ${body}`; c.globalAlpha = .85; wrap(c, D.reason || "", W / 2, y + 56, W - 200, 38, 2); c.globalAlpha = 1;
  // classificação
  y = 820; const rows = (D.rows || []).slice(0, 6), mx = Math.max(1, ...rows.map(r => +r.v || 0));
  c.fillStyle = light ? "rgba(255,255,255,.75)" : "rgba(0,0,0,.35)"; rr(c, 80, y, W - 160, 70 + rows.length * 66, 26); c.fill();
  c.textAlign = "left"; c.font = `800 22px ${body}`; c.fillStyle = acc; c.fillText((D.unit ? "CLASSIFICAÇÃO · " + D.unit : "CLASSIFICAÇÃO").toUpperCase(), 116, y + 46);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], ry = y + 74 + i * 66;
    c.font = `400 40px ${disp}`; c.fillStyle = i === 0 ? acc : ink; c.textAlign = "center"; c.fillText(String(i + 1), 132, ry + 38); c.textAlign = "left";
    const im = await svgImg(r.av); if (im) c.drawImage(im, 166, ry, 50, 50);
    c.font = `700 30px ${body}`; c.fillStyle = ink; c.fillText(clip(c, r.name, 330), 232, ry + 36);
    const bx = 580, bw2 = 250, frac = Math.max(.04, (+r.v || 0) / mx); c.fillStyle = light ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.08)"; rr(c, bx, ry + 14, bw2, 22, 11); c.fill(); c.fillStyle = r.color || acc; rr(c, bx, ry + 14, bw2 * frac, 22, 11); c.fill();
    c.font = `400 34px ${disp}`; c.fillStyle = ink; c.textAlign = "right"; c.fillText(r.label != null ? String(r.label) : String(r.v), W - 116, ry + 38); c.textAlign = "left";
  }
  // gráfico da partida, ocupando o espaço que sobra
  const top = y + 70 + rows.length * 66 + 28, bot = H - 120, tl = D.tl;
  if (tl && tl.length > 1 && bot - top > 170 && typeof S !== "undefined" && S) {
    c.fillStyle = light ? "rgba(255,255,255,.75)" : "rgba(0,0,0,.35)"; rr(c, 80, top, W - 160, bot - top, 26); c.fill();
    c.textAlign = "left"; c.font = `800 22px ${body}`; c.fillStyle = acc; c.fillText("COMO FOI A PARTIDA", 116, top + 44);
    const L = 120, R = W - 120, T = top + 70, B = bot - 36, n = tl.length; let m2 = 1; tl.forEach(r => Object.values(r).forEach(v => m2 = Math.max(m2, v || 0)));
    c.strokeStyle = light ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.08)"; c.lineWidth = 2; for (let k = 0; k <= 3; k++) { const yy = T + (B - T) * k / 3; c.beginPath(); c.moveTo(L, yy); c.lineTo(R, yy); c.stroke(); }
    S.players.forEach(p => { if (!tl.some(r => r[p.pid] != null)) return; c.strokeStyle = p.color; c.lineWidth = 6; c.lineJoin = "round"; c.lineCap = "round"; c.beginPath(); tl.forEach((r, i) => { const xx = L + (R - L) * i / (n - 1), yy = B - (B - T) * (r[p.pid] || 0) / m2; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }); c.stroke(); const lx = R, ly = B - (B - T) * (tl[n - 1][p.pid] || 0) / m2; c.fillStyle = p.color; c.beginPath(); c.arc(lx, ly, 9, 0, Math.PI * 2); c.fill(); });
    c.font = `600 20px ${body}`; c.fillStyle = ink; c.globalAlpha = .6; c.textAlign = "center"; c.fillText(`${n} rodadas`, W / 2, bot - 8); c.globalAlpha = 1;
  }
  // rodapé
  c.textAlign = "center"; c.font = `700 26px ${body}`; c.fillStyle = ink; c.globalAlpha = .75; c.fillText("Jogue com os amigos: " + location.host, W / 2, H - 70); c.globalAlpha = 1;
  const blob = await new Promise(r => cv.toBlob(r, "image/png")); if (!blob) return;
  const name = (D.file || "resultado") + ".png", url = URL.createObjectURL(blob);
  SHOW.card = { blob, name, title: D.title || "Resultado", text: `${D.winner.name} venceu! ${D.reason || ""}`.trim() };
  const canShare = navigator.canShare && navigator.canShare({ files: [new File([blob], name, { type: "image/png" })] });
  const old = document.querySelector(".sharem"); if (old) old.remove();
  const m = document.createElement("div"); m.className = "sharem"; m.innerHTML = `<div class="sharebox"><img src="${url}" alt="Resultado"><div class="row">${canShare ? `<button class="btn gold big" data-a="sharego">Compartilhar</button>` : ""}<button class="btn ${canShare ? "" : "gold big"}" data-a="sharedl">Baixar a imagem</button><button class="btn ghost" data-a="shareclose">Fechar</button></div></div>`;
  m.addEventListener("click", ev => { if (ev.target === m) m.remove(); }); document.body.appendChild(m);
}
function al(c, col, a) { c.fillStyle = "#000"; c.fillStyle = col; const v = c.fillStyle; if (v[0] === "#") { const n = parseInt(v.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; } return v.replace(/rgba?\(([^)]*?)(,\s*[\d.]+)?\)/, (m, x) => `rgba(${x.split(",").slice(0, 3).join(",")},${a})`); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fit(c, t, f, max, w) { let s = max; c.font = `400 ${s}px ${f}`; while (s > 40 && c.measureText(t).width > w) { s -= 4; c.font = `400 ${s}px ${f}`; } return s; }
function clip(c, t, w) { t = String(t || ""); if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + "…").width > w) t = t.slice(0, -1); return t + "…"; }
function wrap(c, t, x, y, w, lh, max) { const ws = String(t).split(" "); let line = "", n = 0; for (let i = 0; i < ws.length; i++) { const tt = line ? line + " " + ws[i] : ws[i]; if (c.measureText(tt).width > w && line) { c.fillText(n === max - 1 ? clip(c, line + " " + ws.slice(i).join(" "), w) : line, x, y + n * lh); n++; line = ws[i]; if (n >= max) return; } else line = tt; } if (line && n < max) c.fillText(line, x, y + n * lh); }
function trophy(c, x, y, s) {
  c.save(); c.translate(x - 50 * s, y - 10 * s); c.scale(s, s);
  const g = c.createLinearGradient(0, 0, 100, 120); g.addColorStop(0, "#fff3b0"); g.addColorStop(.35, "#f7c948"); g.addColorStop(.7, "#c8901a"); g.addColorStop(1, "#8a6410");
  c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 24; c.shadowOffsetY = 10;
  c.fillStyle = g; c.strokeStyle = g; c.lineWidth = 7;
  c.beginPath(); c.moveTo(24, 8); c.lineTo(76, 8); c.lineTo(76, 36); c.bezierCurveTo(76, 58, 64, 70, 50, 72); c.bezierCurveTo(36, 70, 24, 58, 24, 36); c.closePath(); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.beginPath(); c.moveTo(24, 16); c.lineTo(12, 16); c.bezierCurveTo(10, 34, 18, 44, 28, 46); c.stroke();
  c.beginPath(); c.moveTo(76, 16); c.lineTo(88, 16); c.bezierCurveTo(90, 34, 82, 44, 72, 46); c.stroke();
  c.beginPath(); c.moveTo(45, 72); c.lineTo(55, 72); c.lineTo(57, 92); c.lineTo(43, 92); c.closePath(); c.fill();
  rr(c, 32, 91, 36, 8, 2); c.fill(); rr(c, 26, 99, 48, 17, 3); c.fill();
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(32, 14); c.bezierCurveTo(32, 40, 38, 56, 46, 64); c.stroke();
  c.restore();
}
/* ==== /SHOW ==== */
