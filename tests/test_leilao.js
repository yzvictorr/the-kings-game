// relógio do lance no fim e tática durante o leilão
const fs = require("fs"), path = require("path"), E = require(path.join(__dirname, "../src/engine.js"));
E.setPlayers(JSON.parse(fs.readFileSync(path.join(__dirname, "../src/players.json"))));
const ok = (c, m) => { if (!c) { console.error("FALHOU: " + m); process.exit(1); } };
let t = Date.now(); const S = E.newGame("LT", "a", "Ana", "Ana FC", "online");
E.applyAction(S, { t: "join", pid: "b", name: "Bia", team: "Bia FC" }, -1, false, t);
E.applyAction(S, { t: "settings", v: { total: 2, squad: 8 } }, 0, true, t); E.applyAction(S, { t: "start" }, 0, true, t);
const abre = () => { for (let i = 0; i < 60 && !(S.auction && S.auction.lot); i++) { t += 500; E.marketTick(S, t); } return S.auction.lot; };
let L = abre(); const d0 = L.deadline;
ok(E.applyAction(S, { t: "bid", amount: 1 }, 0, true, t + 1000) && L.deadline === d0, "lance cedo não mexe no relógio");
let now = L.deadline - 500, v = 1; const voltas = [];
for (let i = 0; i < 9; i++) { ok(E.applyAction(S, { t: "bid", amount: ++v }, (i + 1) % 2, true, now), "lance " + i); voltas.push(L.deadline - now); now = L.deadline - 200; }
ok(voltas.join() === "5000,5000,5000,5000,5000,3000,3000,3000,3000", "voltas: " + voltas);
E.marketTick(S, L.deadline + 1); ok(!S.auction.lot, "fechou o lote");
// compra alguns e arruma a tática
t = now + 5000; for (let k = 0; k < 7; k++) { L = abre(); if (!L || S.phase !== "auction") break; E.applyAction(S, { t: "bid", amount: 1 }, 0, true, t); t = L.deadline + 1; E.marketTick(S, t); }
const m = S.managers[0], T = E.tacParcial(S, 0); ok(m.roster.length >= 3, "tem elenco"); T.form = "3-1-2"; T.style = "contra";
const k = T.slots.findIndex(x => x != null), vz = T.slots.findIndex((x, i) => i !== k && x == null), al = vz >= 0 ? vz : (k + 1) % 6, id = T.slots[k]; T.slots[k] = T.slots[al]; T.slots[al] = id;
ok(E.applyAction(S, { t: "tac", tac: T }, 0, true, t), "aceita tática no leilão");
ok(!E.applyAction(S, { t: "tac", tac: Object.assign({}, T, { slots: [999999, null, null, null, null, null] }) }, 0, true, t), "recusa jogador de fora");
ok(E.tacParcial(S, 0).slots[al] === id, "posição fica depois de desenhar de novo");
E.applyAction(S, { t: "autofill" }, 0, true, t); ok(S.phase === "season", "temporada");
ok(m.tac.form === "3-1-2" && m.tac.style === "contra" && m.tac.slots[al] === id && m.tac.slots.every(x => x != null) && m.tac.gk != null, "tática do leilão vale na temporada, completa");
console.log("ok leilão: lance no fim e tática");
