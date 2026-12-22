# Hangover Games

Jogos de navegador para jogar com os amigos. Site estático, sem etapa de build: cada jogo fica em uma pasta e `index.html` é a página inicial.

- `rabisco/`: desenho ao vivo, com os modos adivinhar, votação e telefone sem fio ([detalhes](rabisco/LEIA-ME.md))

Para incluir um jogo, crie a pasta dele e acrescente um cartão em `index.html`. As salas ao vivo usam um único projeto no Supabase, com um prefixo por jogo no nome dos canais.
