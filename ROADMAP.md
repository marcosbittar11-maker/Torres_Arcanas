# Torres Arcanas — Auditoria e roadmap

Estado auditado em 13/12/2026, commit 880ac3e. Objetivos do proprietário:

1. Ampliar o elenco com arquétipos do gênero: bruxa, mago, guerreiro de dano alto (mini e grande), balão e horda.
2. Adicionar modos de mana: 2×, 5× e outros.
3. Adicionar multiplayer 1×1 e 2×2.

Este documento complementa o [DESENVOLVIMENTO.md](DESENVOLVIMENTO.md). Leia este documento antes de começar uma fase.

## 1. Diagnóstico

### O que está bom e deve ser preservado

- A simulação (`src/engine.mjs`) não depende do navegador. Ela roda em Node, aceita RNG injetável e avança em passo fixo de 1/40 s. Essa é a base certa para o multiplayer e para testes reproduzíveis.
- O HTML final é autocontido e as artes são próprias, com identidade de animais guerreiros. Essa identidade diferencia o jogo, então mantenha-a.
- O código é enxuto, com cerca de 1.200 linhas no total. Os testes de regra rodam em menos de 1 s.

### Bloqueadores dos objetivos

| # | Problema | Evidência | Bloqueia |
| --- | --- | --- | --- |
| B1 | Habilidades codificadas pelo ID da carta, em quatro lugares | `engine.mjs`: `id===0/1/2/3/5/6/7`. `view.mjs`: alturas `[78,75,96,0,45,76,80][u.id]`, cores e fantasma por ID. Bot: matriz `counters` 7×8 e listas `[0,2,6]` e `[1,5]` | Novas cartas |
| B2 | O time representa um jogador só: `mana[2]` e `deck[2]`. A HUD lê `deck[1]` e `mana[1]` fixos | `engine.mjs:37-40`, `app.mjs:81` | 2×2 |
| B3 | O bot roda dentro de `Battle.step` e sempre controla o time 0. `deploy` altera o perfil humano (`used`, `lanes`) | `engine.mjs:73-77,219-220` | Multiplayer e 2×2 com bots |
| B4 | Tempo e mana são constantes soltas: 180 s, 60 s, 2,45 s, máximo 10 e início 6 | `engine.mjs:36,218` | Modos |
| B5 | O intervalo do bot é fixo em segundos, de 10,45 a 1,2 s | `engine.mjs:324` | Modos 2× e 5×, porque o bot acumularia mana parada |
| B6 | `deploy` só distribui até 4 unidades (`i%2`, `i<2`) | `engine.mjs:89` | Horda: 14 unidades ficariam empilhadas em 4 pontos |
| B7 | O perfil valida o baralho com `sort().join()==='0,…,7'`, que ordena como texto. `used` tem tamanho fixo e não há versão | `app.mjs:8` | Coleção acima de 8 cartas. Com ID ≥ 10 a ordenação textual falha |
| B8 | A tela assume que o jogador local é o time 1, embaixo | `view.mjs` e `app.mjs` | Multiplayer: o jogador do time 0 precisa ver a arena invertida |
| B9 | `Math.hypot` é "implementation-approximated" pela especificação ECMAScript e pode divergir no último bit entre V8 e JavaScriptCore | `engine.mjs:21,166` | Lockstep entre Chrome e Safari. `Math.sqrt(dx*dx+dy*dy)` é exato pela IEEE 754 |
| B10 | Não há hospedagem HTTPS. O repositório é privado e o GitHub Pages está desativado | `gh api` | Acesso mobile, uma pendência antiga, e qualquer multiplayer |

### Riscos de qualidade

| # | Problema | Evidência ou medição |
| --- | --- | --- |
| R1 | `separate()` e `target()` crescem em O(n²) | Medição em Node, desktop: 60 tropas = 0,33 ms/passo. 120 = 1,04 ms. 200 = 2,72 ms, ou 109 ms de CPU por segundo de jogo. Hordas em 2×2 com 5× de mana podem passar de 150 unidades. Em celulares, o custo tende a ser algumas vezes maior. Essa é uma estimativa, sem medição em aparelho |
| R2 | O acumulador do loop pode executar até 5 passos por quadro quando o celular atrasa, e assim aumentar ainda mais o atraso | `app.mjs:104`, `view.mjs:38` |
| R3 | Phaser em modo CANVAS redesenha todos os Graphics a cada quadro | `view.mjs:166`. Testar WEBGL/AUTO quando houver muitas unidades. Não trocar o motor |
| R4 | Testes acoplados à ordem dos IDs, como `deck[1][2]===4`. `check.cjs` não tem asserções. Os scripts usam o caminho fixo `/usr/bin/chromium` | `verify.mjs`, `check.cjs`, `mobile.cjs` |
| R5 | `index.html` tem 3,4 MB e é versionado a cada build. Cada mudança acrescenta MB ao histórico | `git` |
| R6 | Não há estruturas defensivas (construções), essenciais no gênero para atrair tanques e alvos que só atacam torres | Elenco atual |
| R7 | Licença indefinida: o campo ISC é automático | README |

### Propriedade intelectual

Arquétipos e mecânicas de gênero são comuns e podem ser usados: enxame, mago de área, guerreiro de dano alto, unidade aérea que só ataca torres e invocador. Nomes, visuais e personagens específicos de Clash Royale não devem ser usados. P.E.K.K.A, por exemplo, é marca da Supercell. Os atributos devem nascer da escala deste jogo, que já é diferente: torres laterais de 2000 e central de 3200. A proposta abaixo mantém o tema de animais.

## 2. Elenco proposto

O nome é sugestão do proprietário. O arquétipo descreve a função. "Componentes" indica o que o motor precisa ter depois da Fase 1.

| Lote | Carta | Arquétipo | Mana | Mecânica | Componentes |
| --- | --- | --- | --- | --- | --- |
| A | Louva-a-deus | Mini guerreiro pesado | 4 | Cerca de 0,8× a vida do Lupus e cerca de 2× o DPS. Golpe lento e forte | Apenas atributos |
| A | Escaravelho Titã | Guerreiro pesado | 7 | Muita vida e dano. Lento. Não é empurrado por enxames | Atributos + `mass` |
| A | Chuva de Espinhos | Feitiço de área barato | 3 | Raio grande e dano baixo. Elimina enxames. Dano reduzido em torres | `spell` |
| B | Exército de Formigas | Horda | 3 | 14 unidades frágeis | `count` + `formation` |
| B | Salamandra Piromante | Mago | 5 | Projétil com dano em área. Atinge terra e ar | `projectile.splash` |
| B | Baiacu Balão | Balão | 5 | Voa, ataca só torres e explode ao morrer | `fly` + `targets:'towers'` + `onDeath` |
| B | Rainha Formiga | Bruxa | 5 | Ataque à distância em área. Invoca 3 formigas a cada cerca de 7 s | `spawner`, reutilizando o sprite da horda |
| C | Totem de Espinhos e Colmeia | Construções | 3–5 | Defesa fixa e geradora de unidades, com vida que decai | Tipo `building` |
| C | Toupeira | Mineiro | 3 | Pode ser posicionada em qualquer ponto do campo | `deployAnywhere` |
| C | Lebre Corredora | Corredor | 4 | Rápida, ataca só torres e salta o rio | `targets:'towers'` + `jump` |
| C | Dragão Vulcânico, Fênix Solar e Choque de Enguia | Já sugeridos, mais atordoamento | 4–5 | Área aérea, renascimento e atordoamento | `onDeath.respawn` e `stun` |

Os lotes A e B cobrem tudo o que foi pedido. O lote A não exige mecânica nova, então serve para validar o pipeline de cartas com risco baixo. A Chuva de Espinhos entra junto porque um enxame de 14 unidades exige uma resposta barata.

## 3. Arquitetura-alvo

### 3.1 Cartas orientadas a dados (Fase 1)

```js
// IDs continuam sendo o índice no array, apenas acrescentados ao final. Não reordene.
{name, cost, kind:'troop'|'spell'|'building', role, desc, tags:['swarm','tank','air','splash','siege'],
 hp, dmg, rate, range, speed, size, mass, fly, count, formation,
 targets:{air:true, ground:true, only:null|'towers'},
 attack:{kind:'melee'|'projectile'|'spin', splash:0, slow:null, stun:0, firstHitMult:1, everyNth:null},
 onDeath:null|{radius, dmg, air:false}, spawner:null|{card, every, count, onDeploy:true},
 spell:null|{delay, radius, dmg, towerMult, pulses, interval, heal},
 art:{portrait:'c0', sprite:'u0', height:78}, fx:{color}}
```

O motor, a tela e o bot leem somente esses campos. Nenhum `id===` deve permanecer.

### 3.2 Jogadores, controladores e regras da partida

- `Battle(config, players)`. Cada jogador tem `{team, deck, mana}`. As torres continuam pertencendo ao time. A chamada passa a ser `deploy(player, slot, x, y)`.
- O bot vira um controlador externo (`src/bot.mjs`) que lê o estado e chama `deploy`, como faria um humano ou a rede. A adaptação (`used` e `lanes`) passa a usar eventos de jogada, e não mais o próprio `deploy`.
- `config = {duration:180, overtime:45, mana:{start:6, max:10, period:2.45, phases:[{from:60, mult:2}]}, base:1}`. Um modo é apenas um objeto de configuração.
- O intervalo do bot é dividido pelo multiplicador de mana atual.
- O contra-ataque do bot passa a usar tags em vez da matriz 7×8. Exemplos: contra enxame vale área, contra aéreo vale ataque ao ar, contra tanque vale DPS alto ou enxame. O resultado cresce de forma linear com o número de cartas.
- O baralho do bot muda por arena, com arquétipos montados a partir das cartas desbloqueadas.

### 3.3 Multiplayer: lockstep com servidor de sala

**Recomendação.** Lockstep determinístico com um servidor que marca o tick de cada comando e roda a mesma simulação para validar.

1. O cliente envia a intenção `{slot, x, y}`. O servidor valida na própria simulação, carimba `execTick = tickServidor + D`, com D entre 4 e 6 ticks (100 a 150 ms), e repassa a todos.
2. Os clientes ficam D ticks atrás do servidor e só avançam até o último tick confirmado. O servidor envia "selado até N" a cada cerca de 100 ms.
3. A cada 2 s, os clientes comparam um hash do estado com o do servidor. Uma divergência é registrada e, por enquanto, encerra a partida sem resultado.
4. Na reconexão, o cliente repete o log de comandos desde o tick 0. Uma partida inteira tem 7.200 passos e leva menos de 1 s.
5. O bot pode preencher vagas no servidor e emitir comandos como um jogador. Isso viabiliza 2×2 com 3 humanos e 1 bot.
6. Para disfarçar a latência, o cliente mostra o fantasma da tropa e desconta a mana imediatamente. A espera de implantação de 0,45 s já cobre o atraso.
7. Na conexão, o handshake compara a versão do build. Builds diferentes dessincronizam.

**Por que não as alternativas:**

- Snapshots autoritativos exigiriam serializar estados com referências de objeto (`target`), interpolar na tela e transmitir os efeitos. Isso traria mais código no cliente e mais banda.
- WebRTC P2P com PeerJS falha atrás de NAT móvel sem TURN, depende de servidor de sinalização de terceiros e encerra a partida quando o anfitrião sai.

**Limite conhecido.** O cliente recebe as cartas dos outros jogadores. Isso é aceitável para partidas entre amigos, mas não para ranqueadas.

**Infraestrutura.** O módulo de sala é JavaScript puro e pode ser testado em Node sem rede. Ele usa dois adaptadores:

- Node com `ws`, estendendo `server.mjs`, para desenvolvimento e rede local.
- Cloudflare Worker com Durable Object em produção, mais Cloudflare Pages para o HTML. Os dois serviços funcionam com repositório privado e têm HTTPS/WSS.

O plano gratuito de Durable Objects oferece 100 mil requisições e 13.000 GB-s por dia. Uma partida de 3 min a 128 MB consome cerca de 23 GB-s, o que permite estimar algumas centenas de partidas por dia. Confirme as condições na contratação.

## 4. Roadmap

Cada fase termina em um **portão**, o único ponto em que se roda o conjunto completo de verificações. Durante a fase, rode apenas `npm test`, que leva menos de 1 s. Não reabra auditorias entre portões.

### Fase 0 — Base de verificação e entrega (P)

- [ ] Trocar `Math.hypot` por `Math.sqrt` (B9).
- [ ] Criar replays de referência ("golden"): 12 partidas semeadas, com o jogador roteirizado de `balance.mjs` contra o bot nos 6 níveis, e o hash do estado final em `golden.json`. Esse teste prova que uma refatoração não mudou o comportamento.
- [ ] Unificar `check.cjs` e `mobile.cjs` em um smoke test com asserções, sem servidor fixo e com caminho do Chromium por variável ou detecção automática.
- [ ] Criar GitHub Actions: `npm ci`, `npm test`, build e publicação (decisão D1).
- [ ] Publicar em HTTPS e abrir no celular do proprietário, o que resolve a pendência mobile.

**Portão:** `npm test` + golden + smoke + abertura confirmada em aparelho real.

### Fase 1 — Motor orientado a dados (M)

Refatoração sem mudança de comportamento.

- [ ] Esquema da seção 3.1 para as 8 cartas atuais e remoção de todo `id===` do motor, da tela e do bot (B1).
- [ ] Modelo de jogadores e controladores, com o bot fora de `step` (B2, B3).
- [ ] `config` de partida (B4).
- [ ] Perfil v2: campo `version`, validação numérica, migração do v1 e arrays ajustados ao número de cartas (B7). A chave muda para `torres-arcanas-v2`, com leitura do v1.

**Portão:** golden idêntico, `npm test` e smoke.

### Fase 2 — Modos de mana e 2×2 offline (M)

- [ ] Modos: Clássico (1×, depois 2× no último minuto), 2×, 3×, 5× e Mana Infinita. Troféus contam somente no Clássico, porque os outros modos distorcem a calibragem do bot (decisão D4).
- [ ] O ritmo do bot acompanha o multiplicador (B5).
- [ ] Desempenho: grade espacial em `separate` e `target`, com meta de 200 unidades abaixo de 0,5 ms/passo em desktop. Avaliar Phaser WEBGL (R1–R3). O golden pode mudar aqui, porque a ordem de empates muda. Atualize a referência uma vez e registre a mudança.
- [ ] 2×2 contra bots: você e um bot aliado contra dois bots. A HUD mostra a mana e o retrato do aliado.

**Portão:** testes de mana por modo e de jogada por jogador, benchmark e smoke em um tamanho desktop e um mobile.

### Fase 3 — Novas cartas e coleção (G, em lotes)

- [ ] Componentes: `formation`, `projectile.splash`, `onDeath`, `spawner`, `targets.only`, `mass` e `spell` genérico.
- [ ] Coleção: escolher 8 cartas entre N. Desbloqueio por arena, sem níveis de carta, o que mantém o multiplayer justo (decisão D3).
- [ ] Baralhos do bot por arena e contra-ataque por tags.
- [ ] Matriz de duelos automatizada em `balance.mjs`: cada tropa contra cada outra, normalizada pela mana, para apontar cartas fora da curva antes do teste humano.
- [ ] Arte por lote: uma folha de retratos 4×2 e uma folha de sprites com fundo transparente, no estilo atual (pintura de fantasia, animal com equipamento, cores saturadas), recortadas por `atlas.sh`. Até a arte chegar, a carta usa um sprite existente com tonalidade e inicial. Este ambiente não gera imagens. A arte é produzida externamente a partir dos prompts preparados na fase.
- [ ] Lote A, depois lote B e, em seguida, lote C conforme prioridade.

**Portão por lote:** `npm test`, matriz de duelos, smoke e uma partida jogada pelo proprietário.

### Fase 4 — Multiplayer 1×1 (G)

- [ ] Módulo de sala puro, seguindo a seção 3.3, com teste em Node: clientes simulados com comandos aleatórios devem terminar com hashes idênticos.
- [ ] Adaptador Node com `ws` e adaptador Cloudflare Durable Object.
- [ ] Sala privada com código de 4 letras: criar, entrar, revanche e saída. Sem contas e sem troféus no início.
- [ ] Tela invertida para o jogador do time 0 e HUD lendo o jogador local (B8).

**Portão:** teste de sala em Node, duas abas Playwright contra o servidor local e uma partida real entre dois celulares em redes diferentes.

### Fase 5 — Multiplayer 2×2 e acabamento (M)

- [ ] Salas de 4 vagas com bot preenchendo as vazias, além de HUD e emotes do aliado.
- [ ] Opcionais: replays, que saem de graça do log de comandos, ativação da torre central, PWA offline e ranqueada com contas.

**Portão:** partida 2×2 com 3 ou 4 aparelhos.

## 5. Decisões pendentes do proprietário

| ID | Decisão | Recomendação |
| --- | --- | --- |
| D1 | Hospedagem | Cloudflare Pages + Workers. Atende o repositório privado e o multiplayer na mesma conta. Alternativa: tornar o repositório público e usar o GitHub Pages, o que cobre só o HTML |
| D2 | Nomes e identidade | Manter os animais e usar nomes próprios, como na tabela da seção 2 |
| D3 | Progressão | Desbloqueio por arena, sem níveis de carta |
| D4 | Troféus nos modos | Somente no Clássico |
| D5 | `index.html` no git | Deixar de versionar quando o CI publicar o build, após atualizar AGENTS.md e README |
| D6 | Licença | Definir antes de publicar |

## 6. Riscos

- **Arte** é o gargalo de produção do lote B em diante. Mitigação: placeholders e prompts padronizados.
- **Balanceamento** fica mais difícil com N cartas. Mitigação: matriz de duelos e baralhos do bot por arquétipo.
- **Dessincronização** entre navegadores. Mitigação: B9, hash periódico e golden. Um dessincronismo encontrado vira caso de teste.
- **Desempenho mobile** com 2×2 e 5×. Mitigação: grade espacial e benchmark no portão da Fase 2. A medição em aparelho real só acontece nos portões.
