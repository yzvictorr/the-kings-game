# The Kings Game ⚽👑

Jogo de leilão e draft com jogadores da **Kings League**: Brasil, Espanha, México, Itália, Alemanha, França e MENA. Dá pra escolher uma liga só ou misturar várias num leilão mundial, pra jogar online com os amigos, cada um no seu celular. Os times se montam no leilão ou no draft e depois jogam o campeonato com as regras da Kings League: escalonado, cartas secretas, pênalti do presidente, gol em dobro, dado, match ball e shootouts.

🌐 **Jogar:** https://thekingsgame.vercel.app

🧱 **Todos os jogos da turma:** https://central-da-resenha.vercel.app (o botão no topo da página inicial leva até lá)


## Partida ao vivo (regras da Kings)

- **Caixa de cartas:** antes do apito, cada técnico tira uma carta secreta da caixa às cegas (baralho de 10: Gol Dobro x2, Shootout x2, Star Player x2, Suspensão, Pênalti, Pênalti Reverso e Coringa). Só quem tirou vê a carta; o rival vê o verso até ela ser usada. Janelas: 5' a 17' e 23' a 36'.
- **Pênalti:** quem bate escolhe o canto e para a barra de força (o ponto bom fica no verde; a barra é mais lenta para quem tem mais pontaria). O goleiro escolhe o lado e se pula antes ou espera a batida. Os dois veem o histórico do outro na partida.
- **Shootout:** 5 segundos saindo do meio-campo. O atacante dribla, chuta num canto ou dá cavadinha na hora que quiser; o goleiro decide quando sair e que lado fechar. As duas jogadas são feitas ao mesmo tempo e o replay mostra quem acertou o tempo.
- **Táticas:** antes do jogo dá pra trocar a formação pelos botões (os jogadores vão para as vagas que combinam mais com eles), arrastar ou tocar para trocar de posição com o banco, e ver a força de ataque, meio e defesa mudando na hora.

## Partida-treino guiada
Botão na página inicial. Monta dois elencos parelhos, começa uma partida contra um robô e pausa em cada regra nova (carta secreta, escalonado, pênalti, gol dobro, dado, match ball e shootout) para explicar o que dá para fazer.

## Modos
- **Leilão** (ordem aleatória, com botão Passar) ou **Draft**: 6 wild cards com propostas fechadas, duelos, sorteio da ordem e draft em cobrinha.
- **Split**: grupo único. Os 7 primeiros vão ao mata-mata, com o 1º direto na semi.
- **Kings Cup**: dois grupos e 1 jogo desafio por time. O grupo que vencer mais desafios leva 4 vagas e o 1º dele vai direto à semi.
- **Temporada completa**: o Split e depois a Kings Cup. Cada time mantém 6 WC e até 3 jogadores; o resto volta pro draft.
- Opcionais: mercado de técnicos e presidentes, mercado de trocas e overall escondido.
- Jogos simultâneos ao vivo, com botão **Pronto** e timer de 1 minuto.

## Estúdio do clube
No **Perfil**, cada um monta a cara do seu time, e ela vai junto para as salas:
- **Identidades prontas** e paletas de cores para começar, ou o botão **Sortear**.
- **Escudo:** várias composições (nome no anel, no topo, na vertical, em fita, na diagonal, letreiro sem escudo, só a sigla), formatos, desenhos de fundo, bordas, estrelas, 18 mascotes e 47 símbolos.
- **Uniformes** principal e reserva: desenho da camisa, gola, mangas, calção e meias, patrocínio, letra do nome e do número e marca-d'água com a sigla ou o símbolo.
- **Combinar:** 8 jeitos de juntar a sigla com o símbolo, um segundo desenho por cima do primeiro e até 5 itens extras no escudo e em cada camisa, com posição, tamanho, giro e cor.
- **Torcida** com as cores do clube e visuais salvos para trocar quando quiser.
- Quem tinha um escudo salvo do editor antigo continua com ele: as cores e os desenhos são mantidos.

## Fotos
- As cartas mostram a foto oficial de cada jogador, e de técnicos e presidentes tiradas do [Kings League Scout](https://klscout.netlify.app/). Os presidentes que só aparecem em foto de grupo no site oficial ganham um recorte só com eles. Quem não tem foto aparece com a silhueta preta, igual ao site oficial da Kings.
- O administrador ainda pode trocar qualquer foto pela tela ⚙️ Adm.

## Fim da partida
Quando a temporada tem campeão, o título aparece em tela cheia, com o escudo do clube no troféu 3D. Quem está vendo a partida ao vivo só recebe a cena depois do apito. Um toque pula.

No fim da partida, o botão **Mandar o resultado no WhatsApp** gera uma imagem com o placar da final, o artilheiro e o craque. Na primeira partida, dicas curtas aparecem na hora certa (dá para desligar).

## Modo claro e escuro
Modo claro e modo escuro: o botão fica no topo, também no celular e durante a partida. A escolha fica guardada no aparelho.

## Como jogar e novidades 📖
O botão de regras abre o guia do jogo: a partida passo a passo, um exemplo, dicas e as regras completas. O megafone no topo da página inicial mostra o que mudou em cada atualização, com um ponto vermelho enquanto houver novidade não vista.
- `src/guia-texto.js`: os textos do guia deste jogo.
- `src/novidades.json`: a lista de atualizações, da mais nova para a mais antiga. **Toda publicação ganha uma entrada aqui**: `d` é a data, `t` o título e `i` os itens. O `build.py` copia para `docs/novidades.json`, que a Central da Resenha lê.
- `src/guia.js`: a janela, igual nos 9 jogos. Mudou num, copie para os outros.

## Conta e ranking da resenha 🏅
O login (Discord ou Google) é feito uma vez na Central e vale aqui. Quando a partida acaba, o servidor da sala manda o resultado para o servidor de contas, que fica no Prancheta, e a tela mostra os pontos. Sem conta dá para jogar igual, só não pontua.
- Cada campeonato que termina vale uma partida (Split, Kings Cup ou temporada da carreira). Bot não pontua.
- **Perfil**: escudo, uniformes, salas e títulos ficam salvos na conta da resenha (`/conta/perfil`). A conta antiga (Google ou e-mail, no Firebase) continua funcionando e nada foi apagado dela.
- **Juntar as contas**: quem está nas duas vê um cartão para juntar, no começo e no perfil. O visual da conta antiga vale, e títulos, temporadas e salas somam. Nunca junta sozinho, porque num celular emprestado a conta aberta pode ser de outra pessoa.
- O administrador continua entrando pela conta antiga, que é a que o Firebase conhece.
- `src/placar.js`: diz quem ganhou neste jogo. `src/conta-sala.js` (servidor) e `src/conta.js` (site) são iguais nos jogos com conta: mudou num, copie para os outros.
- A ligação com o Prancheta é interna do Cloudflare (`services`, no `wrangler.jsonc`), sem endereço na internet. **O servidor do Prancheta precisa ser publicado antes**, senão a publicação deste falha.
- As regras dos pontos estão no README do Prancheta. Teste: `node tests/test_contas.js`, lá.

## Logo
A coroa dourada na frente das cartas pretas, nas cores do jogo. O desenho fica em `src/app.js` (`MARCA` e `KLOGO`) e os ícones em `src/icons/` e `docs/`.

## Leilão, camarotes e modo streamer 🎭
- **Relógio:** um lance não devolve o tempo inteiro. Com menos de 5 segundos, volta para 5; depois de 5 lances assim, volta para 3 (`esticaLote`, em `src/engine.js`). Vale para jogadores e para técnicos e presidentes.
- **Tática no leilão:** formação, estilo e posições mudam a qualquer momento, com as vagas abertas aparecendo no campo.
- **Cortina:** fecha na venda e abre com a carta do próximo jogador chegando. O vermelho do teatro aparece só no leilão.
- **Sala de espera:** um camarote por time, com o uniforme (`src/espera.js`).
  Não há uma segunda lista de nomes: o escudo, a coroa e o botão de tirar ficam junto de cada camarote.
- **Fotos dos presidentes:** `src/recortes.py` mede a cabeça de cada pessoa e grava `src/recortes.json`, para todas saírem do mesmo tamanho, como nas fotos dos jogadores. No Brasil, quem aparece em grupo é separado do vizinho por um contorno. Lá fora, a liga não diz quem é quem nas duplas, então a foto mostra o grupo (`src/fotos_presidentes.json`).
- **Modo streamer:** além do código da sala, cobre a carta secreta, as propostas do draft e o canto do pênalti. Tocar na tampa mostra por 3 segundos. A lista fica em `src/segredos-lista.js` e o resto em `src/segredo.js`, igual nos jogos que usam.
- O visual novo fica em `src/pele.css` e `src/pele.js`, por cima do estilo de base. O outro modo de luz mantém o visual antigo.
- Teste: `node tests/test_leilao.js`.

## Leveza no celular 📱
- `temhas.py` troca, na hora do build, cada regra `:has()` do CSS por uma classe posta por um script pequeno. Com `:has()`, até o relógio andando fazia o celular recalcular a página inteira.
- A largura da tela fica guardada em `LARG` e só muda no `resize`. Não leia `innerWidth` dentro de timer.
- Brilhos e barras que se repetem animam com `translate` e `scale`, nunca com `left` ou `width`.
