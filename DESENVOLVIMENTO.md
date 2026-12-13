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

Battle, em src/engine.mjs, é independente do navegador. Recebe perfil e uma função aleatória opcional, permitindo simulações reproduzíveis.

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

Os atributos completos estão em cards, no engine. Os IDs se relacionam aos recortes c0 a c7, aos sprites u0, u1, u2, u4, u5 e u6, ao perfil salvo e à matriz de respostas do bot.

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

As posições y laterais mudaram de 264 e 736 para 208 e 792. As centrais ficam em y=175 e y=825.

Usando as margens lógicas y=442 e y=558, a distância longitudinal entre margem e centro da torre lateral passou de 178 para 234 unidades, cerca de 31% a mais.

Em simulação sem defesa, uma tropa colocada em x=250, y=575 levou aproximadamente 1,9 segundo entre alcançar y=442 e iniciar o primeiro ataque para Lupus, contra 1,2 antes. Para Granito, passou de 2,1 para 3,3 segundos. As velocidades foram preservadas.

Os placares mobile foram reposicionados e redimensionados para reduzir sobreposição com as torres. Foram revisadas telas 390×844, 412×710, 720×920, 820×900, 1366×768, 844×390 e desktop 1440×900.

## Persistência

localStorage usa a chave torres-arcanas-v1, com trophies, wins, played, muted, deck, lanes e used.

O carregamento verifica a permutação das oito cartas e combina os dados com valores padrão. Outros campos têm validação parcial. Antes de evoluir o formato, validar números, limites e arrays e planejar migração de perfis antigos ou corrompidos.

O progresso fica no navegador e na origem. Outra hospedagem pode apresentar perfil novo. Não há sincronização em conta, exportação de perfil ou salvamento de partida em andamento.

## Testes e evidências

npm test executa verify.mjs. Cobre troféus, proteção de arena, mana, ciclo, feitiços, cura, vitória pela central, prorrogação, empate, 82 rotas e derrota contra cada um dos seis níveis ao ficar sem jogar.

check.cjs percorre menus, troca ordem de cartas, inicia partida, joga, desiste e captura diferentes resoluções. Ele registra erros de console. As capturas foram revisadas visualmente.

mobile.cjs tem asserções para toque, instruções, persistência após recarga, gasto de mana, pausa e retomada. Falha se detectar erro de página.

Os roteiros foram executados em Chromium Linux com emulação mobile. Não houve validação em aparelho físico Android ou iOS. A instalação e os caminhos necessários estão no README.

balance.mjs compara três estratégias simples com gerador aleatório reproduzível. As taxas resultantes são exploratórias e não representam a dificuldade para jogadores humanos.

## Problema conhecido de entrega mobile

O usuário recebeu links para o HTML e depois para um ZIP. Relatou que o link de arquivo da conversa não abria no app Arquivos.

A prévia privada do Cloud pediu login no ChatGPT. O usuário relatou erro 400 depois de autenticar. Localmente foi confirmado que a porta 3000 entregava os mesmos bytes de index.html. Uma requisição externa sem autenticação retornou HTTP 401. A causa do erro 400 da sessão não foi diagnosticada.

O código no GitHub permite continuar sem depender daquele ambiente. Para entregar acesso mobile duradouro, configure hospedagem estática HTTPS e valide no aparelho do usuário. Subir o código ao GitHub não ativa um site por si só.

O HTML é autocontido e pode funcionar offline quando aberto como página em navegador compatível. A prévia de arquivos do iOS pode restringir JavaScript. A abertura local universal no mobile não foi validada.

## Pendências para desenvolvimento

- Publicar em HTTPS acessível no celular e validar em aparelho físico.
- Avaliar balanceamento com jogadores após afastar torres.
- Fortalecer validação e migração de dados salvos.
- Tornar os testes de navegador portáveis e declarar sua dependência.
- Melhorar asserções do roteiro desktop.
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
2. Instale com npm ci, execute npm test e npm run build.
3. Abra pelo servidor e confira desktop e toque.
4. Reproduza a pendência escolhida antes de mudar regras.
5. Edite src/ e atualize o HTML gerado.
6. Atualize este documento quando mudar comportamento ou resolver pendências.
7. Ao publicar, confirme acesso na sessão e no aparelho adequados ao usuário.

As fontes, artes de execução e imagens originais foram preservadas no repositório. node_modules e arquivos temporários do ambiente ficam fora do versionamento.
