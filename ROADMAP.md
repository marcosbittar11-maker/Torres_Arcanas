# Torres Arcanas — Auditoria e roadmap

Auditoria de 13/12/2026, feita no commit 880ac3e e revisada depois da publicação no GitHub Pages. Objetivos do proprietário:

1. Afastar mais as três torres de cada lado em relação às pontes.
2. Animar os personagens com corpo e movimento articulado, e não apenas uma imagem que salta.
3. Ampliar o elenco com arquétipos do gênero: bruxa, mago, guerreiro de dano alto (mini e grande), balão e horda.
4. Adicionar modos de mana: 2×, 5× e outros.
5. Adicionar multiplayer 1×1 e 2×2.

Este documento complementa o [DESENVOLVIMENTO.md](DESENVOLVIMENTO.md). Leia-o antes de começar uma fase.

## 1. Diagnóstico

### O que está bom e deve ser preservado

- A simulação (`src/engine.mjs`) não depende do navegador. Ela roda em Node, aceita RNG injetável e avança em passos fixos de 1/40 s. Essa é a base certa para o multiplayer e para testes reproduzíveis.
- O HTML final é autocontido e as artes são próprias, com identidade de animais guerreiros. Essa identidade diferencia o jogo.
- O código é enxuto, com cerca de 1.200 linhas no total. Os testes de regra rodam em menos de 1 s.
- A publicação está ativa. `.github/workflows/pages.yml` publica o `index.html` versionado a cada push em `main` que altere esse arquivo.

### Bloqueadores dos objetivos

| # | Problema | Evidência | Bloqueia |
| --- | --- | --- | --- |
| B1 | Habilidades codificadas pelo ID da carta, em quatro lugares | `engine.mjs`: `id===0/1/2/3/5/6/7`. `view.mjs`: alturas `[78,75,96,0,45,76,80][u.id]`, cores e fantasma por ID. Bot: matriz `counters` 7×8 e listas `[0,2,6]` e `[1,5]` | Novas cartas |
| B2 | Cada time tem um único jogador: `mana[2]` e `deck[2]`. A HUD lê `deck[1]` e `mana[1]` fixos | `engine.mjs:37-40`, `app.mjs:81` | 2×2 |
| B3 | O bot roda dentro de `Battle.step` e sempre controla o time 0. `deploy` altera o perfil humano (`used`, `lanes`) | `engine.mjs:73-77,219-220` | Multiplayer e 2×2 com bots |
| B4 | Tempo e mana são constantes soltas: 180 s, 60 s, 2,45 s, máximo 10 e início 6 | `engine.mjs:36,218` | Modos |
| B5 | O intervalo do bot é fixo em segundos, de 10,45 a 1,2 s | `engine.mjs:324` | Modos 2× e 5×. Com mana mais rápida, o bot fica com mana parada |
| B6 | `deploy` só distribui até 4 unidades (`i%2`, `i<2`) | `engine.mjs:89` | Horda: 14 unidades ficariam empilhadas em 4 pontos |
| B7 | O perfil valida o baralho com `sort().join()==='0,…,7'`, uma ordenação textual. `used` tem tamanho fixo e o formato não tem versão | `app.mjs:8` | Coleção com mais de 8 cartas. A ordenação textual quebra com ID ≥ 10 |
| B8 | A tela assume que o jogador local é o time 1, embaixo | `view.mjs`, `app.mjs` | Multiplayer: o time 0 precisa ver a arena invertida |
| B9 | `Math.hypot` é "implementation-approximated" pela especificação ECMAScript e pode divergir entre V8 e JavaScriptCore | `engine.mjs:21,166` | Lockstep entre Chrome e Safari. `Math.sqrt(dx*dx+dy*dy)` é exato pela IEEE 754 |
| B10 | As unidades são uma imagem única achatada, com membros sobrepostos, animada só por deslocamento, rotação e escala | `view.mjs:96-121`, `generated_images/exec-b9*` | Animação articulada: não dá para recortar membros dessa arte. É preciso arte nova em partes |
| B11 | A posição das torres está fixa no construtor, e outros pontos do código dependem dela: o bot coloca Granito em y=115, os testes usam `towers[0].y` e o layout segue a geometria atual | `engine.mjs:44`, `engine.mjs:309`, `verify.mjs` | Afastar as torres |

### Riscos de qualidade

| # | Problema | Evidência ou medição |
| --- | --- | --- |
| R1 | `separate()` e `target()` são O(n²) | Medição em Node, desktop: 60 tropas = 0,33 ms/passo, 120 = 1,04 ms, 200 = 2,72 ms (109 ms de CPU por segundo de jogo). Horda em 2×2 com 5× de mana pode passar de 150 unidades. No celular deve ser algumas vezes pior, estimativa sem medição em aparelho |
| R2 | O acumulador do loop pode executar até 5 passos por quadro quando o celular atrasa, aumentando ainda mais o atraso | `app.mjs:104`, `view.mjs:38` |
| R3 | Phaser em modo CANVAS redesenha todos os Graphics a cada quadro. Runtimes de animação esquelética exigem WebGL | `view.mjs:166`. Migrar para `Phaser.AUTO` com fallback estático |
| R4 | Testes acoplados à ordem dos IDs, como `deck[1][2]===4`. `check.cjs` não tem asserções. Os scripts usam o caminho fixo `/usr/bin/chromium` | `verify.mjs`, `check.cjs`, `mobile.cjs` |
| R5 | `index.html` tem 3,4 MB e é versionado a cada build, e o Pages depende dele. Cada mudança acrescenta MB ao histórico | `git`, `pages.yml` |
| R6 | Não há construções defensivas, essenciais no gênero para atrair tanques e alvos que só atacam torres | Elenco atual |
| R7 | Licença indefinida: o campo ISC foi preenchido automaticamente | README |

### Propriedade intelectual

Arquétipos e mecânicas de gênero podem ser usados: enxame, mago de área, guerreiro de dano alto, unidade aérea que só ataca torres, invocador. Nomes, visuais e personagens específicos de Clash Royale não podem. P.E.K.K.A, por exemplo, é marca da Supercell. Os atributos nascem da escala deste jogo. O proprietário aprovou os nomes da seção 3.

## 2. Torres e ritmo: análise

### Referência

[Pbatch/ClashRoyaleBuildABot](https://github.com/Pbatch/ClashRoyaleBuildABot), em `constants/device_screen.py`, traz a geometria extraída dos arquivos de lógica do jogo de referência:

- Arena de 18×32 tiles, com 15 linhas por lado e rio em 2 linhas.
- Centro da torre central em (9, 3). Centros das laterais em (3,5; 6,5) e (14,5; 6,5), contados a partir do fundo.
- Pontes alinhadas às laterais. Velocidades de 45, 60, 90 e 120 para lenta, média, rápida e muito rápida. O próprio projeto limita qualquer unidade a no máximo 3 tiles/s.

Na nossa metade, 442 unidades equivalem a 15 tiles, ou cerca de 29,5 unidades por tile no eixo y.

### Comparação

| Medida | Atual | Jogo de referência |
| --- | --- | --- |
| Lateral até a margem do rio | 7,9 tiles | 8,5 tiles |
| Central até a margem do rio | 9,1 tiles | 12 tiles |
| Velocidade do Lupus (unidade média) | cerca de 2,8 tiles/s | 1 tile/s (60), pela convenção usual de 60 = 1 tile/s |
| Velocidade do Granito (unidade lenta) | cerca de 1,6 tiles/s | 0,75 tile/s (45) |

**Conclusão.** A lateral já está perto da proporção de referência. A rapidez com que as tropas chegam vem principalmente da velocidade das unidades, que é 2 a 3 vezes maior em relação ao tamanho da arena. A torre central está comprimida contra as laterais.

### Simulação no motor atual

Tropa posicionada em (250, 575), sem defesa. Tempos em segundos: da implantação até o rio / do rio até o primeiro golpe.

| Configuração (y lateral / y central) | Lupus | Granito | Bambu |
| --- | --- | --- | --- |
| Atual (208 / 175) | 2,07 / 1,87 | 3,35 / 3,30 | 2,32 / 1,95 |
| Proporção de referência (191 / 88) | 2,07 / 2,07 | 3,35 / 3,68 | 2,32 / 2,20 |
| 160 / 88 | 2,07 / 2,45 | 3,35 / 4,35 | 2,32 / 2,63 |
| 160 / 88, velocidades ×0,75 | 2,60 / 3,28 | 4,32 / 5,78 | 2,95 / 3,50 |
| 160 / 88, velocidades ×0,6 | 3,12 / 4,10 | 5,28 / 7,25 | 3,57 / 4,35 |

Os valores estão espelhados para o time 1 (y → 1000 − y).

### Protótipo visual

Foi feito um build temporário com 160/88, fora do repositório, em 390×844 e 1440×900. A central de cima ficou sob o cronômetro, que hoje está centralizado no topo. A central de baixo invadiu a mão de cartas. Nenhum erro de console. A arte do mapa não tem bases de torre pintadas, então reposicionar não exige arte nova.

### Proposta (Fase 0, item 1)

- Laterais em y=160/840. Centrais em y=100/900, o mais próximo possível de 88 sem invadir a HUD.
- Velocidades ×0,75, com teste humano antes de chegar a 0,6. Na simulação, o tempo do rio até a torre sobe cerca de 75%.
- Alcance da lateral de 206 para cerca de 225, para que ela continue cobrindo a saída da própria ponte. Com 160 e alcance 206, a torre deixa de alcançar até 1,8 tile antes do rio. Na referência, essa folga é de 1 tile.
- Layout: cronômetro em um canto, como no jogo de referência. Folga entre a central de baixo e a mão de cartas, ajustando o mapeamento vertical ou a escala do sprite da torre.
- Ajustes dependentes: posição de Granito atrás da torre no bot, zonas de `adjustDrop`, `verify.mjs`, placares mobile e o texto do DESENVOLVIMENTO.md, que registra o afastamento anterior.

## 3. Elenco aprovado

"Componentes" é o que o motor precisa ter depois da Fase 1.

| Lote | Carta | Arquétipo | Mana | Mecânica | Componentes |
| --- | --- | --- | --- | --- | --- |
| A | Louva-a-deus | Mini guerreiro pesado | 4 | Cerca de 0,8× a vida do Lupus e 2× o DPS. Golpe lento e forte | Atributos |
| A | Escaravelho Titã | Guerreiro pesado | 7 | Muita vida e dano. Lento. Não é empurrado por enxames | Atributos + `mass` |
| A | Chuva de Espinhos | Feitiço de área barato | 3 | Raio grande e dano baixo. Elimina enxames. Dano reduzido em torres | `spell` |
| B | Exército de Formigas | Horda | 3 | 14 unidades frágeis | `count` + `formation` |
| B | Salamandra Piromante | Mago | 5 | Projétil com dano em área, atinge terra e ar | `projectile.splash` |
| B | Baiacu Balão | Balão | 5 | Voa, ataca só torres e explode ao morrer | `fly` + `targets:'towers'` + `onDeath` |
| B | Rainha Formiga | Bruxa | 5 | Ataque à distância em área. Invoca 3 formigas a cada cerca de 7 s | `spawner`, reutilizando o rig da horda |
| C | Totem de Espinhos e Colmeia | Construções | 3–5 | Defesa fixa e geradora, com vida que decai | `building` |
| C | Toupeira | Mineiro | 3 | Pode ser posicionada em qualquer ponto do campo | `deployAnywhere` |
| C | Lebre Corredora | Corredor | 4 | Rápida, só ataca torres, salta o rio | `targets:'towers'` + `jump` |
| C | Dragão Vulcânico, Fênix Solar e Choque de Enguia | Já sugeridos, mais atordoamento | 4–5 | Área aérea, renascimento e atordoamento | `onDeath.respawn` e `stun` |

Os lotes A e B cobrem o pedido. A Chuva de Espinhos entra porque um enxame de 14 unidades exige uma resposta barata.

## 4. Animação: pesquisa e proposta

### Por que a arte atual não serve

Cada sprite atual é uma imagem única em vista 3/4. Os membros se sobrepõem, como a espada sobre o corpo e as pernas sob a armadura. Ferramentas de rig automático exigem a personagem separada em camadas. Rigby2D diz explicitamente: "não recorta uma imagem achatada". Por isso cada personagem precisa ser redesenhada em partes: cabeça, tronco, braços e antebraços, coxas e canelas, cauda, arma e capa.

### Ferramentas avaliadas

| Ferramenta | Licença | O que oferece | Uso aqui |
| --- | --- | --- | --- |
| [Rigby2D](https://github.com/jaisurya-dev-art/rigby2d) | Apache-2.0, código aberto | Editor no navegador ou desktop. AutoRig a partir de PSD, SVG ou PNG em camadas. Plugin oficial para Phaser 3.60+ (`this.add.rigby()`, WebGL). Exporta sprite sheets. Python e MCP para automação | **Recomendada** |
| [Bone 2D](https://github.com/iamgatz/Bone-2D) | MIT, código aberto | Editor no navegador com AutoRig. Exporta sprite sheet com JSON, sequência PNG e formato Spine. Player web próprio em MIT | Alternativa |
| [DragonBonesJS](https://github.com/DragonBones/DragonBonesJS) | MIT (runtime) | Runtime com suporte a Phaser 3.12+. Hoje recomenda o editor LoongBones | Reserva |
| Spine | Editor pago. O runtime exige licença do editor | Padrão da indústria | Não recomendada |
| [facebookresearch/AnimatedDrawings](https://github.com/facebookresearch/AnimatedDrawings) | MIT | Anima desenhos humanoides simples a partir de uma imagem | Não serve para arte 3D com armadura |
| [pyxld-kris/clash-royale-clone](https://github.com/pyxld-kris/clash-royale-clone) | — | Clone em Phaser com animação quadro a quadro em pixel art (`helpers/generateAnimations.js`) | Só referência |

Rigby2D e Bone 2D são de 2026 e não foram testados aqui. A maturidade deles será validada no spike.

### Decisão técnica a tomar no spike

- **Runtime esquelético** (plugin do Rigby2D): poucos KB por personagem, animação suave, exige WebGL. Em aparelhos sem WebGL, usa o sprite estático.
- **Sprite sheet pré-renderizado:** funciona em Canvas. Custo estimado de 200 a 350 KB por personagem no HTML, ou cerca de 7 MB a mais com 20 personagens. Essa é uma estimativa a confirmar.

### Pipeline proposto

1. **Moldes de esqueleto reutilizáveis:**
   - Bípede: Lupus, Íris, Nival, Bambu, Louva-a-deus, Salamandra e Rainha.
   - Pesado: Granito e Escaravelho.
   - Voador: Morcegos e Baiacu.
   - Miniatura: Formigas.

   Com nomes de ossos padronizados, as animações de um molde servem para todos os personagens dele. O trabalho por personagem passa a ser arte e ajuste do rig.
2. **Arte em partes:** o gerador de imagens recebe o sprite atual como referência e um prompt de "folha de partes", com pose neutra em 3/4 virada para a direita e membros sem sobreposição. A limpeza é feita em Photopea ou Krita quando necessário. Este ambiente não gera imagens: os prompts e a especificação de camadas são entregues na fase.
3. **Animações por molde:**
   - idle
   - walk
   - attack, com quadro de impacto no início, alinhado ao dano imediato da simulação
   - hit
   - death

   A spawn continua como efeito.
4. **Integração em `view.mjs`:** o estado da simulação escolhe a animação (`walk`, `swing`, `flash`, morte), sem tocar na simulação.

### Fora do escopo inicial

Vistas de frente e de costas dobrariam a arte (decisão D7). O jogo mantém uma vista 3/4 espelhada, como hoje.

## 5. Arquitetura-alvo

### 5.1 Cartas orientadas a dados (Fase 1)

```js
// IDs continuam sendo o índice no array, apenas acrescentados ao final. Não reordene.
{name, cost, kind:'troop'|'spell'|'building', role, desc, tags:['swarm','tank','air','splash','siege'],
 hp, dmg, rate, range, speed, size, mass, fly, count, formation,
 targets:{air:true, ground:true, only:null|'towers'},
 attack:{kind:'melee'|'projectile'|'spin', splash:0, slow:null, stun:0, firstHitMult:1, everyNth:null},
 onDeath:null|{radius, dmg, air:false}, spawner:null|{card, every, count, onDeploy:true},
 spell:null|{delay, radius, dmg, towerMult, pulses, interval, heal},
 art:{portrait:'c0', sprite:'u0', rig:null|'biped', height:78}, fx:{color}}
```

O motor, a tela e o bot leem somente esses campos. Nenhum `id===` deve permanecer. O mesmo desenho aparece em [kusum-bhattarai/Clash-Royale-Clone](https://github.com/kusum-bhattarai/Clash-Royale-Clone) (MIT, C++): `CardSpec` em registro, IA como controlador, semente determinística e testes de caracterização.

### 5.2 Jogadores, controladores e regras da partida

- `Battle(config, players)`. Cada jogador tem `{team, deck, mana}`, e as torres pertencem ao time. A jogada passa a ser `deploy(player, slot, x, y)`.
- O bot vira um controlador externo (`src/bot.mjs`) que chama `deploy`. A adaptação (`used`, `lanes`) usa eventos de jogada.
- `config = {duration:180, overtime:45, speedScale, towers:{...}, mana:{start:6, max:10, period:2.45, phases:[{from:60, mult:2}]}}`. Um modo é um objeto de configuração.
- O ritmo do bot é dividido pelo multiplicador de mana atual. O contra-ataque usa tags em vez da matriz 7×8. O baralho do bot muda por arena.

### 5.3 Multiplayer (Fases 5 e 6, Cloudflare depois)

Lockstep determinístico com servidor de sala.

1. O servidor valida cada jogada na própria simulação, marca `execTick = tickServidor + D` (D entre 4 e 6 ticks) e repassa a todos.
2. Os clientes ficam D ticks atrás e avançam só até o último tick confirmado.
3. A cada 2 s, os clientes comparam um hash do estado com o servidor.
4. A reconexão repete o log de comandos.
5. O bot preenche vagas vazias no servidor.
6. O handshake compara a versão do build.

Snapshots exigiriam serializar estado com referências de objeto, além de interpolação e banda maior. WebRTC P2P falha atrás de NAT móvel.

Limite conhecido: o cliente recebe as cartas dos outros jogadores. É aceitável entre amigos.

Infraestrutura: um módulo de sala em JavaScript puro com dois adaptadores. Node com `ws` serve para desenvolvimento e rede local. Cloudflare Worker com Durable Object fica para produção. O plano gratuito oferece 100 mil requisições e 13.000 GB-s por dia. Uma partida de 3 min a 128 MB consome cerca de 23 GB-s, o que dá uma estimativa de algumas centenas de partidas por dia. O GitHub Pages continua servindo o HTML.

## 6. Roadmap

Cada fase termina em um **portão**, o único ponto em que se roda o conjunto completo de verificações. Durante a fase, rode somente `npm test`, que leva menos de 1 s. Não reabra auditorias entre portões.

**Publicação:** o Pages publica a partir de `main`. O trabalho do agente fica na branch de desenvolvimento e chega ao jogo publicado quando o proprietário faz o merge. Isso vale também para builds feitos nessa branch.

### Fase 0 — Torres, ritmo e base de verificação (P)

- [ ] Afastar as torres e ajustar velocidade, alcance e layout conforme a seção 2.
- [ ] Trocar `Math.hypot` por `Math.sqrt` (B9).
- [ ] Gravar replays de referência ("golden"): 12 partidas semeadas, com o jogador roteirizado de `balance.mjs` contra o bot nos 6 níveis, e hash do estado final em `golden.json`. Eles provam que uma refatoração não mudou o comportamento.
- [ ] Unificar `check.cjs` e `mobile.cjs` em um smoke test com asserções, caminho do Chromium por variável ou detecção, e validação da folga entre torres e HUD.
- [ ] Rodar `npm test` no CI antes do deploy do Pages.

**Portão:** `npm test`, golden, smoke em 390×844, 844×390 e 1440×900, e uma partida do proprietário no celular pelo Pages.

### Fase 1 — Motor orientado a dados (M)

Refatoração sem mudança de comportamento.

- [ ] Esquema da seção 5.1 para as 8 cartas atuais, removendo todo `id===` (B1).
- [ ] Jogadores e controladores, com o bot fora de `step` (B2, B3).
- [ ] `config` de partida, incluindo torres e velocidade (B4, B11).
- [ ] Perfil v2 com campo `version`, validação numérica, migração do v1 e arrays ajustados ao número de cartas (B7). A chave passa a ser `torres-arcanas-v2`, com leitura do v1.

**Portão:** golden idêntico, `npm test` e smoke.

### Fase 2 — Modos de mana, desempenho e 2×2 offline (M)

- [ ] Modos Clássico (1×, depois 2× no fim), 2×, 3×, 5× e Mana Infinita. Troféus contam só no Clássico (D4). O ritmo do bot acompanha o multiplicador (B5).
- [ ] Grade espacial em `separate` e `target`, com meta de 200 unidades abaixo de 0,5 ms/passo. Migração para `Phaser.AUTO` (WebGL) com fallback (R1–R3). Atualize o golden uma vez e registre.
- [ ] 2×2 contra bots: você e um bot aliado contra dois bots, com HUD do aliado.

**Portão:** testes de mana por modo e de jogada por jogador, benchmark e smoke.

### Fase 3 — Animação articulada (M para o pipeline, P por personagem depois)

- [ ] Spike com Lupus: arte em partes, AutoRig no Rigby2D, quatro animações, integração pelo runtime esquelético e pelo sprite sheet. Comparar tamanho do HTML, FPS no celular e aparência. Decidir runtime e ferramenta.
- [ ] Moldes de esqueleto (bípede, pesado, voador, miniatura) com nomes de ossos padronizados e animações reutilizáveis.
- [ ] Mapeamento de estado para animação em `view.mjs`, com fallback estático.
- [ ] Refazer as 7 unidades atuais em partes, começando pelos bípedes.
- [ ] Prompts e especificação de camadas para o gerador de imagens, para uso também na Fase 4.

**Portão:** comparação do spike documentada, smoke e uma partida no celular com as 7 unidades animadas.

### Fase 4 — Novas cartas e coleção (G, em lotes)

As novas cartas já nascem com arte em partes e rig. Por isso esta fase vem depois da Fase 3, para não produzir arte duas vezes.

- [ ] Componentes: `formation`, `projectile.splash`, `onDeath`, `spawner`, `targets.only`, `mass` e `spell` genérico.
- [ ] Coleção: escolher 8 entre N cartas, com desbloqueio por arena e sem níveis de carta (D3).
- [ ] Baralhos do bot por arena e contra-ataque por tags.
- [ ] Matriz de duelos automatizada em `balance.mjs`: cada tropa contra cada outra, normalizada pela mana.
- [ ] Lote A, depois lote B, depois lote C.

**Portão por lote:** `npm test`, matriz de duelos, smoke e uma partida do proprietário.

### Fase 5 — Multiplayer 1×1 (G)

- [ ] Módulo de sala puro (seção 5.3), testado em Node com clientes simulados que devem terminar com hashes idênticos.
- [ ] Adaptadores Node `ws` e Cloudflare Durable Object.
- [ ] Sala privada com código de 4 letras, revanche e saída. Sem contas e sem troféus.
- [ ] Tela invertida para o time 0 e HUD do jogador local (B8).

**Portão:** teste de sala em Node, duas abas Playwright no servidor local e uma partida entre dois celulares em redes diferentes.

### Fase 6 — Multiplayer 2×2 e acabamento (M)

- [ ] Salas de 4 vagas com bot nas vazias, HUD e emotes do aliado.
- [ ] Opcionais: replays a partir do log, ativação da torre central, PWA offline e ranqueada com contas.

**Portão:** partida 2×2 com 3 ou 4 aparelhos.

## 7. Decisões

| ID | Decisão | Estado |
| --- | --- | --- |
| D1 | Hospedagem | **Resolvida:** GitHub Pages para o HTML. Cloudflare fica para o multiplayer, na Fase 5 |
| D2 | Nomes | **Resolvida:** nomes da seção 3 aprovados |
| D3 | Progressão | Recomendação: desbloqueio por arena, sem níveis de carta |
| D4 | Troféus nos modos | Recomendação: só no Clássico |
| D5 | `index.html` no git | Recomendação: fazer o CI gerar o build e deixar de versionar o arquivo, ajustando `pages.yml`, AGENTS.md e README |
| D6 | Licença | Pendente |
| D7 | Vistas de frente e costas | Recomendação: não por enquanto, manter a vista 3/4 espelhada |
| D8 | Ritmo | Recomendação: velocidades ×0,75 junto com o afastamento, com teste humano antes de ir a 0,6 |

## 8. Riscos

- **Arte em partes** é o maior gargalo: são 7 personagens refeitos mais os novos. Mitigação: moldes compartilhados, prompts padronizados e lote pequeno no spike.
- **Ferramentas de animação novas.** Mitigação: o spike decide e o sprite sheet funciona como plano B independente de runtime.
- **Ritmo mais lento** muda o balanceamento e o bot. Mitigação: golden, `balance.mjs` e teste humano no portão da Fase 0.
- **Dessincronização** entre navegadores. Mitigação: B9, hash periódico e golden.
- **Desempenho mobile** com 2×2, 5× e animação. Mitigação: grade espacial, WebGL e benchmark nos portões.
