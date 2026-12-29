# Truco

Truco paulista e mineiro em primeira pessoa, para 4 lugares em duplas. Quem falta vira robô. Sem etapa de build. As salas usam o mesmo Supabase do Geogover (`../geogover/config.js` e `supabase.js`).

- `index.html`, `estilo.css`, `tela.js`: interface, mouse, toque e teclado
- `partida.js`: mesa, quem comanda, cartas cifradas, tempo e robôs · `rede.js`: sala pelo Supabase
- `regras.js`: as regras, sem tela e sem rede · `robos.js`: como os robôs decidem · `regras.teste.mjs`: testes (`node --test truco/regras.teste.mjs`)
- `cena.js`: câmera, mãos e cartas · `boteco.js`: cenário e luzes · `cartas.js`: desenho do baralho · `bichos.js`: personagens, sinais e gestos · `som.js`: sons e o grito, na voz do navegador
- `bichos/`: malhas e estampas dos personagens, geradas por `fonte/esculpir.py`; o rosto do Caramelo vem de uma imagem (`fonte/caramelo.png`) projetada de frente na malha
- `three.js`: só as partes usadas da biblioteca three.js 0.188.0 (MIT), reunidas com esbuild

## Regras escolhidas

| | Paulista | Mineiro |
|---|---|---|
| Baralho | 40 cartas, sem 8, 9 e 10 | 27 cartas: Q, J, K, A, 2, 3 e as manilhas |
| Manilha | a carta seguinte à que virou | 4 de paus, 7 de copas, ás de espadas, 7 de ouros |
| Valor da mão e dos pedidos | 1, 3, 6, 9, 12 | 2, 4, 8, 10, 12 |
| Mão especial | com 11: joga por 3 ou corre e dá 1 | com 10: joga por 4 ou corre e dá 2 |
| As duas duplas na mão especial | jogam sem ver as cartas | jogam vendo as próprias cartas |

Nos dois: a partida vai a 12; empatou a primeira vaza, vale a segunda; empatou depois, vale a primeira; três empates, ninguém marca. Depois de um empate, sai quem jogou primeiro a carta que empatou. Truco se pede na própria vez, e a primeira resposta da dupla vale. Da segunda vaza em diante a carta pode ir coberta. Para mudar valores, veja `VERSOES` em `regras.js`.

## Sinais

São dez gestos, e todos na mesa veem. Nenhum tem significado no jogo: a tela mostra só o nome do gesto e cada um interpreta como quiser. Os robôs fazem gestos ao acaso, sem relação com as cartas, e não leem os dos outros. Para incluir um gesto: duração em `GESTOS` e movimento em `Bicho.quadro` (`bichos.js`), botão em `GESTO` (`tela.js`).

## Segredo das cartas

Quem comanda a mesa embaralha no próprio navegador e manda a mão de cada um cifrada só para ele. Os outros não conseguem ler, mas quem comanda, se souber programar, consegue ver as cartas de todos. Se quem comanda sai, o próximo assume, os pontos ficam e a mão em andamento é dada de novo.

## Testar

Sirva a raiz do repositório (`npx serve`) e abra `truco/?local` em duas abas: a mesa funciona sem servidor, só neste navegador. No próprio computador e nas prévias da Vercel, o jogo não reserva o apelido no ranking.
