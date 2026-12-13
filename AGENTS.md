# Orientações para agentes

Leia README.md, DESENVOLVIMENTO.md e ROADMAP.md antes de alterar o jogo. Siga as fases e os portões de verificação do ROADMAP.

- Edite src/. index.html é gerado por npm run build.
- Mantenha o HTML final autocontido, incluindo imagens, fontes e motor.
- Preserve generated_images/ e os recortes em assets/.
- Durante uma fase, execute npm test. No portão, gere index.html e use node smoke.cjs para conferir desktop e mobile. Preserve golden.json durante refatorações.
- As dependências e caminhos dos testes de navegador estão no README.
- Preserve a separação entre simulação e renderização Phaser.
- Os IDs das cartas são seus índices no array cards e estão ligados ao perfil salvo, às imagens e ao bot.
- O perfil usa torres-arcanas-v2. A migração em src/profile.mjs lê o v1 quando falta o v2 e preserva a chave antiga.
- Preserve o afastamento das torres laterais solicitado pelo usuário e documentado em DESENVOLVIMENTO.md.
- Confirme os resultados das ferramentas antes de declarar push, publicação ou acesso mobile.
