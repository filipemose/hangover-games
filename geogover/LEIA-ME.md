# Geogover

Jogo de geografia ao vivo, até 10 pessoas por sala: aparece uma foto de rua em 360° e cada um clica no mapa para chutar o país. Modos por pontos, eliminatório e treino sozinho. Sem etapa de build.

- `index.html`, `estilo.css`, `tela.js`: interface, com a bússola no topo
- `partida.js`: sala, anfitrião e chutes
- `jogo.js`: regras e pontos
- `pano.js`: visor da foto 360 (WebGL2)
- `mapa.js` e `mundo.json`: mapa clicável, com nomes em português
- `fotos.json`: país (`p`), autor (`a`), licença (`l`), página original (`u`), tamanho (`b`) e, no site, rotação da câmera (`r`) e quantos graus do chão cobrir (`t`, opcional) de cada foto
- `famosos.json`: as fotos do modo Lugares famosos. Além dos campos acima, o nome do ponto turístico (`n`), a direção dele na foto 360 (`v`, em graus), outro país aceito quando fica na divisa (`o`) e, nas fotos comuns, o endereço da imagem (`i`), sem `r`
- `rede.js`: única parte que sabe como os jogadores se falam (a mesma do Desenhista)
- `config.js`: endereço e chave pública do Supabase. Os canais usam o prefixo `geogover-`

## Fotos

São da comunidade do Mapillary (CC BY-SA 4.0). O crédito aparece depois de cada rodada e em "Créditos das fotos". No site elas não ficam guardadas aqui: a função `/api/foto` pergunta ao Mapillary o endereço da foto original e redireciona o navegador. Ela precisa da variável de ambiente `MAPILLARY_TOKEN` no projeto da Vercel. O token não entra no repositório. As prévias da Vercel, que não têm o token, usam a função do site publicado.

O tempo da rodada só começa quando a foto abre para todos. Se o caminho direto falhar (bloqueador de anúncios, por exemplo), o arquivo vem pelo servidor (`&pelo=1`). Se ainda assim não vier, a sala toda recebe outra foto; se nenhuma vier para ninguém, o jogo para e mostra "Tentar de novo".

A direção da bússola vem da rotação da câmera calculada pelo Mapillary (`r`), que também nivela a foto.

Para incluir fotos, acrescente linhas em `fotos.json` (`f` é o número da foto no Mapillary). Antes, abra a foto em tela cheia e olhe também para o chão: muita gente estampa ali o nome do país ou uma marca, e o `t` cobre isso (40 costuma bastar).

### Lugares famosos

Quem cria a sala escolhe entre "Mundo todo" e "Lugares famosos". O chute continua sendo o país. As fotos 360 são do Mapillary. Onde não há 360 boa, entra foto comum do Wikimedia Commons, com 3.840 pixels de largura, licença livre e crédito depois do chute; o navegador busca direto no endereço `i` e, se falhar, pela função (`&pelo=1`). O Wikimedia só serve miniaturas em certas larguras (1.920 e 3.840 servem). O sorteio escolhe primeiro o lugar e depois a foto, e não repete lugar em 25 rodadas.

## Limites

As regras rodam no navegador do anfitrião. Entre amigos funciona bem, mas alguém com conhecimento técnico consegue ver a resposta. Fronteiras: Natural Earth, domínio público.
