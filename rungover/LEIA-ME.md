# Rungover

Corrida em 3D, com a câmera atrás do carro e poderes, para até 10 pessoas no computador. Sem etapa de build. As salas usam o mesmo Supabase do Geogover (`../geogover/config.js` e `supabase.js`).

- `index.html`, `estilo.css`, `tela.js`: interface, teclado e painéis
- `partida.js`: sala, quem comanda, largada, pontos e campeonato
- `corrida.js`: a corrida em si, com robôs, poderes e a posição dos outros carros
- `fisica.js`: como o carro anda · `poderes.js`: poderes, chances e duração
- `pistas.js`: sorteio do traçado e dos objetos · `cenario.js`, `carros.js`, `supercarros.js`, `formas.js`, `icones.js`, `pintura.js`: desenho em 3D · `materiais.js`: acabamento (chão, lataria, mar, céu, brilho e linhas de velocidade; `Espelho` desenha o reflexo na água e no asfalto molhado, `Redoma` o que a lataria reflete) · `som.js`: sons
- `three.js`: só as partes usadas da biblioteca three.js 0.188.0 (MIT), reunidas com esbuild
- `rede.js`: sala pelo Supabase · `malha.js`: conexão direta entre os jogadores

## Como se joga

WASD dirige, Shift usa o turbo, Espaço é o freio de mão, E usa o poder, Q troca entre os dois poderes guardados e C troca a câmera. O turbo volta sozinho em uns 12 segundos, e derrapar com o freio de mão enche mais rápido. São 3 voltas por corrida e pontos por posição (15, 12, 10, 8, 6, 5, 4, 3, 2, 1). Os carros se atravessam.

Quanto mais rápido o carro, mais aberta a curva: quem só acelera sai da pista. O freio fecha a curva e o freio de mão gira a traseira, perdendo menos embalo.

A pista sai de um número sorteado por quem comanda a sala: o mesmo número monta a mesma pista em todos os navegadores. Mudar `pistas.js` muda as pistas, então todos precisam estar na mesma versão da página.

Cada pista tem até 4 rampas, também sorteadas, nas retas. No ar o carro segue reto e passa por cima de poças e garrafas; cair dentro da pista enche 20% do turbo. No mapinha, elas são os traços laranja.

Também há até 3 faixas de boost, em azul, que ocupam só um lado da pista: passar por cima dá 0,85 segundo de energético.

## Rede

Cada um calcula o próprio carro e manda a posição 20 vezes por segundo direto para os outros (WebRTC). Pelo Supabase passam só a entrada na sala, a largada e o resultado, porque o plano grátis aceita 100 mensagens por segundo no projeto todo. Se dois jogadores não conseguem se ligar, um terceiro repassa; quem não se liga a ninguém usa um canal de apoio pelo Supabase, mais lento.

Na conexão direta, o endereço IP de cada jogador fica visível para os outros da sala, como em qualquer jogo sem servidor próprio. E, como cada navegador calcula o próprio carro, quem sabe programar consegue trapacear.

## Testar

Sirva a raiz do repositório (`npx serve`) e abra `rungover/?local` em duas abas: a sala funciona sem servidor, só neste navegador. `?direta=nao` força o canal de apoio. No próprio computador e nas prévias da Vercel, o jogo não reserva o apelido no ranking.
