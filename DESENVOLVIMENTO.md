# Continuidade do desenvolvimento de Torres Arcanas

Documento de transferência para Codex, Claude ou outro ambiente de desenvolvimento. Estado registrado em 13 de dezembro de 2026.

## Objetivo e histórico

O usuário pediu um jogo já jogável de arena com três torres por lado, cartas com habilidades, adversário controlado pelo computador, adaptação à estratégia humana e dificuldade crescente conforme ganha troféus. Depois especificou entrega em HTML.

Foi criada a identidade Torres Arcanas, com arena de fantasia, animais guerreiros, sprites e retratos próprios. A referência inicial de gênero foi Clash Royale. Os personagens e artes desta implementação são próprios.

O usuário pediu afastar as torres das pontes porque as tropas chegavam ao alvo muito rapidamente após atravessar. Essa alteração está aplicada.

O pedido desta entrega é guardar o projeto completo no GitHub com instruções que permitam continuar por outro agente.

## Funcionalidades implementadas

- Três torres por equipe, duas laterais e uma central.
- Campo com rio horizontal e duas pontes.
- Oito cartas, mão de quatro, indicação da próxima e ciclo de reposição.
- Regras de mana comuns ao humano e ao bot.
- Tropas terrestres, voadores, combate à distância e ataques em área.
- Meteoro, cura, lentidão e golpes especiais.
- Movimento pelas pontes, separação de tropas e desvio de torres.
- Bot com análise de ameaças, oportunidades de feitiços e histórico humano.
- Seis arenas com progressão e mudança de nome, avatar e tonalidade do cenário.
- Partidas de três minutos, mana dupla no último minuto e prorrogação.
- Coroas, barras de vida e tela de resultado.
- Pausa, desistência, instruções e edição da ordem inicial do baralho.
- Entrada por mouse, toque e teclado.
- Sons por Web Audio, com opção de silenciar.
- Progresso persistido no navegador.
- HTML final com todos os recursos incorporados.

## Arquitetura

Phaser 3.90 desenha com Canvas. Menus e interface usam DOM/CSS. JavaScript ES modules organiza as fontes. esbuild empacota o código.

Em src/engine.mjs, `new Battle(config, players, random)` cria uma simulação independente do navegador. A configuração pode sobrescrever parcialmente defaultConfig, inclusive os grupos towers e mana. Os limiares de mana usam segundos restantes. Cada jogador possui team, deck e mana próprios. As torres e o placar pertencem às equipes.

Para jogar contra o bot, use `createDuel(profile, random, config)` em src/bot.mjs. Essa função embaralha o baralho do bot, define rank e think, liga o controlador do jogador 0 e registra o histórico do jogador local 1. A função aleatória opcional é compartilhada pelo embaralhamento e pelas decisões. A cada passo, o motor atualiza tempo, mana e think, chama controllers e só então resolve pending. Ao aceitar `deploy(player, slot, x, y)`, o motor debita a mana, gira a mão e avisa os ouvintes de onPlay antes de criar efeitos e unidades. O ouvinte do duelo atualiza used e lanes de forma síncrona.

src/app.mjs avança a simulação em passos de 1/40 de segundo. src/view.mjs alimenta essa integração a partir do Phaser e desenha o estado. A renderização consome b.fx. Em simulações longas sem renderização, limpe essa fila, como fazem os testes.

A interface usa ready, play e end. Um modal aberto pausa o avanço da batalha. Ao ocultar a página, visibilitychange abre o menu de pausa.

O objeto global ART contém as imagens como data URLs. build.mjs preenche o template com CSS, Phaser, ART e JavaScript e inclui licenças. Mudanças feitas apenas em index.html serão sobrescritas no próximo build.

## Mundo e regras

O mundo lógico ocupa 1000 por 1000 unidades. O time 0 é o bot vermelho e o time 1 é o humano azul.

O array towers guarda primeiro as três torres do bot e depois as três humanas. Dentro de cada grupo, os índices locais 0 e 1 são as laterais e 2 é a central.

As pontes estão em x=250 e x=750. O rio fica centrado em y=500. A regra de cruzamento terrestre mantém tropas na faixa de 52 unidades de cada ponte. Voadores atravessam diretamente.

Torres laterais têm 2000 de vida e centrais 3200. Uma lateral vale uma coroa. A central define o placar em três e encerra a partida. Ao acabar o tempo, vence a vantagem em coroas. Um empate inicia 45 segundos de prorrogação. A primeira vantagem em coroas vence. Ao final dela, vence a maior soma de vida das torres. Igualdade resulta em empate.

Mana começa em 6, com máximo de 10. A recarga normal é uma unidade a cada 2,45 segundos. Nos últimos 60 segundos e na prorrogação a taxa dobra. A dificuldade não multiplica atributos de tropas ou torres.

Tropas podem ser colocadas até y=442 pelo bot e a partir de y=558 pelo humano. Feitiços aceitam todo o campo. adjustDrop desloca posições sobre torres aliadas para um espaço livre e ajusta posições na borda do rio.

Ao usar uma carta, ela vai para o fim do baralho. A carta do índice 4 substitui o slot utilizado. Os demais slots da mão permanecem.

## Cartas

| ID | Carta | Mana | Habilidade |
| --- | --- | --- | --- |
| 0 | Lupus | 3 | Espadachim terrestre com primeiro golpe em dobro |
| 1 | Íris | 3 | Arqueira que atinge terra e ar, terceira flecha em dobro |
| 2 | Granito | 5 | Tanque que só ataca torres e explode ao morrer, causando dano terrestre |
| 3 | Meteoro | 4 | Cai após 0,5 s, causa 370 em tropas e 135 em torres |
| 4 | Morcegos | 2 | Quatro voadores frágeis que atacam terra e ar |
| 5 | Nival | 4 | Gelo em área, terra e ar, lentidão de 40% por 1,7 s |
| 6 | Bambu | 4 | Golpe terrestre de bastão em área ao redor |
| 7 | Seiva | 2 | Quatro pulsos de 80 de cura para tropas aliadas na área |

O registro cards em src/cards.mjs contém atributos, alvos, ataques, efeitos, feitiços, arte e preferências táticas. A matriz de respostas continua no controlador do bot até a Fase 4. Os IDs se relacionam aos recortes c0 a c7, aos sprites u0, u1, u2, u4, u5 e u6, ao perfil salvo e à matriz de respostas do bot.

As unidades usam sprites estáticos animados por deslocamento, rotação e escala. Efeitos são desenhados pelo motor. As artes originais estão em generated_images/. atlas.sh refaz os recortes usando ImageMagick. O build normal usa somente assets/ e não precisa executar esse script.

## Bot adaptativo

A IA é heurística, com pontuação de ações, aleatoriedade e histórico de pesos decrescentes. Não usa modelo de linguagem ou treinamento externo.

O bot considera suas quatro cartas e seu saldo de mana, tropas visíveis, vida das torres, ameaças por corredor e oportunidades de feitiços. Favorece respostas a voadores, tanques, enxames, grupos feridos e torres que podem ser finalizadas.

used guarda frequências recentes das cartas humanas. A cada jogada, pesos antigos são multiplicados por 0,94 e a carta usada recebe mais 1. lanes guarda a preferência por corredor com decaimento de 0,86. O bot usa esses valores para escolher respostas e pressionar o corredor menos utilizado.

Níveis superiores reduzem o ruído da decisão, aumentam a influência do histórico e encurtam o intervalo entre ações. Também favorecem tanque com suporte. As regras de mana, ciclo e atributos são compartilhadas com o jogador.

Os intervalos base entre ações são 10,45, 8,85, 7,95, 6,75, 4,2 e 1,2 segundos. Urgência, aleatoriedade, mana dupla e oportunidades de suporte alteram o intervalo real.

O balanceamento foi explorado por simulações simples. A dificuldade ainda precisa de avaliação humana com estratégias variadas, principalmente após a mudança das torres.

## Arenas e troféus

| Arena | Troféus mínimos | Nome | Bot |
| --- | --- | --- | --- |
| 1 | 0 | Vale Verde | Rúbio |
| 2 | 90 | Bosque Dourado | Faísca |
| 3 | 210 | Selva de Jade | Jade |
| 4 | 360 | Vale do Ocaso | Leonis |
| 5 | 540 | Floresta Lunar | Sombra |
| 6 | 750 | Pico Arcano | Drako |

Vitória soma 30 troféus. Derrota retira até 12, respeitando o piso da arena alcançada. Empate não altera troféus. Desistência conta como derrota.

As arenas reutilizam geometria e cenário com alteração de tonalidade. Não há desbloqueio ou aumento de atributos de cartas por arena.

## Afastamento das torres

Na Fase 0 as laterais passaram de y=208/792 a 160/840 e as centrais de 175/825 a 100/900.
Da margem lógica (442/558) ao centro da lateral são 282 unidades, ante 234. O alcance lateral passou de 206 para 225. A central mantém 216.
A velocidade recebe o fator 0,75 na implantação. Os valores de referência das cartas continuam em cards.

A projeção vertical preserva o rio no centro do mapa e dá espaço entre a central inferior e a mão. O cronômetro fica no canto superior direito. O bot pode colocar Granito atrás e ao lado da central, na direção da ponte escolhida.

## Persistência

src/app.mjs procura torres-arcanas-v2 em localStorage. Quando a chave está ausente, lê torres-arcanas-v1. O aplicativo grava o resultado na chave v2 e conserva a v1 original.

A função pura migrate(raw) em src/profile.mjs aceita JSON ou objeto e entrega version 2. trophies, wins e played são inteiros finitos não negativos. muted é booleano. deck contém oito IDs inteiros distintos dentro do catálogo. used acompanha o tamanho de cards e lanes tem duas entradas. A migração corta excessos, preenche pesos ausentes com 1 e restaura o padrão de cada campo inválido. Um JSON ilegível restaura o perfil padrão.

O progresso fica no navegador e na origem. Outra hospedagem pode apresentar perfil novo. Não há sincronização em conta, exportação de perfil ou salvamento de partida em andamento.

## Testes e evidências

npm test executa verify.mjs e golden.mjs. Cobre troféus, proteção de arena, mana, ciclo, feitiços, cura, vitória pela central, prorrogação, empate, 82 rotas e derrota contra cada um dos seis níveis ao ficar sem jogar.

O conjunto também verifica perfis, recursos independentes por jogador e configuração de partida. golden.mjs usa a estratégia 2 de tools/strategy.mjs e as sementes 100 e 101 em cada um dos seis níveis. A referência em golden.json foi registrada após o ajuste de ritmo da Fase 0. Cada hash SHA-256 cobre resultado, placar, tempo, mana, vida das torres, total de tropas e somas de suas coordenadas e vida. Preserve o arquivo durante refatorações.

smoke.cjs abre o HTML por interceptação local, verifica erros de página, migração e sobreposição das barras de vida com HUD e cronômetro. Em 390×844, 844×390 e 1440×900 percorre menus, troca cartas, recarrega, inicia uma partida, gasta mana, pausa, retoma e desiste. Em 720×920 verifica o layout inicial.

Os roteiros foram executados em Chromium Linux com emulação mobile. Não houve validação em aparelho físico Android ou iOS. A instalação e os caminhos necessários estão no README.

balance.mjs compara três estratégias simples com gerador aleatório reproduzível. As taxas resultantes são exploratórias e não representam a dificuldade para jogadores humanos.

## Problema conhecido de entrega mobile

O usuário recebeu links para o HTML e depois para um ZIP. Relatou que o link de arquivo da conversa não abria no app Arquivos.

A prévia privada do Cloud pediu login no ChatGPT. O usuário relatou erro 400 depois de autenticar. Localmente foi confirmado que a porta 3000 entregava os mesmos bytes de index.html. Uma requisição externa sem autenticação retornou HTTP 401. A causa do erro 400 da sessão não foi diagnosticada.

O Pages publica index.html a partir de main. O workflow verifica as regras, os replays e a equivalência do build antes do deploy. As alterações em branches de desenvolvimento aguardam integração na main. A validação em aparelho físico continua pendente.

O HTML é autocontido e pode funcionar offline quando aberto como página em navegador compatível. A prévia de arquivos do iOS pode restringir JavaScript. A abertura local universal no mobile não foi validada.

## Pendências para desenvolvimento

- Validar no celular pelo Pages após a integração na main.
- Avaliar balanceamento com jogadores após afastar torres.
- Consolidar regras CSS acumuladas e melhorar legibilidade em alterações futuras.
- Medir desempenho com enxames, pois separação de tropas percorre pares.
- Revisar acessibilidade, foco dos menus e áreas de toque.
- Definir com o proprietário a licença do código e das artes.

Multiplayer, backend, baús, raridades, loja, melhorias de cartas, desbloqueios, PWA e service worker ainda não foram implementados.

## Ideias já sugeridas

| Personagem | Habilidade proposta | Mana sugerida |
| --- | --- | --- |
| Dragão Vulcânico | Fogo em área | 5 |
| Rinoceronte de Ferro | Investida com empurrão | 4 |
| Lobo Espectral | Invisibilidade até atacar | 3 |
| Titã Ancestral | Escudo para aliados | 6 |
| Fênix Solar | Um renascimento | 5 |

São propostas. Acrescentar cartas exige considerar IDs, persistência, ciclo, artes e respostas do bot.

## Como retomar

1. Leia README, este documento e ROADMAP.md, que contém a auditoria e as fases planejadas.
2. Instale com npm ci e execute npm test.
3. Reproduza a pendência escolhida antes de mudar regras.
4. Edite src/ e use npm test durante a fase.
5. No portão, execute npm run build e node smoke.cjs, examine as capturas e versione o HTML.
6. Atualize este documento quando mudar comportamento ou resolver pendências.
7. Ao publicar, confirme acesso na sessão e no aparelho adequados ao usuário.

As fontes, artes de execução e imagens originais foram preservadas no repositório. node_modules e arquivos temporários do ambiente ficam fora do versionamento.
