window.PELE_BASE="dark";
window.PINTA_NOVO=function(D){
  if(typeof S==="undefined"||!S)return;
  D.querySelectorAll("main .stage").forEach(function(st){
    if(st.closest(".live")||st.dataset.pele||!st.classList.contains("vazio")&&(!st.querySelector(".pcard")||!st.querySelector(".bidnow")))return;st.dataset.pele=1;var c=st.closest(".card");if(!c)return;c.classList.add("palco");
    var ck=st.querySelector(".clock"),r=D.createElement("div");r.className="relogio";if(ck){r.appendChild(ck);st.appendChild(r)}
    var lot=S.auction&&S.auction.lot,cab=["#2b1a12","#4a2a16","#1a1210","#6b3f1d","#33231c","#8a5a2b","#20140f","#54331c"];if(c.querySelector(".plateia"))return;lot=lot||{bidder:-1};
    c.insertAdjacentHTML("beforeend",'<div class="plateia">'+S.managers.map(function(m,i){var on=lot.bidder===i,cr=crestSVG(tcrest(m),30);
      return '<div class="gp '+(on?"on":"")+'"><span class="pla">'+(on?lot.bid:cr)+'</span><svg class="co" viewBox="0 0 120 92"><path d="M4 92C6 58 24 50 44 46H76C96 50 114 58 116 92Z" fill="'+m.color+'" stroke="#120705" stroke-width="3"/><path d="M4 92C6 58 24 50 44 46H76C96 50 114 58 116 92Z" fill="#000" opacity=".38"/><path d="M48 50V36H72V50Z" fill="#8a5a3c"/><path d="M36 24C36 4 84 4 84 24C86 42 76 50 60 50C44 50 34 42 36 24Z" fill="'+cab[i%8]+'" stroke="#120705" stroke-width="3"/></svg><b>'+esc(m.team)+'</b></div>'}).join("")+"</div>");
  });
};
// pele: o visual novo do jogo. Vale no modo em que ela foi desenhada (PELE_BASE); no outro modo de luz fica o visual antigo.
(function () {
  const H = document.documentElement, B = window.PELE_BASE;
  const liga = () => H.classList.toggle("nova", !B || H.classList.contains("light") === (B === "light"));
  liga(); new MutationObserver(() => { const a = H.classList.contains("nova"), b = !B || H.classList.contains("light") === (B === "light"); if (a !== b) liga(); }).observe(H, { attributes: true, attributeFilter: ["class"] });
  let oc = 0; const pinta = () => { oc = 0; if (H.classList.contains("nova") && window.PINTA_NOVO) try { PINTA_NOVO(document); } catch (e) { console.error("pele", e); } };
  new MutationObserver(() => { if (!oc) { oc = 1; (document.hidden ? setTimeout : requestAnimationFrame)(pinta, 16); } }).observe(document.body, { childList: true, subtree: true }); pinta();
})();
