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

Phaser 3.90 usa Phaser.AUTO, com WebGL ou Canvas. Acrescente `?renderer=canvas` para forçar Canvas. Menus e interface usam DOM/CSS. JavaScript ES modules organiza as fontes. esbuild empacota o código.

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

## Animação articulada (Fase 3)

Em `src/rig.mjs`, cada entrada de `rigs` escolhe um molde em `templates`. O molde define a hierarquia, a distância por ciclo de passada, o tempo de preparação e recuperação e as trilhas compartilhadas. Bípede atende Lupus, Íris, Nival e Bambu. Granito usa o pesado e Morcegos usa o voador. Miniatura e flutuante poderão herdar um molde com spread e trocar a hierarquia e os clipes necessários na Fase 4.

`src/puppet.mjs` cria um Container com imagens filhas em ordem de desenho. Calcula a posição, a escala e a rotação das juntas de pai para filho, mesmo quando o filho aparece atrás do pai. O pivô fica na junta. O parâmetro de montagem é absoluto na pose neutra, com o chão em (0,0), eixo y para baixo e 100 unidades por altura de referência. A escala horizontal do Container recebe o sinal de `u.dir`. Mantemos uma única vista 3/4.

As trilhas usam `[tempo, graus, dx, dy, escalaX, escalaY]`. A interpolação é cúbica suave entre as chaves. O tempo normalizado vai de 0 a 1, com a preparação do ataque de −1 até 0. As poses se misturam por 100 ms. Cauda, capa, orelhas e chapéus seguem a rotação do pai com atraso exponencial. Para Íris, a corda e a flecha acompanham os pontos do arco e da mão. O bastão de Bambu completa o giro durante o ataque. Nival ergue o cajado e Granito desfere uma pancada com o punho.

`src/view.mjs` observa somente o estado disponível para desenhar. A entrada usa `wait` para a queda e a compressão. Em caminhada o avanço da passada é a distância real percorrida dividida por `stride`, inclusive sob lentidão. Com alvo vivo ao alcance, a preparação usa `cool` abaixo de `wind`. O incremento de `hits` marca o impacto no primeiro quadro que observa o golpe ou disparo. Sem preparação disponível, o impulso é imediato e a recuperação dura 65% do tempo usual. O recuo acionado por `flash` se soma à pose para preservar golpes simultâneos. Quando a unidade sai da simulação, a cena guarda só a montagem visual por 440 ms de queda com perda de opacidade. A troca de batalha limpa corpos remanescentes. As imagens u* continuam no fantasma e substituem o rig se faltar uma textura ou definição.

### Como montar outra tropa

1. Use o sprite aprovado e a folha de referência. Gere uma folha transparente com margens, juntas arredondadas e as partes isoladas. Guarde o PNG sem alterações em `generated_images/parts-<nome>.png`.
2. Em `atlas.sh`, acrescente uma chamada `parts nome ID head:LxA+X+Y ...` com as caixas da folha. Execute `bash atlas.sh --parts`. O comando aplica um ajuste no alfa para eliminar resíduos, limita a dimensão maior a 256 px e salva WebP com qualidade 90. O cinto de Íris cobre a interseção dos recortes da túnica. Preserve o sprite u* de reserva.
3. Registre a chave em `art.rig` da carta. Em `rigs` use `character('p<ID>', molde, camadas, ajustes)`. Cada camada contém `[osso, origemX, origemY, x, y, tamanho, graus]`. As origens são frações da textura. Tamanho positivo especifica altura, negativo especifica largura. Use `head`, `chest`, `hips`, `arm`, `backArm`, `leg`, `backLeg` e `weapon`. No voador os braços são as asas. O pesado tem um quadril virtual. Declare acessórios com os mesmos nomes do molde. Ajuste o pai de `weapon` para a mão correspondente.
4. Sobrescreva apenas os clipes específicos em `clips`. Confira o instante zero da trilha de ataque, a conexão das mãos, o giro das peças e o espaço para a barra de vida. Adapte a contagem de células de `smoke.cjs` ao ampliar o elenco.
5. Rode `npm test`. No portão use `npm run build` e `node smoke.cjs`. Inspecione `?rigs` em ambos os renderizadores. No console, `rigs.seek(340)` fixa 340 ms, `rigs.seek(500)` mostra o impacto e `rigs.seek()` retoma. `?rigs&renderer=canvas` força Canvas. As capturas torres-* ficam no diretório temporário do sistema.

### Medições do portão da Fase 3

O build autocontido passou de 3.507.514 para 4.362.133 bytes, um aumento de 854.619 bytes. A referência das 12 partidas permaneceu idêntica. Os 53 recortes WebP somam 630.940 bytes antes de codificar em base64.

Em Chromium 156.0.8078.79 Linux, `?stress` desenhou 60 tropas sintéticas em movimento, torres, barras, anéis, partículas e a interface em 1280×720. A cena isola o custo visual, sem decisões do bot ou combate. Foram descartados 12 quadros de aquecimento, seguidos de 60 medidos por condição, com o limitador de quadros desativado. O CDP aplicou a desaceleração de CPU de 4×. O WebGL usou ANGLE com SwiftShader por software.

| Modo | CPU | Trabalho do Phaser | Intervalo médio |
| --- | --- | ---: | ---: |
| Canvas | normal | 4,19 ms | 11,22 ms |
| Canvas | 4× | 17,24 ms | 68,48 ms |
| WebGL | normal | 2,81 ms | 37,37 ms |
| WebGL | 4× | 10,31 ms | 63,65 ms |

O trabalho do Phaser é a média entre os eventos `prestep` e `postrender`. O intervalo divide o tempo decorrido da amostra pela contagem de quadros, incluindo as esperas entre eles. A segunda coluna de tempos ajuda a perceber a latência da rasterização por software. Os valores variam com a máquina e não medem a GPU de um celular. O Canvas sem limitação atingiu a meta de 16 ms pelas duas métricas.

A galeria foi inspecionada nos dois modos, com preparação, impacto, recuperação, queda e entrada. O smoke capturou a mesma célula de Lupus nos instantes 0, 120, 240 e 360 ms do relógio visual e comparou os pixels das capturas consecutivas. As diferenças foram 9.732, 8.679 e 8.788 pixels em Canvas e 9.633, 8.582 e 8.764 em WebGL.

### Prompts das seis folhas

O gerador recebeu transparência ativada, o recorte `assets/u<ID>.webp` como primeira referência e `generated_images/exec-b93367f2-06be-4a45-88fe-23a4d8e18dfe.png` como segunda. Junte o texto comum ao trecho da folha desejada. Os recortes reproduzíveis usam os PNGs guardados no repositório, pois outra geração pode mudar as posições.

```text
Produce a SINGLE transparent PNG cut-out puppet PARTS ATLAS for the original game Torres Arcanas. The first reference is the target sprite, the second shows the whole cast at high resolution. Repaint ONLY the specified animal, in separate isolated animation parts, faithfully matching its chunky chibi proportions, colors, details, expressive face, material shading and polished 3D hand-painted high fantasy mobile game aesthetic. ONE neutral pose in 3/4 facing the viewer's RIGHT. Every piece is a completely separate floating inventory item. Leave generous fully transparent padding on all four sides of every piece. Center each piece in its own invisible grid cell, consistent upright orientation, no overlap, nothing cropped. Complete hidden areas with rounded joints for puppet rotation. Clear, smooth antialiased silhouettes, opaque painted interiors. No ground, no drop shadows, no graphic outlines, no backgrounds, no text, grid lines or numbers. No assembled figure. Do not add spare parts or repeats. Each arm is ONE complete limb from rounded shoulder to clenched hand, each leg from hip to toe. Free hands with no accessories held, weapons always separate.
```

#### parts-lupus.png

```text
LUPUS the top left gray wolf knight, vivid blue eyes, silvery steel armor with gold rim, royal blue scarf. Landscape sheet, exactly 4 columns x 3 rows. Left to right. Row 1: fierce gray wolf head with snarl and white muzzle facing RIGHT WITHOUT ears, steel armored chest with blue scarf and no limbs, belt armored hips with hanging blue gold tabard, fluffy gray wolf tail curving out to the left with root at right. Row 2: far armored arm, near armored arm, far armored leg, near armored leg. Point feet to right and angle gauntlets down and a little to the right. Row 3: whole upright silver broadsword with golden guard and blue gem and grip below it, flowing blue cape blowing to left with knot on top right, one near pointed gray wolf ear with pink inside, one far gray wolf ear.
```

#### parts-iris.png

```text
IRIS the top middle orange fox archer, with amber eyes, green hood with gold trim and green tunic. Landscape 4 columns x 3 rows. Left to right. Row 1: head in green hood with gold leaf pattern, looking determined to RIGHT, WITHOUT ears, green chest with small quiver slung on back and no limbs, leather belt and flared tunic hips, large orange fox tail with white tip extending left with root at right. Row 2: far short-sleeved arm reaching horizontally right with glove fist to hold bow, near similar arm reaching horizontally right to pull the string with empty glove, far leg with brown boot, near leg with brown boot, both feet to right. Row 3: COMPLETE upright golden recurve bow, handle at center, both tips to LEFT, WITHOUT STRING OR ARROW, short billowing green cape with knot on upper right corner trailing left, near pointed orange fox ear with white inside, far pointed orange fox ear.
```

#### parts-granito.png

```text
GRANITO the top right huge brown grizzly rock bear, glowing amber eyes, stone boulder armor dotted with moss and glowing cracks. Landscape sheet, exactly 3 columns x 2 rows, left to right. Top row: roaring furry bear head including ears looking RIGHT, huge chunky chest and waist with mossy rock armor and the fiery spiral chest gem WITHOUT limbs, far arm with boulder shoulder and giant rocky closed fist pointing down. Bottom row: near arm with mossy boulder shoulder and giant closed rocky fist pointing down with bright molten cracks, far stumpy leg with stone paw, near stumpy leg with chunky stone paw. Both feet facing right. Exactly SIX pieces.
```

#### parts-morcegos.png

```text
MORCEGOS the bottom left purple bat with vivid magenta eyes, pink inner ears, mischievous open mouth, tiny white fangs. Wide landscape sheet. Exactly THREE separated large pieces, one row. Left: full large NEAR purple bat wing with bright fuchsia membrane spreading to the LEFT and its joint at bottom RIGHT. Center: intact little purple furry bat head with ears, torso and stubby feet attached together, facing RIGHT, no wings. Right: full far purple wing with pink membrane stretching to the RIGHT with its joint bottom LEFT. Make both wings wide and beautiful.
```

#### parts-nival.png

```text
NIVAL the bottom center white snow owl ice mage, blue eyes, deep blue robes, gold trim with ice motifs. Landscape atlas of 10 pieces. Left to right. Row 1: fierce white owl head looking RIGHT with yellow beak WITHOUT hat, royal blue torso with gold collar and diamond gem without limbs, waist with belt pouch and flared blue robe skirt with snowflake and feather trim. Row 2: far white wing-arm with grasping empty white feather fingers reaching diagonally right, near white wing-arm stretching out like a wing, far short white owl leg with talons, near white owl leg with talons, both feet to right. Row 3: complete upright gold and wood wand with faceted ice blue crystal at its tip, separate wide brim blue wizard hat with gold trim and snowflake badge and crooked tip facing left, blue cloak flowing to left, clasp at top right. Three pieces in row one and three, four pieces in row two.
```

#### parts-bambu.png

```text
BAMBU the bottom right red panda monk in saffron robe with beads and dark trousers. Exactly TEN isolated pieces. Orange-red and white red panda, eyes looking RIGHT. Square atlas. Left to right. Row 1: determined red panda head with white round ears and open mouth, no hat, saffron upper body with necklace of brown prayer beads and no limbs, hips with knotted red belt and lower part of orange tunic, large red striped fluffy tail stretching out to the left. Row 2: far complete arm in orange short sleeve with dark gloved fist, near complete arm with dark gloved fist, far leg with dark trouser and bandaged ankle, near leg with dark trouser with gold spiral and bandaged ankle. Arms angled down and right, feet pointing right. Row 3: wide straw conical hat with red tassel on left, complete straight horizontal wooden bo staff with red wrappings and gold ends. No hands on staff.
```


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
