/* textos do guia "Como jogar" (as regras de cada modo ficam em HELP, no app.js) */
const GUIA = { k: "kings", nome: "The Kings Game", abas: () => [{ k: "kings",
  obj: "Monte um time com jogadores da Kings League e ganhe o campeonato. São partidas de <b>40 minutos</b>, com carta secreta, pênalti do presidente e regras que mudam no meio do jogo.",
  tp: "Como é uma partida, do começo ao fim",
  passos: [
    ["Monte o elenco", "No leilão, os jogadores aparecem um por vez e leva quem pagar mais. No draft, cada um escolhe na sua vez."],
    ["Arrume o time", "Escolha a formação e o estilo. O botão Auto monta a melhor escalação para você."],
    ["Tire a carta secreta", "Antes de cada jogo você tira uma carta às cegas. Só você sabe qual é."],
    ["Jogue ao vivo", "A bola rola sozinha. Você usa a carta, troca o estilo e pede o pênalti do presidente na hora certa."],
    ["Suba na tabela", "Os melhores vão para o mata-mata, e de lá sai o campeão."]],
  ex: ["Usando a carta na hora certa", "Você tirou o <b>Gol Dobro</b> e está perdendo por 1 gol aos 30 minutos.", "A janela das cartas vai de 23' a 36', então ainda dá. Use agora, e um gol pode virar o jogo. Depois dos 36' a carta não serve mais."],
  dicas: ["Primeira vez? Faça a <b>partida-treino</b> na página inicial. Ela para em cada regra nova e explica.", "No leilão, guarde dinheiro para um bom goleiro. Todo elenco precisa de um.", "O pênalti do presidente só vale uma vez por jogo e até os 36'. Não deixe passar."],
  partes: HELP.map(h => [h[1], h[2], h[0]]) }] };
