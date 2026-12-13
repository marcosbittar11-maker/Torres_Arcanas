# Torres Arcanas

Jogo de arena em tempo real para navegador, com três torres por lado, cartas de tropas e feitiços, bots adaptativos e progressão por troféus. Interface em português, controles por toque e mouse e arte própria de fantasia com animais.

O arquivo index.html inclui motor, código, imagens, fontes e efeitos sonoros procedurais. Após carregar, executa sem backend ou acesso à rede.

## Jogar e desenvolver

Use Node.js 22 ou superior e npm. A versão inicial foi construída com Node.js 24.22.3 e npm 11.19.1.

```sh
npm ci
npm test
npm run build
npm start
```

Abra http://localhost:3000. O servidor escuta em 0.0.0.0:3000. Para acessar de um celular na mesma rede, use o IP do computador nessa porta, quando a rede permitir.

O servidor lê o HTML na inicialização. Após alterar fontes, faça o build e reinicie o servidor.

Também é possível abrir index.html diretamente em um navegador desktop. A execução de arquivos locais no mobile depende do navegador e do sistema. A prévia de HTML do app Arquivos no iOS pode limitar JavaScript. Para mobile, prefira hospedagem HTTPS.

## Controles

- Clique em Batalhar ou selecione uma carta e posicione uma tropa para iniciar.
- Selecione uma carta e toque na arena, ou arraste a carta até o destino.
- Use 1 a 4 para selecionar cartas.
- Use Esc para cancelar seleção, fechar um menu ou pausar.
- Use Espaço para iniciar ou abrir opções durante uma partida.
- O botão de som ativa ou silencia o áudio, liberado pelo navegador após interação.

Tropas são posicionadas no lado azul. Feitiços podem ser lançados em qualquer ponto da arena. O menu Baralho permite trocar a ordem das oito cartas antes da partida.

## Estrutura

| Arquivo ou pasta | Responsabilidade |
| --- | --- |
| src/engine.mjs | Configuração, jogadores, torres, movimento, combate e troféus |
| src/cards.mjs | Atributos, habilidades, arte e efeitos das cartas |
| src/bot.mjs | Criação do duelo, controlador e adaptação |
| src/profile.mjs | Perfil v2, validação e migração |
| src/app.mjs | Menus, entrada, perfil local, sons e integração com a simulação |
| src/view.mjs | Cena Phaser, seleção de poses, efeitos e coordenadas |
| src/rig.mjs e src/puppet.mjs | Moldes, juntas, clipes e montagem das imagens |
| src/gallery.mjs | Galeria de animações e cena de desempenho |
| src/style.css | Layout responsivo |
| src/page.html | Template do HTML final |
| assets/ | Imagens WebP utilizadas no jogo |
| generated_images/ | Artes originais geradas para esta versão |
| atlas.sh | Recortes com ImageMagick |
| build.mjs | Empacotamento em um HTML autocontido |
| index.html | Artefato jogável gerado e versionado |
| server.mjs | Servidor local e rota de download |
| verify.mjs | Testes das regras |
| golden.mjs e golden.json | Hashes de 12 partidas reproduzíveis |
| smoke.cjs | Fluxo da interface com Playwright, toque e mouse |
| tools/timing.mjs | Tempo da implantação até a margem e da margem ao dano |
| balance.mjs | Simulações de balanceamento |
| DESENVOLVIMENTO.md | Histórico, decisões e pendências para continuar |

## Verificação

Durante uma fase, rode `npm test` para conferir regras e as 12 partidas de referência. O comando `node golden.mjs --update` substitui a referência e só deve ser usado ao aprovar mudanças de comportamento. Uma refatoração deve passar com o arquivo existente.

No portão, reconstrua com `npm run build` e rode `node smoke.cjs`. O roteiro confere a migração de um perfil v1 e serve o HTML por interceptação local do Playwright e dispensa servidor. Ele verifica menu, baralho após recarga, batalha, mana, pausa, desistência, erros de página e colisões das barras de vida com a mão e o cronômetro em 390×844, 844×390 e 1440×900. Também confere o layout em 720×920.

A cena usa Phaser.AUTO. Para testar Canvas use `?renderer=canvas`. Abra `?rigs` para examinar os seis clipes de cada personagem e `?stress` para ver 60 tropas em movimento. Use `&renderer=canvas` para combinar as opções. O smoke exige que o Chromium consiga iniciar WebGL, além de Canvas, e compara os pixels de quatro quadros da passada. Mede o custo do Phaser e o intervalo entre quadros com CPU normal e com desaceleração de 4× por CDP. Os prompts e instruções de montagem estão no DESENVOLVIMENTO.md.

Playwright é uma ferramenta externa disponível no ambiente de desenvolvimento. Se faltar, instale-o no ambiente de testes com `npm install --no-save --package-lock=false playwright`. A busca pelo Chromium segue a ordem `CHROMIUM_PATH`, `/opt/pw-browsers/chromium`, `/usr/bin/chromium` e navegador padrão do Playwright. As capturas ficam no diretório temporário do sistema, com prefixo `torres-`.

Use `node tools/timing.mjs` para medir o ritmo em passos de 1/40 s. O script verifica os mínimos de Lupus e Granito. A opção `--baseline` permite medir uma versão anterior sem impor esses limites.

## Publicação e continuidade

O workflow de GitHub Pages publica o index.html versionado quando ele muda na main. A rota /Torres-Arcanas.html do servidor local oferece o mesmo conteúdo como download.

Comece por [DESENVOLVIMENTO.md](DESENVOLVIMENTO.md). Edite src/ e mantenha index.html sincronizado com npm run build.

As bibliotecas e fontes têm licenças próprias, incorporadas pelo build ao HTML. O campo ISC no package.json veio da inicialização automática e precisa de decisão do proprietário antes de ser tratado como concessão de licença do código e das artes.
