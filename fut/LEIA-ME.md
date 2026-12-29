# Fut Hangover (nome provisório)

Jogo de técnico de futebol no estilo Elifoot. Por enquanto dá para jogar sozinho, com times inventados, e a pasta não aparece na página inicial. A carreira fica salva no navegador. O nome aparece em `index.html` e no começo de `tela.js`.

- `regras.js`: todos os números de equilíbrio
- `motor.js`: a partida, minuto a minuto (chances, tática, cartões, lesões, trocas, pênaltis e notas)
- `temporada.js`: escalação, 4 divisões de 20, duas copas, evolução, idade, aposentadoria e mercado dos robôs
- `carreira.js`: quem joga: dinheiro, contratos, compra, leilão, convites, demissão e o salvamento
- `tela.js`, `estilo.css`, `index.html`: as telas
- `nomes.js`: nomes e cores inventados
- `hangover.js`: o time da galera, com posição, camisa e selos sorteados a cada jogo novo
- `sorte.js`: sorteio com semente; a mesma semente repete a mesma partida
- `robos/`: testes

Falta: salas com amigos, leilão entre pessoas e os times reais. Os testes usam times inventados. A lista de jogadores reais não deve entrar neste repositório, que é público.

## Testar

```
node --test fut/robos/*.test.mjs
node fut/robos/equilibrio.js liga      # ou taticas, elencos, carreira; sem nada, roda tudo
```

Mudou um número em `regras.js`? Rode `equilibrio.js` de novo. O que se espera: 2,5 a 3 gols por jogo, time 15 pontos mais forte vencendo de 65% a 70%, as oito formações com quase os mesmos pontos, elenco de 12 sem levar vantagem e as divisões mantendo a distância em 30 temporadas.
