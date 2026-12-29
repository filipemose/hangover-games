# Hangover Games

Jogos de navegador para jogar com os amigos. Site estático, sem etapa de build: cada jogo fica em uma pasta e `index.html` é a página inicial.

- `desenhista/`: desenho ao vivo, com os modos adivinhar, votação e telefone sem fio ([detalhes](desenhista/LEIA-ME.md))
- `rabisco/`: só leva quem tem um convite antigo para `desenhista/`, com o código da sala
- `escala/`: acertar o tamanho das coisas no olho, com desafio diário ([detalhes](escala/LEIA-ME.md), [créditos das silhuetas](escala/CREDITOS.md))
- `geogover/`: descobrir o país por uma foto em 360°, por pontos ou eliminatório ([detalhes](geogover/LEIA-ME.md)). As fotos vêm do Mapillary por `api/foto.js`, que precisa da variável `MAPILLARY_TOKEN` na Vercel
- `ressaca/`: tabuleiro de compra e venda de bairros de Vitória, com bares, Blitz e eventos, de 2 a 6 pessoas no mesmo aparelho ([detalhes](ressaca/LEIA-ME.md))
- `rungover/`: corrida com poderes, só no computador, até 10 pessoas, com pista nova a cada corrida ([detalhes](rungover/LEIA-ME.md))
- `truco/`: truco paulista e mineiro em primeira pessoa, em duplas, com robôs nos lugares vazios ([detalhes](truco/LEIA-ME.md))
- `ranking/`: apelido e ranking por dia, semana e geral ([detalhes](ranking/LEIA-ME.md))

Para incluir um jogo, crie a pasta dele, ponha uma imagem em pé (1080 × 1440) em `capas/` e acrescente um quadrado em `index.html`. As salas ao vivo usam um único projeto no Supabase, com um prefixo por jogo no nome dos canais.

Capas: a do Geogover usa uma foto de Bahai_Praha no Mapillary (CC BY-SA 4.0, editada, mesma licença); a do Escala usa silhuetas do próprio jogo; as do Rungover e do Truco são cenas dos próprios jogos; as outras são renders próprios.
