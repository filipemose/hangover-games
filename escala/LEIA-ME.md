# Escala

Jogo de acertar o tamanho das coisas no olho: um objeto serve de referência e o jogador ajusta o outro até a proporção parecer certa. São cinco rodadas por partida, com um desafio diário igual para todos e treino livre.

- `index.html`: o jogo inteiro (tela, regras e sorteio)
- `objetos.js`: os objetos, com medidas e desenhos. É gerado; não edite à mão
- `fonte/`: catálogo (`lista.js`), desenhos e o script que gera `objetos.js`
- [CREDITOS.md](CREDITOS.md): autores e licenças das silhuetas

Não precisa de servidor. Os números de cada jogador ficam no próprio navegador. No site, o total do desafio do dia também vai para o [ranking](../ranking/LEIA-ME.md); sem ele, o jogo funciona igual.

## Mudar os objetos

O desafio do dia sai da data, do catálogo e das regras de sorteio. Mudar qualquer um deles troca o desafio de todos os dias, inclusive o de hoje. Ao mudar, aumente também o número `D.v` em `index.html`, que descarta partidas salvas com o catálogo antigo.

Para gerar `objetos.js` de novo, dentro de `fonte/`, com o Playwright instalado e os pacotes `@iconify-json/fluent-emoji-flat` e `@iconify-json/noto` baixados em uma pasta:

```
node montar.cjs <pasta dos pacotes>
```

O caminho do Playwright e o do Chrome estão no próprio `montar.cjs`; ajuste para a sua máquina.
