# Ranking

Um apelido por pessoa, válido em todos os jogos, e o ranking de cada jogo por dia, semana e geral.

- `index.html`: a página do ranking
- `ranking.js`: o que os jogos usam (reservar o apelido, mandar o resultado, ler a lista)
- `banco.sql`: tabelas e funções. Rode no SQL Editor do Supabase quando mudar; a galeria do Desenhista (`../desenhista/banco.sql`) depende dele

## Regras

- O apelido é único e fica guardado no navegador, sem senha. Em outro aparelho, a pessoa escreve o mesmo apelido e toca em "Sou eu" para continuar com ele e com os pontos. "João" e "joao" contam como o mesmo. Quem troca o apelido leva os pontos junto. Como não há senha, um amigo consegue usar o apelido do outro.
- O dia vira à meia-noite no relógio de quem joga, e a semana começa na segunda.
- Escala: total do desafio do dia, uma vez por dia. Geogover: soma dos pontos das partidas com mais de uma pessoa. Desenhista: vitórias nos modos com pontos, com 3 pessoas ou mais (com duas, sempre dá empate). Treino não conta.
- Os limites em `banco.sql` barram resultados absurdos, mas o resultado vem do navegador: quem sabe programar consegue forjar um.

Para apagar um apelido impróprio, remova a linha em `ranking_jogadores`, no painel do Supabase. Os pontos daquela pessoa saem junto.

## Incluir um jogo

Acrescente o jogo e o teto de pontos em `ranking_pontuar`, no `banco.sql`, rode o arquivo de novo e ponha o jogo na lista `JOGOS` de `index.html`. No jogo, chame `registrar(nome)` na entrada e `anunciar(elemento, jogo, pontos, partida)` no fim.
