# Fut Hangover (nome provisório)

Jogo de técnico de futebol no estilo Elifoot. Por enquanto dá para jogar sozinho, com times reais ou inventados, e a pasta não aparece na página inicial. A carreira fica salva no navegador. O nome aparece em `index.html` e no começo de `tela.js`.

- `regras.js`: todos os números de equilíbrio
- `motor.js`: a partida, minuto a minuto (chances, tática, cartões, lesões, trocas, pênaltis e notas)
- `temporada.js`: escalação, 4 divisões de 20, duas copas, evolução, idade, aposentadoria e mercado dos robôs
- `carreira.js`: quem joga: dinheiro, contratos, compra, leilão, convites, demissão e o salvamento
- `tela.js`, `estilo.css`, `index.html`: as telas
- `times.js`: 322 times reais das 16 divisões, com cores e força, sem escudo e sem jogadores (gerado por script)
- `nomes.js`: nomes inventados e cores
- `hangover.js`: o time da galera, com posição, camisa e selos sorteados a cada jogo novo
- `sorte.js`: sorteio com semente; a mesma semente repete a mesma partida
- `robos/`: testes

Falta: salas com amigos e leilão entre pessoas. Os jogadores reais vêm de um arquivo que cada um carrega na tela inicial e que fica só no navegador. Esse arquivo não deve entrar neste repositório, que é público.

## Testar

```
node --test fut/robos/*.test.mjs
node fut/robos/equilibrio.js liga      # ou taticas, elencos, carreira; sem nada, roda tudo
```

Mudou um número em `regras.js`? Rode `equilibrio.js` de novo. O que se espera: 2,5 a 3 gols por jogo, time 15 pontos mais forte vencendo de 65% a 70%, as oito formações com quase os mesmos pontos, elenco de 12 sem levar vantagem e as divisões mantendo a distância em 30 temporadas.
