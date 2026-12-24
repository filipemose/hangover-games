# Desenhista

Jogo de desenho ao vivo, até 10 pessoas por sala, com três modos: adivinhar, votação e telefone sem fio. Sem etapa de build.

- `index.html`, `estilo.css`, `tela.js`: interface
- `partida.js`: sala, anfitrião e transmissão do desenho
- `jogo.js`: regras e pontos
- `tinta.js`: desenho e a cópia dos desenhos entre os jogadores
- `palavras.js`: cerca de 1.200 palavras em quatro níveis (fácil, média, difícil, engraçada)
- `melhores/`: galeria dos desenhos eleitos no fim das partidas
- `banco.sql`: tabela e funções da galeria
- `rede.js`: única parte que sabe como os jogadores se falam

Para testar no computador: `npx serve` nesta pasta e abra duas abas (modo de teste, só entre abas do mesmo navegador).

## Pôr no ar

1. No Supabase, crie um projeto (ou use um que já exista). As salas não usam tabela: só o Realtime, com "Allow public access to channels" ligado, que é o padrão.
2. Em `config.js`, ponha a URL do projeto e a chave pública (publishable ou anon). Nunca a chave secreta.
3. Para a galeria, rode `../ranking/banco.sql` e depois `banco.sql` no SQL Editor. Sem isso o jogo funciona, mas nada é guardado. O começo do arquivo explica como tirar um desenho.
4. Na Vercel, importe o repositório como site estático, sem comando de build, e ligue o domínio.

No plano grátis do Supabase são 100 mensagens por segundo e 2 milhões por mês, somando quem envia e quem recebe. `supabase.js` é a biblioteca supabase-js 2.119.2 (MIT).

As regras rodam no navegador do anfitrião. Entre amigos funciona bem, mas alguém com conhecimento técnico consegue ver a palavra.

