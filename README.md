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
| src/engine.mjs | Regras, cartas, torres, movimento, combate, bot e troféus |
| src/app.mjs | Menus, entrada, perfil local, sons e integração com a simulação |
| src/view.mjs | Cena Phaser, sprites, efeitos e coordenadas |
| src/style.css | Layout responsivo |
| src/page.html | Template do HTML final |
| assets/ | Imagens WebP utilizadas no jogo |
| generated_images/ | Artes originais geradas para esta versão |
| atlas.sh | Recortes com ImageMagick |
| build.mjs | Empacotamento em um HTML autocontido |
| index.html | Artefato jogável gerado e versionado |
| server.mjs | Servidor local e rota de download |
| verify.mjs | Testes das regras |
| check.cjs | Roteiro de interface e resoluções com Playwright |
| mobile.cjs | Verificação por toque e persistência com Playwright |
| balance.mjs | Simulações de balanceamento |
| DESENVOLVIMENTO.md | Histórico, decisões e pendências para continuar |

## Testes de navegador

Os scripts usam Playwright e Chromium em /usr/bin/chromium. Playwright estava disponível globalmente no ambiente inicial e está fora das dependências do projeto. Em outra máquina, instale-o explicitamente.

```sh
npm install --no-save --package-lock=false playwright
node check.cjs
```

Com npm start rodando em outro terminal, execute node mobile.cjs. Ajuste executablePath nos scripts se o Chromium estiver em outro caminho. Capturas são gravadas em /tmp, portanto esses roteiros foram preparados para Linux.

O teste desktop intercepta a navegação para servir o HTML do disco. Ele captura telas e registra erros no console. O teste mobile usa a porta 3000 e contém asserções.

## Publicação e continuidade

Um host estático pode servir index.html diretamente. A rota /Torres-Arcanas.html do servidor local oferece o mesmo conteúdo como download. Subir este repositório ao GitHub não configura hospedagem pública automaticamente.

A prévia privada do ambiente inicial exigiu login no ChatGPT. O usuário relatou erro 400 após autenticar. A solução de hospedagem mobile continua pendente.

Comece por [DESENVOLVIMENTO.md](DESENVOLVIMENTO.md). Edite src/ e mantenha index.html sincronizado com npm run build.

As bibliotecas e fontes têm licenças próprias, incorporadas pelo build ao HTML. O campo ISC no package.json veio da inicialização automática e precisa de decisão do proprietário antes de ser tratado como concessão de licença do código e das artes.
