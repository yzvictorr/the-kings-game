// quem ganhou, para o ranking da resenha: cada campeonato vale uma partida. Bot fica na tabela, mas não pontua.
// Na temporada completa, o Split termina e a sala já passa para a escolha da Kings Cup (fase "keep")
const JOGO_CONTA = "kings";
function resultado(S) {
  const se = S.season, F = S.phase === "done" && se && se.champion != null ? finalOrder(S) : S.phase === "keep" && S.history && S.history.length === 1 ? S.history[0].final : null;
  return F && F.map((mi, i) => ({ m: S.managers[mi], pos: i + 1 })).filter(x => x.m && !x.m.cpu).map(x => ({ pid: x.m.pid, nome: x.m.name, pos: x.pos }));
}
