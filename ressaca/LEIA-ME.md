# Ressaca S.A.

Jogo de tabuleiro de compra e venda de bairros de Vitória, de 2 a 6 pessoas no mesmo computador ou celular. Qualquer jogador pode ser automático, para testar sozinho.

- `index.html`: o jogo inteiro (regras, mapa isométrico em forma de ilha, peões, dados e jogador automático)
- As casas, os bares, a viatura, o guarda e os peões são recortes das imagens do Felipe, embutidos no objeto `ART` (webp em base64). O resto do mapa é SVG desenhado no script
- O conteúdo que muda com o grupo fica no objeto `TEMA`, no começo do script: nomes provisórios dos jogadores, as 40 casas, as cores e as cartas de Sorte e Fofoca

Regras próprias do grupo:

- Cantos: Início, Xuri, Vital e Blitz
- Blitz: tire dupla ou mostre a carta Amigo do PM ou Suborno, senão vai pro Xuri
- Vital: quem para leva o Vital para um bairro seu. O aluguel lá é multiplicado por 1,5 e sobe 0,5 a cada troca de lugar
- Números repetidos dão uma jogada extra, só uma por rodada. A dupla que livra da Blitz ou do Xuri não dá jogada extra
- Construções em 4 níveis: Casa nível 1, Casa nível 2, Casa nível 3 e Prédio
- Bares (Cavalo de Troia, Cachaçaria, Abertura e Divino): taxa de consumo de R$ 25, 50 ou 100 conforme quantos o dono tem. Quem tiver os 4 vence
- Também vence quem fechar um lado inteiro do tabuleiro ou for o último que não faliu

Não precisa de servidor. A partida fica salva no navegador.
