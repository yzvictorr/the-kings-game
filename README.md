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

## Logo
A coroa dourada na frente das cartas pretas, nas cores do jogo. O desenho fica em `src/app.js` (`MARCA` e `KLOGO`) e os ícones em `src/icons/` e `docs/`.
