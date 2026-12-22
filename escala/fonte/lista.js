// Catálogo. Colunas: id | nome | artigo | medida em metros | eixo (a altura, c comprimento) | texto | desenho | observação | extras
// desenho: vazio = próprio; s:nome = silhueta em silhuetas/ (PhyloPic, autores em creditos.json); f:nome = Fluent Emoji (Microsoft, MIT); n:nome = Noto Emoji (Google, Apache 2.0)
// extras: r=graus de rotação; L=luminosidade (0 a 1) da cor que vira a tinta da silhueta; sx, sy=ajuste de largura ou altura; f=fração do desenho que corresponde à medida (ex.: altura no ombro); b=tamanho total do desenho em metros
const T={
animal:`
tucano|tucano-toco|o|.56|c|de comprimento|s:tucano|Média de um adulto, do bico ao rabo.|f=1.1
pinguim|pinguim-imperador|o|1|a|de altura|s:pinguim|Em pé; os maiores passam um pouco disso.
capivara|capivara|a|1.2|c|de comprimento|s:capivara|Média de um adulto.
elefante|elefante-africano|o|3.2|a|até o ombro|s:elefante|Média de um macho adulto.|f=0.97
girafa|girafa|a|5|a|de altura|s:girafa|Machos adultos vão de 4,3 a 5,7 m.
trex|tiranossauro rex|o|12.3|c|de comprimento|s:trex|Medida do esqueleto mais completo já achado.
baleia|baleia-azul|a|24|c|de comprimento|s:baleia|Média de uma adulta; o recorde passa de 29 m.
avestruz|avestruz|o|2.4|a|de altura|s:avestruz|Machos vão de 2,1 a 2,75 m.
orca|orca|a|7|c|de comprimento|s:orca|Machos vão de 6 a 8 m.
golfinho|golfinho|o|3|c|de comprimento|s:golfinho|Golfinho-nariz-de-garrafa adulto, de 2,5 a 3,5 m.
jacare|jacaré-açu|o|3.7|c|de comprimento|s:jacare|Macho adulto; os mais velhos passam de 5 m.
urso|urso-polar|o|2.25|c|de comprimento|s:urso|Machos vão de 2 a 2,5 m.
tamandua|tamanduá-bandeira|o|2|c|de comprimento|s:tamandua|Contando o rabo.
tubaraobaleia|tubarão-baleia|o|12|c|de comprimento|s:tubaraobaleia|Média das fêmeas; o maior já medido tinha 18,8 m.
vaca|vaca holandesa|a|1.47|a|até o ombro|s:vaca||f=0.88
cavalo|cavalo|o|1.6|a|até o ombro|s:cavalo|Varia bastante com a raça.|f=0.86
zebra|zebra|a|1.28|a|até o ombro|s:zebra|Zebra-da-planície, de 1,1 a 1,45 m.|f=0.8
porco|porco|o|.8|a|até o ombro|s:porco|Adulto de criação; varia com a raça.|f=0.98
cabra|cabra|a|.7|a|até o ombro|s:cabra|Varia com a raça.|f=0.75
ovelha|ovelha|a|.7|a|até o ombro|s:ovelha|Varia com a raça.|f=0.87
lhama|lhama|a|1.75|a|de altura|s:lhama|Até o topo da cabeça.
camelo|camelo|o|2.13|a|até as corcovas|s:camelo||f=0.93
canguru|canguru-vermelho|o|1.5|a|de altura|s:canguru|Em pé; machos grandes passam de 1,8 m.
hipopotamo|hipopótamo|o|3.9|c|de comprimento|s:hipopotamo|Adultos vão de 2,9 a 5 m.
rinoceronte|rinoceronte-branco|o|3.8|c|de comprimento|s:rinoceronte|Média de um macho.
bisao|bisão-americano|o|1.85|a|até o ombro|s:bisao
tigre|tigre-de-bengala|o|1|a|até o ombro|s:tigre|Vai de 90 cm a 1,1 m.|f=0.88
onca|onça-pintada|a|.7|a|até o ombro|s:onca|Vai de 57 a 81 cm.|f=0.8
gato|gato|o|.25|a|até o ombro|s:gato|Gato doméstico médio.|f=0.7
caramelo|vira-lata caramelo|o|.5|a|até o ombro|s:caramelo|Porte médio; cada um é de um jeito.|f=0.78
flamingo|flamingo|o|1.3|a|de altura|s:flamingo|Vai de 1,1 a 1,5 m.
pato|pato-real|o|.56|c|de comprimento|s:pato|Do bico ao rabo.
coruja|corujão|o|.55|a|de comprimento|s:coruja|O corujão-orelhudo, da cabeça ao rabo.
borboleta|borboleta-monarca|a|.095|c|de envergadura|s:borboleta|De ponta a ponta das asas.
joaninha|joaninha|a|.007|a|de comprimento|s:joaninha|Vai de 5 a 8 mm.
abelha|abelha|a|.013|c|de comprimento|s:abelha|Abelha operária, de 12 a 15 mm.
tubarao|tubarão-branco|o|4.6|c|de comprimento|s:tubarao|Fêmea adulta; os machos têm uns 3,7 m.
jabuti|jabuti|o|.33|c|de comprimento|s:jabuti|Jabuti-piranga adulto; varia.
mamute|mamute-lanoso|o|3|a|até o ombro|s:mamute|Média de um macho.|f=0.86
braquiossauro|braquiossauro|o|20|c|de comprimento|s:braquiossauro|As estimativas vão de 18 a 22 m.
ourico|ouriço|o|.24|c|de comprimento|s:ourico|Ouriço-europeu; varia.
coelho|coelho|o|.4|c|de comprimento|s:coelho|Coelho-europeu adulto.
mosquito|mosquito da dengue|o|.006|c|de comprimento|s:mosquito|Só o corpo, sem contar as pernas.|f=.43
mosca|mosca|a|.0065|c|de comprimento|s:mosca|Mosca doméstica, de 6 a 7 mm.|f=.85
formiga|formiga saúva|a|.01|c|de comprimento|s:formiga|Operária média; a rainha passa de 2 cm.|f=.95
barata|barata|a|.04|a|de comprimento|s:barata|Só o corpo; vai de 2,9 a 5,3 cm.|f=.56
louva|louva-a-deus|o|.07|a|de comprimento|s:louva|Fêmea, de 6 a 8 cm; os machos são menores.|f=.93
libelula|libélula|a|.085|c|de envergadura|s:libelula|Uma espécie americana, de 8 a 9 cm.|
camundongo|camundongo|o|.17|c|de comprimento|s:camundongo|Contando o rabo, que é metade disso.|
rato|ratazana|a|.4|c|de comprimento|s:rato|Contando o rabo; varia bastante.|f=1.15
sapo|sapo-cururu|o|.12|c|de comprimento|s:sapo|Vai de 10 a 15 cm.|
lagartixa|lagartixa|a|.12|c|de comprimento|s:lagartixa|Contando o rabo.|
tartaruga|tartaruga-de-couro|a|2|a|de comprimento|s:tartaruga|A maior tartaruga do mundo, de 1,8 a 2,2 m.|
palhaco|peixe-palhaço|o|.09|c|de comprimento|s:palhaco|O maior chega a 11 cm.|
cavalomarinho|cavalo-marinho|o|.15|a|de altura|s:cavalomarinho|Varia muito com a espécie.|
camaleao|camaleão|o|.5|c|de comprimento|s:camaleao|Macho do camaleão-do-iêmen, contando o rabo.|
piranha|piranha-vermelha|a|.25|c|de comprimento|s:piranha|Raramente passa de 35 cm.|
martelo2|tubarão-martelo|o|3.5|c|de comprimento|s:martelo2|O tubarão-martelo-grande; o recorde é de uns 6 m.|
salmao|salmão|o|.75|c|de comprimento|s:salmao|Salmão-do-atlântico adulto.|
jubarte|baleia-jubarte|a|14.5|a|de comprimento|s:jubarte|Vai de 14 a 17 m.|
boto|boto-cor-de-rosa|o|2.3|c|de comprimento|s:boto|Macho adulto; o maior golfinho de rio.|
peixeboi|peixe-boi|o|3|c|de comprimento|s:peixeboi|Peixe-boi-marinho adulto.|
morsa|morsa|a|3|c|de comprimento|s:morsa|Vai de 2,2 a 3,5 m.|
leao|leão|o|1.1|a|até o ombro|s:leao|Média de um macho.|f=0.77
guepardo|guepardo|o|.8|a|até o ombro|s:guepardo|Vai de 67 a 94 cm.|f=0.97
lobo|lobo-cinzento|o|.82|a|até o ombro|s:lobo|Vai de 80 a 85 cm.|f=0.94
raposa|raposa-vermelha|a|.4|a|até o ombro|s:raposa|Vai de 35 a 50 cm.|f=0.82
hiena|hiena-malhada|a|.8|a|até o ombro|s:hiena|Vai de 70 a 91 cm.|f=0.99
guara|lobo-guará|o|.9|a|até o ombro|s:guara|O canídeo mais alto do mundo.|f=0.73
alce|alce|o|1.9|a|até o ombro|s:alce|Vai de 1,4 a 2,1 m, sem contar os chifres.|f=0.74
rena|rena|a|1.2|a|até o ombro|s:rena|Vai de 85 cm a 1,5 m, sem contar os chifres.|f=0.64
veado|cervo-vermelho|o|1.2|a|até o ombro|s:veado|Macho europeu, sem contar os chifres.|f=0.54
burro|burro|o|1.1|a|até o ombro|s:burro|Varia muito com a raça.|f=0.74
anta|anta|a|2.1|c|de comprimento|s:anta|Vai de 1,8 a 2,5 m.|
panda|panda-gigante|o|1.6|c|de comprimento|s:panda|Vai de 1,2 a 1,9 m.|
tatu|tatu-galinha|o|.8|c|de comprimento|s:tatu|Contando o rabo, vai de 64 cm a 1,07 m.|
ornitorrinco|ornitorrinco|o|.45|c|de comprimento|s:ornitorrinco|Contando o rabo; os machos têm uns 50 cm.|
castor|castor|o|1.1|c|de comprimento|s:castor|Contando o rabo.|
guaxinim|guaxinim|o|.8|c|de comprimento|s:guaxinim|Contando o rabo.|
gamba|gambá|o|.8|c|de comprimento|s:gamba|Contando o rabo.|
porcoespinho|porco-espinho|o|.7|c|de comprimento|s:porcoespinho|Porco-espinho-africano, sem os espinhos de trás.|f=.95
suricato|suricato|o|.3|a|de altura|s:suricato|Em pé.|
pombo|pombo|o|.33|c|de comprimento|s:pombo|Do bico ao rabo.|
galinha|galinha|a|.4|a|de altura|s:galinha|Varia com a raça.|
aguia|águia-careca|a|2.1|c|de envergadura|s:aguia|Vai de 1,8 a 2,3 m.|
ema|ema|a|1.5|a|de altura|s:ema|A maior ave do Brasil.|
corvo|corvo|o|.63|c|de comprimento|s:corvo|Do bico ao rabo.|f=1.05
pardal|pardal|o|.16|a|de comprimento|s:pardal|Do bico ao rabo.|f=1.15
periquito|periquito-australiano|o|.18|a|de comprimento|s:periquito|Do topo da cabeça ao rabo.|
arara|arara|a|.85|a|de comprimento|s:arara|Araracanga; mais da metade é rabo.|
triceratops|triceratops|o|8.5|c|de comprimento|s:triceratops|As estimativas vão de 8 a 9 m.|
estegossauro|estegossauro|o|6.5|c|de comprimento|s:estegossauro|A espécie mais conhecida.|
velociraptor|velociraptor|o|2|c|de comprimento|s:velociraptor|Bem menor que no cinema, com só 50 cm de altura no quadril.|
smilodon|tigre-dentes-de-sabre|o|1.2|a|até o ombro|s:smilodon|A maior espécie, que viveu no Brasil.|f=0.94
megalodon|megalodonte|o|16|c|de comprimento|s:megalodon|As estimativas do maior vão de 14 a 24 m.|`,
casa:`
copo|copo americano|o|.093|a|de altura||O clássico de 190 ml.
lata|lata de cerveja|a|.1222|a|de altura||Lata padrão de 350 ml.
celular|iPhone 15|o|.1476|a|de altura
garrafa|long neck|a|.229|a|de altura||Garrafa padrão; varia um pouco por marca.
moeda|moeda de 1 real|a|.027|a|de diâmetro
sofa|sofá de três lugares|o|2.1|c|de largura||Tamanho comum; varia por modelo.
tv|TV de 55 polegadas|a|1.23|c|de largura
geladeira|geladeira|a|1.76|a|de altura||Duplex comum; varia por modelo.
fogao|fogão de quatro bocas|o|.88|a|de altura||Varia um pouco por modelo.
microondas|micro-ondas|o|.45|c|de largura||De 20 litros; varia por modelo.
lavadora|máquina de lavar|a|1.05|a|de altura||Abertura em cima; varia por modelo.
controle|controle remoto da TV|o|.17|a|de comprimento||Varia por modelo.
pet|garrafa PET de 2 litros|a|.335|a|de altura||Varia um pouco por marca.
leite|caixa de leite|a|.196|a|de altura||De 1 litro.
nota|nota de 100 reais|a|.156|c|de comprimento
carta|carta de baralho|a|.088|a|de altura
a4|folha A4|a|.297|a|de altura
cubo|cubo mágico|o|.057|a|de lado
lp|disco de vinil|o|.301|a|de diâmetro||LP de 12 polegadas.
k7|fita cassete|a|.1004|c|de largura
termica|garrafa térmica|a|.3|a|de altura||De 1 litro; varia por marca.
despertador|despertador|o|.12|a|de altura|f:alarm-clock|Modelo comum; varia.
mochila|mochila|a|.45|a|de altura|f:backpack|Mochila escolar comum.
banheira|banheira|a|1.6|c|de comprimento||Varia por modelo.
cama|cama de solteiro|a|1.88|c|de comprimento|
vassoura|vassoura|a|1.3|a|de altura||Com o cabo; varia.
balde|balde de 10 litros|o|.27|a|de altura|f:bucket|Sem contar a alça levantada.
cadeira|cadeira|a|.9|a|de altura||Cadeira de jantar comum.
mouse|mouse|o|.11|a|de comprimento|f:computer-mouse|Varia por modelo.
cartao|cartão de crédito|o|.0856|c|de largura|f:credit-card
porta|porta|a|2.1|a|de altura||Porta interna padrão no Brasil.
colher|colher de sopa|a|.19|a|de comprimento||Talher de mesa comum.
oculos|óculos|o|.14|c|de largura|f:glasses
martelo|martelo|o|.32|a|de comprimento|f:hammer|Varia por modelo.|r=45
faca|faca de chef|a|.33|a|de comprimento||Lâmina de 8 polegadas, com o cabo.
notebook|notebook de 14 polegadas|o|.32|c|de largura||Varia um pouco por marca.
lampada|lâmpada|a|.11|a|de altura|f:light-bulb|Bulbo comum.
batom|batom|o|.075|a|de altura||Aberto; varia por marca.
mala|mala de bordo|a|.55|a|de altura|f:luggage|O limite usual das companhias aéreas.
frigideira|frigideira|a|.43|a|de comprimento||Boca de 24 cm, contando o cabo.
barbeador|barbeador|o|.14|a|de comprimento
papelhigienico|rolo de papel higiênico|o|.1|a|de altura|f:roll-of-paper
tesoura|tesoura|a|.21|a|de comprimento||Tesoura de uso geral, fechada.
vaso|vaso sanitário|o|.77|a|de altura|f:toilet|Com caixa acoplada.
escova|escova de dentes|a|.19|a|de comprimento
guardachuva|guarda-chuva|o|.85|a|de altura|f:umbrella|Aberto; varia por modelo.
taca2|taça de vinho|a|.22|a|de altura||Varia por modelo.
ovog|ovo de galinha|o|.057|a|de altura|f:egg
abacaxi|abacaxi|o|.3|a|de altura||Com a coroa; varia.
banana|banana|a|.18|c|de comprimento||Banana-nanica; varia.
chinelo|chinelo número 41|o|.28|a|de comprimento||
bicicleta|bicicleta aro 29|a|1.75|c|de comprimento||Quadro de tamanho médio.
lapis|lápis|o|.175|a|de comprimento||Lápis novo.
caneta|caneta Bic|a|.149|a|de comprimento||Com a tampa.
videogame|controle de videogame|o|.16|c|de largura|f:video-game||sy=.84
vhs|fita de videocassete|a|.187|c|de largura
violao|guitarra|a|1|a|de comprimento|f:guitar|Tamanho padrão.|r=-45,sx=.78
dezcent|moeda de 10 centavos|a|.02|a|de diâmetro||A dourada, da segunda família do real.|L=.133
cinquenta|moeda de 50 centavos|a|.023|a|de diâmetro||Da segunda família do real.|L=.133
nanochip|chip de celular|o|.0123|c|de largura||Modelo nano, o mais comum hoje.|L=.133
microsd|cartão microSD|o|.015|a|de altura|||L=.133
sd|cartão de memória SD|o|.032|a|de altura||De câmera fotográfica.|L=.133
pilhaaa|pilha AA|a|.0505|a|de altura|||L=.133
pilhaaaa|pilha AAA|a|.0445|a|de altura||A palito.|L=.133
bateria|bateria de 9 volts|a|.0485|a|de altura|||L=.133
clipe|clipe de papel|o|.033|a|de comprimento||Tamanho comum; varia.|L=.133
chave|chave de casa|a|.055|a|de comprimento||Varia por modelo.|L=.133
alianca|aliança|a|.02|a|de diâmetro||Por fora; varia com o dedo.|L=.133
rolha|rolha de vinho|a|.044|a|de altura||Vai de 38 a 50 mm.|L=.133
isqueiro|isqueiro Bic|o|.08|a|de altura||O modelo grande.|L=.133
pregador|pregador de roupa|o|.075|a|de comprimento||De madeira; varia.|L=.133
postit|bloquinho Post-it|o|.076|a|de lado|||L=.133
cd|CD|o|.12|a|de diâmetro|||L=.133
pendrive|pen drive|o|.057|a|de comprimento||Varia por modelo.|L=.133
cotonete|cotonete|o|.075|a|de comprimento||Varia por marca.|L=.133
garfo|garfo|o|.19|a|de comprimento||Talher de mesa comum.|L=.133
prato|prato raso|o|.27|a|de diâmetro||Vai de 25 a 28 cm.|L=.133
caneca|caneca|a|.095|a|de altura||De 325 ml.|L=.133
panela|panela de pressão|a|.41|c|de comprimento||De 4,5 litros, contando o cabo; varia.|L=.133
liquidificador|liquidificador|o|.39|a|de altura||Varia por modelo.|L=.133
ferro|ferro de passar|o|.28|c|de comprimento||Varia por modelo.|L=.133
ventilador|ventilador de mesa|o|.54|a|de altura||Modelo de 40 cm; varia.|L=.133
secador|secador de cabelo|o|.24|a|de altura||Varia por modelo.|L=.133
abajur|abajur|o|.42|a|de altura||Varia por modelo.|L=.133
ralador|ralador|o|.24|a|de altura||De quatro faces.|L=.133
rolomassa|rolo de macarrão|o|.43|c|de comprimento||Com os cabos; varia.|L=.133
botijao|botijão de gás|o|.476|a|de altura||O P13, de cozinha.|L=.133
galao|galão de água|o|.49|a|de altura||De 20 litros.|L=.133
tabua|tábua de carne|a|.4|c|de comprimento||Varia por modelo.|L=.133
maquinacafe|cafeteira elétrica|a|.32|a|de altura||Varia por modelo.|L=.133
filtro|filtro de barro|o|.5|a|de altura||De 8 litros; varia.|L=.133
vinho|garrafa de vinho|a|.3|a|de altura||De 750 ml, do tipo mais comum.|L=.133
ps5|PlayStation 5|o|.39|a|de altura||O primeiro modelo, com leitor de disco.|L=.133
tv32|TV de 32 polegadas|a|.72|c|de largura|||L=.133`,
turismo:`
cristo|Cristo Redentor|o|38|a|de altura||30 m de estátua e 8 m de pedestal.
pisa|Torre de Pisa|a|56.67|a|de altura||Itália. Medida pelo lado mais alto.
liberdade|Estátua da Liberdade|a|93|a|de altura||Do chão até a tocha; só a estátua tem 46 m.
bigben|torre do Big Ben|a|96|a|de altura||Londres.
piramide|pirâmide de Quéops|a|138.5|a|de altura||Altura atual; já teve 146,6 m.
eiffel|Torre Eiffel|a|330|a|de altura||Contando a antena.
burj|Burj Khalifa|o|829.8|a|de altura||O prédio mais alto do mundo, em Dubai.
empire|Empire State|o|443.2|a|de altura||Nova York, contando a antena.
wtc|One World Trade Center|o|541.3|a|de altura||Nova York; são 1.776 pés, o ano da independência.
petronas|Torres Petronas|as|451.9|a|de altura||Malásia.
taj|Taj Mahal|o|73|a|de altura||Índia.|sx=.72
sagrada|Sagrada Família|a|172.5|a|de altura||Barcelona. A torre central foi fechada em 2026.
coliseu|Coliseu|o|189|c|de comprimento||Roma. A altura é de 48 m.|L=.73
triunfo|Arco do Triunfo|o|49.54|a|de altura||Paris.
brandemburgo|Portão de Brandemburgo|o|62.5|c|de largura||Berlim. A altura é de 26 m.
esfinge|Esfinge de Gizé|a|73|c|de comprimento||A altura é de 20 m.
stonehenge|arco de Stonehenge|o|7.5|a|de altura||O trilito mais alto do conjunto, na Inglaterra.
sydney|Ópera de Sydney|a|183|c|de comprimento||A altura é de 65 m.
londoneye|London Eye|a|135|a|de altura||Londres.
washington|Monumento a Washington|o|169|a|de altura||Estados Unidos.|sx=.5
obelisco|Obelisco de Buenos Aires|o|67.5|a|de altura||Argentina.|sx=.58
arab|Burj Al Arab|o|321|a|de altura||O hotel em forma de vela, em Dubai.
davi|Davi de Michelangelo|o|5.17|a|de altura||Florença.
hollywood|letra do letreiro de Hollywood|a|13.7|a|de altura||O letreiro inteiro tem 137 m.
golden|torre da Golden Gate|a|227.4|a|de altura||São Francisco, acima da água.
chichen|pirâmide de Chichén Itzá|a|30|a|de altura||México, contando o templo do topo.
lacerda|Elevador Lacerda|o|72|a|de altura||Salvador.
catedral|Catedral de Brasília|a|40|a|de altura||Medida aproximada.
belem|Torre de Belém|a|30|a|de altura||Lisboa.
estaiada|Ponte Estaiada|a|138|a|de altura||São Paulo.
pao|Pão de Açúcar|o|396|a|de altura||Rio de Janeiro, acima do mar.
partenon|Partenon|o|69.5|c|de comprimento||Atenas. A altura é de 13,7 m.
congresso|Congresso Nacional|o|100|a|de altura||Brasília.
moai|moai|o|4|a|de altura||Média das estátuas da Ilha de Páscoa.
basilio|Catedral de São Basílio|a|47.5|a|de altura||Moscou.|L=.133
notredame|Catedral de Notre-Dame|a|69|a|de altura||Paris. Altura das duas torres da frente.|sx=1.15,L=.133
milao|Catedral de Milão|a|108|a|de altura||Itália.|L=.133
pedro|Basílica de São Pedro|a|136.57|a|de altura||Vaticano, até a cruz da cúpula.|L=.133
sofia|Hagia Sophia|a|55|a|de altura||Istambul. Altura da cúpula, sem os minaretes.|L=.133,b=64
khazneh|Tesouro de Petra|o|39.1|a|de altura||Jordânia, esculpido direto na rocha.|L=.133
marinabay|terraço do Marina Bay Sands|o|340|c|de comprimento||Cingapura. Fica em cima de três torres.|L=.133
casabranca|Casa Branca|a|51.2|c|de largura||Washington. Só o prédio principal.|L=.133
capitolio|Capitólio dos Estados Unidos|o|88|a|de altura||Washington.|L=.133
mac|MAC de Niterói|o|16|a|de altura||O museu em forma de disco.|L=.133
towerbridge|Tower Bridge|a|65|a|de altura||Londres. Altura das torres.|L=.133,b=73
venus|Vênus de Milo|a|2.04|a|de altura||Museu do Louvre, em Paris.|L=.133
touro|Touro de Wall Street|o|4.9|c|de comprimento||Nova York.|L=.133
louvre|pirâmide do Louvre|a|21.6|a|de altura||Paris.|L=.133
trevi|Fontana di Trevi|a|49.15|c|de largura||Roma. A altura é de 26,3 m.|L=.133
disney|castelo da Cinderela|o|58|a|de altura||O da Disney de Orlando.|L=.133
masp|MASP|o|25|a|de altura||São Paulo. O vão livre tem 74 m.|L=.133
lapa|trecho dos Arcos da Lapa|o|17.6|a|de altura||Rio de Janeiro. Ao todo são 42 arcos e 270 m.|L=.133
maracana|Maracanã|o|317|c|de comprimento||Medida de fora a fora, no lado maior.|L=.133
muralha|trecho da Muralha da China|o|7.8|a|de altura do muro||Medida do trecho de Juyong; varia ao longo da muralha.|b=13.4,L=.133
brooklyn|torre da Ponte do Brooklyn|a|85|a|de altura||Nova York, acima da água.|L=.133
buckingham|Palácio de Buckingham|o|108|c|de largura||Londres. A altura é de 24 m.|L=.133
aviao|Boeing 737-800|o|39.47|c|de comprimento
foguete|foguete Saturno V|o|111|a|de altura||O que levou o homem à Lua.
titanic|Titanic|o|269.1|c|de comprimento
onibusespacial|ônibus espacial|o|37.24|c|de comprimento
b747|Boeing 747|o|70.66|c|de comprimento||O Jumbo, na versão 747-400.|L=.133
concorde|Concorde|o|61.66|c|de comprimento||O avião supersônico de passageiros.|L=.133
cruzeiro|navio de cruzeiro|o|364.75|c|de comprimento||O Icon of the Seas, um dos maiores do mundo.|L=.133
campo|campo de futebol|o|105|c|de comprimento||Visto de cima, na medida recomendada pela Fifa.|L=.133
piscina|piscina olímpica|a|50|c|de comprimento||Vista de cima; a largura é de 25 m.|L=.133,b=50.9
quadra|quadra de basquete|a|28|c|de comprimento||Vista de cima; a largura é de 15 m.|L=.133
carreta|carreta|a|18.6|c|de comprimento||O tamanho mais comum nas estradas, contando a cabine.|L=.133
container|contêiner de 40 pés|o|12.19|c|de comprimento||O mais comum nos navios.|L=.133
outdoor|outdoor de rua|o|9|c|de largura||O painel padrão tem 9 por 3 m.|L=.133`,
outro:`
bola|bola de futebol|a|.22|a|de diâmetro||Bola oficial, tamanho 5.
taca|taça da Copa|a|.368|a|de altura
fusca|Fusca|o|4.05|c|de comprimento||Fusca 1600.
kombi|Kombi|a|4.505|c|de comprimento||Kombi Standard 1998.
gol|trave de futebol|a|7.32|c|de largura||Medida oficial, por dentro das traves.|b=7.56
tabela|cesta de basquete|a|3.05|a|até o aro||Altura oficial.|b=3.95
pino|pino de boliche|o|.38|a|de altura
oscar|estatueta do Oscar|a|.343|a|de altura
monalisa|Mona Lisa|a|.77|a|de altura||O quadro tem só 77 por 53 cm.|L=.12
coxinha|coxinha|a|.1|a|de altura||De padaria; varia.
cone|cone de trânsito|o|.75|a|de altura
ovo|ovo de avestruz|o|.15|a|de altura
basquete|bola de basquete|a|.24|a|de diâmetro|f:basketball|Tamanho 7, o oficial masculino.
beisebol|bola de beisebol|a|.074|a|de diâmetro|f:baseball
volei|bola de vôlei|a|.21|a|de diâmetro|f:volleyball
sinuca|bola de sinuca|a|.057|a|de diâmetro|f:pool-8-ball|Bola de bilhar americano.
f1|carro de Fórmula 1|o|5.5|c|de comprimento||Varia por temporada.
moto|moto|a|2|c|de comprimento|f:motorcycle|Cerca de 2 m; varia por modelo.
skate|skate|o|.8|c|de comprimento
violino|violino|o|.6|a|de comprimento||Tamanho padrão, 4/4.
raquete|raquete de tênis|a|.685|a|de comprimento
onibus|ônibus urbano|o|12|c|de comprimento||Tamanho comum; varia.
trator|trator|o|4|c|de comprimento|f:tractor|Trator médio; varia.
carrinho|carrinho de supermercado|o|1|a|de altura|f:shopping-cart|Varia por modelo.
extintor|extintor|o|.5|a|de altura|f:fire-extinguisher|Modelo comum de parede; varia.|sx=.75
tambor|tambor de óleo|o|.88|a|de altura|f:oil-drum|O de 200 litros.
dado|dado|o|.016|a|de lado||De jogo de tabuleiro.|L=.133
gude|bola de gude|a|.016|a|de diâmetro||Tamanho comum.|L=.133
tampinha|tampinha de garrafa|a|.0321|c|de diâmetro|||L=.133
lego|boneco de Lego|o|.04|a|de altura|||L=.133
tijolinho|peça de Lego 4x2|a|.0318|c|de comprimento|||L=.133
pingpong|bola de pingue-pongue|a|.04|a|de diâmetro|||L=.133
golfe|bola de golfe|a|.0427|a|de diâmetro|||L=.133
tenis|bola de tênis|a|.067|a|de diâmetro||Vai de 65 a 69 mm.|L=.133
boliche|bola de boliche|a|.216|a|de diâmetro|||L=.133
dardo|dardo|o|.156|c|de comprimento||Varia por modelo.|L=.133
peteca|peteca|a|.2|a|de altura|||L=.133
vuvuzela|vuvuzela|a|.65|c|de comprimento||A da Copa de 2010.|L=.133
taco|taco de beisebol|o|.84|c|de comprimento||Tamanho comum de adulto.|L=.133
apito|apito de juiz|o|.06|c|de comprimento||Varia por modelo.|L=.133
morango|morango|o|.038|a|de altura||Varia.|L=.133
uva|uva|a|.023|a|de altura||Varia com o tipo.|L=.133
azeitona|azeitona|a|.024|c|de comprimento||Varia com o tipo.|L=.133
feijao|grão de feijão|o|.011|c|de comprimento||Feijão-carioca cru.|L=.133
cafe|grão de café|o|.01|c|de comprimento||Torrado.|L=.133
brigadeiro|brigadeiro|o|.033|a|de altura||De festa, com a forminha.|L=.133
paoqueijo|pão de queijo|o|.055|c|de largura||Tamanho de lanche; varia.|L=.133
paofrances|pão francês|o|.15|c|de comprimento||De 50 gramas.|L=.133
maca|maçã|a|.08|a|de altura||Média, com o cabinho.|L=.133
laranja|laranja|a|.08|a|de altura||Laranja-pera; varia.|L=.133
melancia|melancia|a|.35|c|de comprimento||De uns 10 kg; varia muito.|L=.133
cenoura|cenoura|a|.21|a|de comprimento||Com as folhas cortadas.|L=.133
milho|espiga de milho|a|.21|a|de comprimento||Varia.|L=.133
hamburguer|hambúrguer|o|.116|c|de largura||De lanchonete; varia.|L=.133
casquinha|sorvete de casquinha|o|.165|a|de altura||Uma bola; varia.|L=.133
vela7|vela de sete dias|a|.24|a|de altura||Com a chama; varia.|L=.133
pneu|pneu de carro aro 16|o|.63|a|de diâmetro||Na medida 205/55 R16, das mais comuns.|L=.133
carrinhomao|carrinho de mão|o|1.3|c|de comprimento||De obra; varia.|L=.133`,
famoso:`
messi|Messi|o|1.7|a|de altura|p:fut:10||L=.133
cr7|Cristiano Ronaldo|o|1.87|a|de altura|p:fut:7||L=.133
neymar|Neymar|o|1.75|a|de altura|p:fut:10||L=.133
marta|Marta|a|1.62|a|de altura|p:futF:10||L=.133
pele|Pelé|o|1.73|a|de altura|p:fut:10||L=.133
maradona|Maradona|o|1.65|a|de altura|p:fut:10||L=.133
haaland|Haaland|o|1.95|a|de altura|p:fut:9||L=.133
ronaldo|Ronaldo Fenômeno|o|1.83|a|de altura|p:fut:9||L=.133
shaq|Shaquille O'Neal|o|2.16|a|de altura|p:bas:34||L=.133
lebron|LeBron James|o|2.06|a|de altura|p:bas:23||L=.133
jordan|Michael Jordan|o|1.98|a|de altura|p:bas:23||L=.133
yao|Yao Ming|o|2.29|a|de altura|p:bas:11||L=.133
oscars|Oscar Schmidt|o|2.06|a|de altura|p:bas:14||L=.133
bolt|Usain Bolt|o|1.95|a|de altura|p:corr||L=.133
phelps|Michael Phelps|o|1.93|a|de altura|p:nado||L=.133
biles|Simone Biles|a|1.42|a|de altura|p:gin||L=.133
rebeca|Rebeca Andrade|a|1.51|a|de altura|p:gin||L=.133
serena|Serena Williams|a|1.75|a|de altura|p:tenF||L=.133
federer|Roger Federer|o|1.85|a|de altura|p:ten||L=.133
guga|Guga Kuerten|o|1.9|a|de altura|p:ten||L=.133
hamilton|Lewis Hamilton|o|1.74|a|de altura|p:pil||L=.133
senna|Ayrton Senna|o|1.75|a|de altura|p:pil||L=.133
tyson|Mike Tyson|o|1.78|a|de altura|p:lut||L=.133
ali|Muhammad Ali|o|1.91|a|de altura|p:lut||L=.133
medina|Gabriel Medina|o|1.8|a|de altura|p:surf||L=.133
gisele|Gisele Bündchen|a|1.8|a|de altura|p:moda||L=.133
gaga|Lady Gaga|a|1.55|a|de altura|p:cantF|Valor aproximado.|L=.133
arnold|Arnold Schwarzenegger|o|1.88|a|de altura|p:cine||L=.133
brucelee|Bruce Lee|o|1.72|a|de altura|p:cine||L=.133
lincoln|Abraham Lincoln|o|1.93|a|de altura|p:hist||L=.133
obama|Barack Obama|o|1.87|a|de altura|p:pol||L=.133
napoleao|Napoleão Bonaparte|o|1.67|a|de altura|p:nap||L=.133`};
// Pegadinhas escolhidas a dedo: referência > alvo, com no máximo o dobro ou a metade do tamanho
module.exports={T};
