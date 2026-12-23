// caixa de cartas + pênalti com força/espera + shootout de 5 segundos
const E = require('../src/engine.js'); E.setPlayers(require('../src/players.json'));
let now = 1e12; const S = E.newGame('ABCD','h1','V','F','online');
E.applyAction(S,{t:'settings',v:{total:8,squad:10}},0,true,now); E.applyAction(S,{t:'start'},0,true,now);
let g=0; while(S.phase!=='season'&&g++<200000){now+=400;E.marketTick(S,now); if(S.phase==='trade')E.applyAction(S,{t:'tclose'},0,true,now); if(S.phase==='auction'&&g%50==0)E.applyAction(S,{t:'autofill'},0,true,now);}
const f = E.roundFixtures(S)[0]; let fail=0; const ok=(c,m)=>{ if(!c){fail++;console.log('FALHOU',m);} };
// a caixa: humano escolhe, rival não pode pegar a mesma
{ const M = E.newMatch(S,f); E.attachRosters(S,M); M.t.forEach(T=>T.cpu=false);
  ok(M.pending && M.pending.k==='draw', 'começa com a caixa'); ok(M.t[0].card===null,'sem carta antes');
  ok(E.matchAction(M,0,{t:'mchoice',f:'draw',v:3},now),'pegou 3'); ok(!E.matchAction(M,1,{t:'mchoice',f:'draw',v:3},now),'não pega a mesma');
  ok(!E.matchAction(M,0,{t:'mchoice',f:'draw',v:4},now),'só uma'); ok(E.matchAction(M,1,{t:'mchoice',f:'draw',v:7},now),'rival 7');
  ok(!M.pending && M.t[0].card===M.t[0].cards[0].k && M.t[0].cards[0].slot===3,'cartas entregues'); }
let pen={gol:0,defesa:0,fora:0}, so={ok:0,n:0}, cards={}, draws=0, goals=0, n=300;
for (let i=0;i<n;i++){ const M = E.newMatch(S,f); E.attachRosters(S,M);
  let k=0; while(M.status==='playing'&&k++<20000) E.stepMatch(M, Date.now(), true);
  goals+=M.score[0]+M.score[1];
  ok(M.status==='done','terminou'); M.ev.forEach(e=>{ if(e.type==='draw') draws++; if(e.type==='card') cards[e.card]=(cards[e.card]||0)+1; });
  (M.penLog||[]).forEach(x=>pen[x.res]++); (M.soLog||[]).forEach(x=>{so.n++; if(x.ok) so.ok++;}); }
console.log('gols/jogo',(goals/n).toFixed(2),'caixas',draws/2/n,'pênaltis',JSON.stringify(pen),'conv',(pen.gol/(pen.gol+pen.defesa+pen.fora)).toFixed(2),'| shootouts',so.n,'conv',(so.ok/so.n).toFixed(2));
console.log('cartas',JSON.stringify(cards));
// odds de pênalti: comparações básicas
const o = (z,pw,d,w)=>{ const r=E.penOdds(z,pw,d,w,80,80,false,60); return ((1-r.miss)*(1-r.save)).toFixed(2); };
console.log('canto alto bom x goleiro pulou certo', o(0,75,0,0), '| x pulou errado', o(0,75,2,0), '| x esperou', o(0,75,0,1), '| fraco baixo x esperou', o(3,30,0,1), '| meio x pulou', o(4,70,0,0), '| meio x esperou', o(4,70,1,1), '| forte demais alto', o(0,97,2,0));
// shootout: cenários
const sc=(a,k)=>{ const tr=E.soTrack(a,k); return E.soOdds(tr,80,80); };
console.log('chute cedo de longe', JSON.stringify(sc([{t:0.6,a:'sl'}],[])));
console.log('chute perto, goleiro parado', JSON.stringify(sc([{t:4.2,a:'sl'}],[])));
console.log('chute perto, goleiro saiu', JSON.stringify(sc([{t:4.2,a:'sr'}],[{t:1.5,a:'out'}])));
console.log('drible na saída', JSON.stringify(sc([{t:3.0,a:'dl'},{t:3.6,a:'sr'}],[{t:1.2,a:'out'}])));
console.log('cavadinha com saída', JSON.stringify(sc([{t:3.4,a:'cav'}],[{t:1.0,a:'out'}])));
console.log('nada', JSON.stringify(sc([],[{t:1,a:'out'}])));
console.log(fail?'FALHAS '+fail:'ok kbox');
