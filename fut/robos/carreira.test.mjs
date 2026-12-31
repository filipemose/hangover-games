// Um técnico simples joga carreiras inteiras pelas mesmas funções que a tela usa.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../carreira.js';
import { bonus, jogar } from '../motor.js';
import { classificar, clubeDe, conferirCraques, contratar, criarJogo, divisao, envelhecer, fecharData, folha, nivel, proximaData, revisar, timeDe } from '../temporada.js';
import { criarSorte } from '../sorte.js';
import { BASE, DINHEIRO, PARTIDA, TIPOS_BASE, ELENCO, MINIMO, TETO, limiteFolha, folhaMaxima, recebe, salario, ehCoroa, coroaDe, EVOLUCAO, PARADA, MUNDO, combinar, virarSalario, proximoSalario } from '../regras.js';

function comprarReforco(m) {
  const c = C.eu(m);
  const traz = p => { const l = m.leilao.filter(j => j.pos === p && !C.motivoCompra(m, j, null)).sort((a, b) => b.forca - a.forca); return l.length && C.comprar(m, l[0].id) === null; };
  for (const p in MINIMO) while (c.elenco.filter(j => j.pos === p).length < MINIMO[p]) assert.ok(traz(p), 'sem saída: ' + p);
  for (const p of ['D', 'M', 'D', 'A', 'M', 'D', 'M', 'A']) if (c.elenco.length < 16) { const ok = traz(p); if (c.elenco.length < ELENCO.min) assert.ok(ok); }
  C.arrumarTatica(c);
}
function decidir(m, p) { if (p && p.ofertas.length) C.assumir(m, p.ofertas[0]); }
function leilao(m, fim) {
  let pool = fim ? C.poolFim(m) : C.poolMeio(m);
  const c = C.eu(m), quero = pool.filter(j => j.de !== c.id && j.forca > c.inicio && !C.impedimento(m, j, C.preco(j, 'lance'))).slice(0, 5);
  for (const j of quero) {
    const l = C.abrirLote(m, j);
    for (let i = 0; i < 60; i++) { if (l.dono !== c.id && C.proximoLance(l) < C.valor(j) * 0.95) C.meuLance(m, l); if (!C.lanceRobo(m, l)) break; }
    pool = pool.filter(x => x !== j); C.baterMartelo(m, l);
  }
  C.fecharLeilao(m, pool, fim);
}
// Técnico atento: troca o titular mais fraco por alguém melhor sempre que o dinheiro deixa.
function reforcar(m) {
  const c = C.eu(m);
  for (let k = 0; k < 3; k++) {
    let melhor = null;
    const tit = new Set(c.tatica.titulares);
    for (const p of ['G', 'D', 'M', 'A']) {
      const meus = c.elenco.filter(j => j.pos === p && tit.has(j.id)).sort((a, b) => a.forca - b.forca)[0]; if (!meus) continue;
      const sai = c.elenco.filter(j => j.pos === p && !C.recemChegado(m, j)).sort((a, b) => a.forca - b.forca)[0];
      if (c.elenco.length >= ELENCO.max && (!sai || C.motivoVenda(c, sai))) continue;
      const cabe = c.elenco.length < ELENCO.max, espaco = limiteFolha(c) - folha(c.elenco) + (cabe ? 0 : salario(sai));
      for (const r of [{ elenco: m.leilao }, ...m.clubes]) if (r !== c) for (const j of r.elenco) {
        if (j.pos !== p || j.forca < meus.forca + 3 || salario(j) > espaco || j.lesao > 2) continue;
        const custo = C.custo(m, j, C.tipoDe(m, j, r.id ? r : null)); if (custo > c.fin.caixa - TETO[c.div] * 0.5) continue;
        const nota = (j.forca - meus.forca) / custo; if (!melhor || nota > melhor.nota) melhor = { nota, j, sai };
      }
    }
    if (!melhor) return;
    if (c.elenco.length >= ELENCO.max && (C.motivoVenda(c, melhor.sai) || C.vender(m, melhor.sai.id))) return;
    C.comprar(m, melhor.j.id); C.arrumarTatica(c, true);
  }
}
// Estratégia de teste: encher as 5 vagas da base com os garotos mais fortes que o caixa permite, vendendo reservas.
function garimpar(m) {
  const c = C.eu(m), base = () => c.elenco.filter(j => j.selo === 'base').length;
  if (base() >= 5) return;
  if (c.elenco.length > 14) { const r = c.elenco.filter(j => j.selo !== 'base' && !c.tatica.titulares.includes(j.id) && !C.motivoVenda(c, j) && !C.recemChegado(m, j)).sort((a, b) => C.valor(b) - C.valor(a))[0]; if (r) C.vender(m, r.id); }
  let melhor = null;
  for (const r of [{ elenco: m.leilao }, ...m.clubes]) if (r !== c) for (const j of r.elenco) if (j.selo === 'base' && (!melhor || j.forca > melhor.forca) && !C.motivoCompra(m, j, r.id ? r : null)) melhor = j;
  if (melhor && melhor.forca > c.inicio - 6) { C.comprar(m, melhor.id); C.arrumarTatica(c, true); }
}
export function temporada(m, atento, antes) {
  let data, meio = false; const saida = {};
  while ((data = proximaData(m))) {
    const c = C.eu(m); C.arrumarTatica(c);
    if (C.conferirTime(c).trava) comprarReforco(m);
    if (atento === 'base' && !data.copa) garimpar(m);
    if (atento && !data.copa) reforcar(m);
    if (C.conferirTime(c).trava) comprarReforco(m);
    assert.equal(C.conferirTime(c).trava, undefined);
    const feitos = data.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), data.copa)) }));
    fecharData(m, data, feitos);
    C.fecharCaixa(m, data, feitos.find(g => g.a === m.humano || g.b === m.humano));
    if (!data.copa) { const ev = C.acaso(m); if (ev) C.resolverAcaso(m, ev, 0); const p = C.avaliar(m); if (p) { saida[p.tipo] = 1; decidir(m, p); } }
    if (m.rodada === 10 && !meio) { meio = true; leilao(m, false); }
    for (const x of m.clubes) {
      assert.ok(x.elenco.filter(j => j.selo === 'base').length <= BASE.porTime, `mais de 5 da base no ${x.nome}`);
      if (!data.copa) { const l = x.elenco.filter(j => j.selo === 'craque'), forte = Math.max(...l.map(j => j.forca)); if (l.length && m.rodada !== 10) { assert.equal(l.filter(j => !j.apagado).length, 1); const v = l.find(j => !j.apagado); assert.ok(v.mundo || (!l.some(j => j.mundo) && v.forca === forte)); } }
    }
    const ids = m.clubes.flatMap(c => c.elenco).concat(m.leilao).map(j => j.id);
    assert.equal(new Set(ids).size, ids.length, 'jogador repetido');
  }
  antes?.(m);
  const r = C.encerrarAno(m); decidir(m, r.proposta);
  assert.ok(C.eu(m));
  for (const j of C.eu(m).elenco.filter(j => j.contrato === 1)) C.renovar(m, j.id, 2);
  leilao(m, true); C.comecarAno(m); comprarReforco(m);
  assert.equal(m.clubes.length, 80);
  for (const d of [1, 2, 3, 4]) assert.equal(m.clubes.filter(c => c.div === d).length, 20);
  return { ...r, ...saida };
}

test('8 carreiras de 8 temporadas, sem travar e sem jogador repetido', () => {
  const linhas = [];
  for (let s = 1; s <= 8; s++) {
    let m = C.novaCarreira('Teste', s); const l = [];
    for (let a = 0; a < 8; a++) { const r = temporada(m); l.push(`${r.div}:${r.pos}º${r.sumiu ? 'x' : r.demitido ? 'd' : ''}${r.convite ? 'c' : ''}(${(C.eu(m).fin.caixa / TETO[C.eu(m).div]).toFixed(1)})`); m = C.carregar(C.salvar(m)); }
    linhas.push(l.join(' '));
  }
  console.log(linhas.join('\n'));
});
test('salvar e carregar continua do mesmo ponto', () => {
  const a = C.novaCarreira('Teste', 77), b = C.carregar(C.salvar(a));
  assert.deepEqual(temporada(a).campeoes, temporada(b).campeoes);
});
test('comprar respeita caixa, teto e elenco, e não dá lucro comprar e revender', () => {
  const m = C.novaCarreira('Teste', 5), c = C.eu(m);
  c.fin.caixa = 1e9;
  let n = 0;
  for (const r of m.clubes) for (const j of [...r.elenco]) if (r !== c && !C.comprar(m, j.id)) n++;
  assert.ok(n > 0 && c.elenco.length <= ELENCO.max && folha(c.elenco) <= folhaMaxima(c));
  const novo = c.elenco.find(j => C.recemChegado(m, j)), antes = c.fin.caixa;
  assert.ok(C.vender(m, novo.id)); assert.equal(c.fin.caixa, antes);
  assert.ok(C.preco(novo, 'compra') > C.preco(novo, 'venda'));
});
test('a rodada mostrada para a venda é a primeira em que a venda libera', () => {
  for (const chegada of [0, 4, 18, 19]) {
    const m = C.novaCarreira('Teste', 5), c = C.eu(m); m.rodada = chegada; c.fin.caixa = 1e9;
    const j = m.leilao.find(j => !C.motivoCompra(m, j, null)), v = C.vendaSeComprar(m); assert.equal(C.comprar(m, j.id), null);
    assert.deepEqual(C.vendaLibera(m, j), v); assert.match(C.vender(m, j.id), new RegExp(`rodada ${v.rodada} da ${v.ano}ª`));
    // rodada N na tela quer dizer N - 1 já jogadas
    m.ano = v.ano; m.rodada = v.rodada - 2; assert.ok(C.recemChegado(m, j)); m.rodada++; assert.ok(!C.recemChegado(m, j)); assert.equal(C.vendaLibera(m, j), null);
  }
});
test('o jogo guarda por quanto a pessoa comprou, também de carreira antiga', () => {
  const m = C.novaCarreira('Teste', 5), c = C.eu(m); c.fin.caixa = 1e9; assert.ok(c.elenco.every(j => j.pago === undefined));
  const [a, b] = m.leilao.filter(j => !C.motivoCompra(m, j, null)), preco = C.custo(m, a, 'livre'), antes = c.fin.caixa;
  assert.equal(C.comprar(m, a.id), null); assert.equal(a.pago, preco); assert.equal(antes - c.fin.caixa, preco);
  c.fin.extrato = [{ v: 5, texto: `Leilão de ${a.nome}` }, ...c.fin.extrato]; delete a.pago; // o que entrou de uma venda não conta
  const velha = C.carregar(C.salvar(m)); assert.equal(C.eu(velha).elenco.find(j => j.id === a.id).pago, preco);
  const l = { j: b, dono: c.id, atual: 1000, minimo: 1000, robos: [] }; m.leilao.splice(m.leilao.indexOf(b), 1); const caixa = c.fin.caixa;
  C.baterMartelo(m, l); assert.ok(b.pago > 0); assert.equal(caixa - c.fin.caixa, b.pago);
});
test('todo jogador que chega ao time da pessoa tem o preço guardado: compra, troca, leilão e folha acima do teto', () => {
  let compras = 0;
  for (const s of [3, 8]) { const m = C.novaCarreira('Teste', s); for (let k = 0; k < 3; k++) { temporada(m, true); for (const j of C.eu(m).elenco) if (j.chegou !== undefined) { compras++; assert.ok(j.pago > 0, j.nome); } } }
  assert.ok(compras > 5);
  const m = C.novaCarreira('Teste', 5), c = C.eu(m); c.fin.caixa = 1e9;
  while (c.elenco.length > ELENCO.min) { const j = c.elenco.find(j => !C.motivoVenda(c, j)); if (!j || C.vender(m, j.id)) break; }
  const sai = c.elenco.find(j => C.motivoVenda(c, j) && C.substitutos(m, j).length), entra = C.substitutos(m, sai)[0];
  assert.equal(C.vender(m, sai.id, entra.j.id), null); assert.equal(entra.j.pago, entra.custo); assert.equal(sai.pago, undefined);
});
test('a força na chegada fica guardada, e volta quando dá para saber', () => {
  const m = C.novaCarreira('Teste', 5), c = C.eu(m); c.fin.caixa = 1e9; assert.ok(c.elenco.every(j => j.veio === j.forca));
  const comprar = () => { while (c.elenco.length > 15) { const j = c.elenco.find(j => !C.motivoVenda(c, j) && !C.recemChegado(m, j)); if (!j || C.vender(m, j.id)) break; } const j = m.leilao.find(j => !C.motivoCompra(m, j, null)); return j && !C.comprar(m, j.id) ? j : null; };
  const certos = new Map(), volta = () => { const t = JSON.parse(C.salvar(m)); for (const x of t.clubes) for (const j of x.elenco) delete j.veio; return C.eu(C.carregar(JSON.stringify(t))).elenco; };
  let achou = 0, data;
  while ((data = proximaData(m)) && m.rodada < 18) {
    const novo = comprar(); if (novo) { assert.equal(novo.veio, novo.forca); certos.set(novo.id, novo.forca); }
    C.arrumarTatica(c, true); fecharData(m, data, data.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), data.copa)) })));
    for (const j of volta()) if (certos.has(j.id) && !j.tarde) { achou++; assert.ok(Math.abs(j.veio - certos.get(j.id)) <= 1, `${j.nome} ${j.veio} ${certos.get(j.id)}`); }
  }
  assert.ok(achou > 20, String(achou)); for (const j of c.elenco) if (certos.has(j.id)) assert.equal(j.veio, certos.get(j.id));
  // Muitas temporadas depois, o começo continua lá, com a força do fim de cada ano.
  let anos = 0;
  for (let s = 1; s <= 12; s++) { const n = C.novaCarreira('Teste', s); for (let k = 0; k < 4; k++) {
    const eras = new Map(C.eu(n).elenco.map(j => [j.id, C.historia(j).era])), time = n.humano; temporada(n, true);
    for (const j of C.eu(n).elenco) { const h = C.historia(j); assert.equal(h.fins.length, n.ano - h.desde); anos = Math.max(anos, h.fins.length); if (n.humano === time && j.chegou === undefined) assert.equal(h.era, eras.get(j.id)); }
  } }
  assert.ok(anos > 2, String(anos));
});
test('público do estádio: soma os jogos em casa do ano e guarda o do ano passado', () => {
  let m, time, s = 11; do { m = C.novaCarreira('Teste', s++); time = m.humano; assert.equal(C.publicoDoAno(m), null); temporada(m, true); } while (m.humano !== time);
  const p = C.publicoDoAno(m), f = C.eu(m).fin;
  assert.ok(p.passado && p.jogos >= 9 && p.jogos <= 16); assert.ok(p.media > 0 && p.media <= f.lugares && p.cheio > 0.2 && p.cheio <= 1);
  // Sala que já estava no meio do ano: a conta sai do extrato.
  let d; while (m.rodada < 6 && (d = proximaData(m))) { C.arrumarTatica(C.eu(m), true); const feitos = d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) })); fecharData(m, d, feitos); C.fecharCaixa(m, d, feitos.find(g => g.a === m.humano || g.b === m.humano)); }
  const certo = C.publicoDoAno(m); assert.ok(!certo.passado && certo.jogos >= 2);
  const t = JSON.parse(C.salvar(m)); delete t.clubes.find(c => c.id === m.humano).fin.publico; const v = C.publicoDoAno(C.carregar(JSON.stringify(t)));
  assert.equal(v.jogos, certo.jogos); assert.equal(v.media, certo.media);
});
test('vender e trazer de volta nunca dá dinheiro, nem com jogador da base, leilão ou na temporada seguinte', () => {
  for (const s of [1, 2, 3]) {
    const m = C.novaCarreira('Teste', s), c = C.eu(m); let n = 0;
    c.elenco.push({ ...m.leilao[0], id: 99999, nome: 'Garoto', idade: 17, forca: 30, selo: 'base', contrato: 3, comprado: true }); c.fin.caixa = 1e9;
    for (const j of [...c.elenco]) { if (C.motivoVenda(c, j)) continue; const antes = c.fin.caixa; assert.equal(C.vender(m, j.id), null); const recebeu = c.fin.caixa - antes;
      for (const ano of [0, 1]) { m.ano += ano; for (const t of ['livre', 'fim', 'compra', 'lance']) assert.ok(C.custo(m, j, t) >= recebeu, `${j.nome} ${t}`); assert.ok(C.abrirLote(m, j).minimo >= recebeu); m.ano -= ano; }
      if (!C.comprar(m, j.id)) { assert.ok(c.fin.caixa < antes); n++; } }
    assert.ok(n > 5);
    // Vendido no leilão a um robô: o preço de volta também não fica abaixo do martelo.
    const j = c.elenco.find(j => !C.motivoVenda(c, j)), r = m.clubes.find(x => !x.humano); c.elenco.splice(c.elenco.indexOf(j), 1); j.de = c.id;
    C.baterMartelo(m, { j, dono: r.id, atual: 7e8, robos: [] }); assert.ok(C.custo(m, j, 'fim') >= 7e8);
    m.ano += 2; assert.ok(!C.foiVendido(m, j));
  }
});
test('começo: três times diferentes entre os 10 piores da Divisão 4, e fica o escolhido', () => {
  for (let s = 1; s <= 5; s++) {
    const m = C.novaCarreira('Teste', s, null, true), quatro = m.clubes.filter(c => c.div === 4);
    assert.equal(new Set(m.tres).size, 3); assert.equal(m.humano, undefined);
    for (const id of m.tres) assert.ok(quatro.find(c => c.id === id).esperado > 8);
    assert.ok(C.escolherTime(m, quatro.find(c => !m.tres.includes(c.id)).id));
    const id = m.tres[s % 3]; assert.equal(C.escolherTime(m, id), null);
    assert.equal(C.eu(m).id, id); assert.equal(m.clubes.filter(c => c.humano).length, 1);
    temporada(m);
  }
});
test('times reais: países escolhidos, 80 clubes sem repetir e carreira que segue', () => {
  for (const [s, paises] of [[1, ['Portugal']], [2, ['Brasil', 'Inglaterra']], [3, C.PAISES]]) {
    const m = C.novaCarreira('Teste', s, paises), nomes = m.clubes.map(c => c.nome);
    assert.equal(new Set(nomes).size, 80);
    const veio = m.clubes.filter(c => paises.includes(c.pais)).length;
    if (paises.length === 1) assert.equal(veio, 18); else assert.equal(veio, 79);
    for (let a = 0; a < 2; a++) temporada(m);
    assert.ok(C.carregar(C.salvar(m)).fora.length);
  }
  C.novaCarreira('Teste', 1); assert.equal(TETO[1], 4e6);
});
test('jogador da base: cresce no banco, no máximo 5 por time, e guardar para vender não enriquece', () => {
  let ganho = 0, cresceu = 0, n = 0, custo = 0;
  for (let s = 1; s <= 12; s++) {
    const m = C.novaCarreira('Teste', s), c = C.eu(m);
    for (const j of c.elenco) if (j.selo === 'base') j.selo = null;
    c.fin.caixa = 1e8;
    for (const p of ['D', 'M']) c.elenco.splice(c.elenco.findIndex(j => j.pos === p), 1);
    const l = m.leilao.filter(j => j.selo === 'base').sort((a, b) => b.teto - a.teto), meus = [];
    for (const j of l) { const p = C.custo(m, j, 'livre'), e = C.comprar(m, j.id); if (!e) { meus.push([j, p, j.forca]); } else if (meus.length === 5) assert.match(e, /da base/); }
    assert.equal(meus.length, 5);
    C.arrumarTatica(c, true);
    let d; while ((d = proximaData(m))) { C.arrumarTatica(c); fecharData(m, d, d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) }))); }
    for (const [j, p, f] of meus) { assert.ok(j.forca >= f); cresceu += j.forca - f; ganho += C.preco(j, 'venda') - p - 19 * salario(j); custo += p; n++; }
  }
  console.log('base: cresce', (cresceu / n).toFixed(1), 'por temporada; lucro de comprar, guardar e vender', Math.round(ganho / n / 1e3), 'mil por jogador');
  assert.ok(cresceu / n >= 2 && ganho / n < 2.5e5);
});
test('os três tipos da base: proporção, força ao surgir e preço que não entrega o tipo', () => {
  const g = { pronto: [], equilibrado: [], diamante: [] }, m = C.novaCarreira('Teste', 3);
  for (let i = 0; i < 3000; i++) { const j = m.jovem(m, 'M', 60); g[j.tipo].push(j); }
  const media = (l, f) => l.reduce((s, j) => s + f(j), 0) / l.length;
  for (const k in g) {
    assert.ok(Math.abs(g[k].length / 3000 - TIPOS_BASE[k].chance) < 0.03);
    assert.ok(Math.abs(60 - TIPOS_BASE[k].abaixo - media(g[k], j => j.forca)) < 0.5);
  }
  assert.ok(media(g.diamante, j => j.teto) > media(g.pronto, j => j.teto) + 12);
  const igual = k => media(g[k], j => C.valor({ ...j, forca: 40, idade: 18 }));
  assert.ok(Math.abs(igual('diamante') / igual('pronto') - 1) < 0.03);
  C.eu(m).fin.caixa = 1e9;
  const grande = m.clubes.filter(c => c.div === 1).flatMap(c => c.elenco.filter(j => j.selo === 'base').map(j => ({ j, c })));
  for (const j of C.eu(m).elenco) if (j.selo === 'base') j.selo = null;
  let trouxe = 0;
  for (const { j } of grande) if (!C.comprar(m, j.id)) trouxe++;
  assert.equal(trouxe, 20 - 16, 'a Divisão 4 pode investir em garoto de time grande');
  assert.ok(Math.abs(C.luvas(m, g.pronto[0]) - (1 + 4 * BASE.encarece)) < 1e-9);
});

test('artilheiro: um por disputa, só com os gols dela, e o clube recebe o prêmio', () => {
  let meus = 0;
  for (let s = 1; s <= 10; s++) {
    const m = C.novaCarreira('Teste', s); let lideres;
    const r = temporada(m, true, m => {
      lideres = C.DISPUTAS.map(k => C.artilharia(m, k)[0]);
      const todos = m.clubes.flatMap(c => c.elenco);
      for (const j of todos) assert.equal(Object.values(j.por || {}).reduce((a, b) => a + b, 0), j.gols);
      if (s <= 5) { const j = C.eu(m).elenco.find(j => j.pos === 'A'); j.por = { [C.eu(m).div]: 60 }; lideres = C.DISPUTAS.map(k => C.artilharia(m, k)[0]); }
    });
    assert.equal(r.artilheiros.length, 6);
    r.artilheiros.forEach((a, i) => { assert.equal(a.gols, lideres[i].gols); assert.equal(lideres[i].j.premios.filter(p => p.k !== 'mundo').length, lideres.filter(l => l.j === lideres[i].j).length); });
    for (const a of r.artilheiros) if (a.meu) { meus++; assert.ok(r.premios.some(p => p.texto.includes(a.nome) && p.v === C.premioArtilheiro(a.k))); }
  }
  assert.ok(meus >= 5);
});
test('mundo estável: 10 anos sem inflar nem murchar, com no máximo 5 da base em cada time e craques que se renovam', () => {
  for (const s of [1, 2, 3]) {
    const m = C.novaCarreira('Teste', s, ['Brasil', 'Inglaterra']), media = d => m.clubes.filter(c => c.div === d).reduce((x, c) => x + c.inicio, 0) / 20;
    const antes = [1, 2, 3, 4].map(media);
    for (let a = 0; a < 10; a++) temporada(m, true);
    [1, 2, 3, 4].forEach((d, i) => assert.ok(Math.abs(media(d) - antes[i]) < 6, `Divisão ${d}: ${antes[i].toFixed(1)} para ${media(d).toFixed(1)}`));
    for (const c of m.clubes) assert.ok(c.elenco.filter(j => j.selo === 'base').length <= 5, c.nome);
    assert.ok(m.clubes.flatMap(c => c.elenco).filter(j => j.selo === 'craque').length >= 20 && m.clubes.flatMap(c => c.elenco).filter(j => j.selo === 'craque').length <= 65);
  }
});

test('selos do começo: os melhores de cada país escolhido, 1 craque por time, e uns 40 na carreira', () => {
  for (const paises of [['Brasil', 'Inglaterra'], ['Brasil', 'Espanha', 'Itália', 'França'], null]) {
    const m = C.novaCarreira('Teste', 7, paises), dono = m.clubes.flatMap(c => c.elenco.filter(j => j.selo === 'craque').map(() => c));
    assert.ok(dono.length >= 36 && dono.length <= 42, dono.length); assert.equal(new Set(dono).size, dono.length);
    for (const g of paises || [1, 2, 3, 4]) {
      const l = m.clubes.filter(c => !c.hangover && (paises ? c.pais === g : c.div === g)), n = l.filter(c => dono.includes(c)).length;
      assert.ok(n >= 40 / (paises?.length || 4) - 1, `${g}: ${n}`);
      const melhor = l.flatMap(c => c.elenco).filter(j => j.pos === 'M' || j.pos === 'A').sort((a, b) => b.forca - a.forca || a.id - b.id)[0]; assert.equal(melhor.selo, 'craque');
    }
    const todos = m.clubes.flatMap(c => c.elenco); for (const j of todos) if (ehCoroa(j.selo)) assert.equal(j.selo, coroaDe(j.pos));
    for (const [k, pos] of [['xerife', 'D'], ['paredao', 'G']]) { const l = todos.filter(j => j.selo === k); assert.ok(l.length >= 18 && l.length <= 21, `${k} ${l.length}`); assert.equal(todos.filter(j => j.pos === pos).sort((a, b) => b.forca - a.forca || a.id - b.id)[0].selo, k); }
  }
});
test('coroa: artilheiro e melhores notas ganham, e quem fica 2 anos seguidos abaixo do esperado perde', () => {
  const m = C.novaCarreira('Teste', 11, ['Brasil', 'Inglaterra']); const antes = new Map(m.clubes.flatMap(c => c.elenco).map(j => [j.id, j.selo]));
  const r1 = temporada(m, true); assert.ok(r1.selos.filter(s => s.ganhou).length > 0);
  assert.ok(!r1.selos.some(s => !s.ganhou), 'ninguém perde no primeiro ano'); for (const s of r1.selos) { assert.ok(!ehCoroa(antes.get(s.id))); assert.ok(ehCoroa(s.selo)); }
  assert.deepEqual([...new Set(r1.selos.map(s => s.selo))].sort(), ['craque', 'paredao', 'xerife']); for (const c of m.clubes) for (const j of c.elenco) if (ehCoroa(j.selo)) assert.equal(j.selo, coroaDe(j.pos));
  const r2 = temporada(m, true), perdeu = r2.selos.filter(s => !s.ganhou); assert.ok(perdeu.length > 0);
  for (const s of perdeu) { const j = m.clubes.flatMap(c => c.elenco).find(j => j.id === s.id); if (j) assert.ok(!ehCoroa(j.selo)); }
});

test('só 1 craque vale: o mais fraco apaga ao chegar outro, volta quando ele sai, e o preço não muda', () => {
  const m = C.novaCarreira('Teste', 4), c = C.eu(m); c.fin.caixa = 1e9;
  const meu = c.elenco.find(j => j.pos === 'A'), novo = m.leilao.filter(j => j.pos === 'M' && !C.motivoCompra(m, j, null))[0];
  for (const j of c.elenco) if (j.selo === 'craque') j.selo = null; meu.selo = novo.selo = 'craque'; meu.forca = novo.forca + 5; const valor = C.valor(novo);
  assert.ok(C.avisoCraque(m, novo).includes(novo.nome));
  assert.equal(C.comprar(m, novo.id), null);
  assert.equal(novo.apagado, true); assert.equal(meu.apagado, undefined); assert.equal(C.valor(novo), valor);
  novo.chegou = -99; assert.equal(C.vender(m, meu.id), null);
  assert.equal(novo.apagado, undefined); assert.equal(meu.apagado, undefined);
  assert.equal(C.avisoCraque(m, meu).includes(novo.nome), true);
});
test('craque, xerife e paredão valem juntos, e o segundo de cada tipo apaga', () => {
  const m = C.novaCarreira('Teste', 4), c = C.eu(m), de = p => c.elenco.filter(j => j.pos === p).sort((a, b) => b.forca - a.forca);
  for (const j of c.elenco) j.selo = null; const [d1, d2] = de('D'), [g] = de('G'), [a] = de('A'); d1.forca = d2.forca + 3; d1.selo = d2.selo = 'xerife'; g.selo = 'paredao'; a.selo = 'craque'; conferirCraques(c);
  assert.deepEqual([d1, d2, g, a].map(j => !!j.apagado), [false, true, false, false]); assert.equal(bonus(d2), 1);
  d2.mundo = true; conferirCraques(c); assert.deepEqual([d1, d2, g, a].map(j => !!j.apagado), [true, false, false, false]);
});
test('carreira de antes: o defensor craque vira xerife, os melhores goleiros viram paredão, e só uma vez', () => {
  const m = C.novaCarreira('Teste', 6, ['Brasil', 'Inglaterra']), todos = m => m.clubes.flatMap(c => c.elenco); delete m.coroas;
  for (const j of todos(m)) if (j.selo === 'paredao' || j.selo === 'xerife') j.selo = null; const d = m.clubes[3].elenco.find(j => j.pos === 'D'); d.selo = 'craque';
  const v = C.carregar(C.salvar(m)), n = k => todos(v).filter(j => j.selo === k).length; assert.equal(todos(v).find(j => j.id === d.id).selo, 'xerife'); assert.ok(n('paredao') === 20 && n('xerife') >= 20 && n('xerife') <= 21);
  const g = todos(v).find(j => j.selo === 'paredao'); g.selo = null; assert.equal(todos(C.carregar(C.salvar(v))).find(j => j.id === g.id).selo, null);
});
test('estádio: no acesso chega ao padrão da divisão com as obras somadas; cair não tira e subir de novo não soma', () => {
  const m = C.novaCarreira('Teste', 5), c = C.eu(m); m.garantido = m.ano; c.fin.lugares += 5000; c.fin.obras = 5; assert.equal(c.fin.lugares, 15000);
  // Fim de ano forçado: põe o time em primeiro ou em último e vira a temporada.
  const virar = lider => { const x = C.eu(m); assert.equal(x, c); for (let r = 0; proximaData(m); r++) { const d = proximaData(m), feitos = d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) })); fecharData(m, d, feitos); }
    c.t.pts = lider ? 99 : -99; c.garantido = true; const F = C.encerrarAno(m); m.proposta = null; C.comecarAno(m); return F; };
  const F = virar(true); assert.equal(c.div, 3); assert.equal(c.fin.lugares, 20000); assert.equal(F.estadio, 20000);
  const G = virar(false); assert.equal(c.div, 4); assert.equal(c.fin.lugares, 20000); assert.equal(G.estadio, 0);
  virar(true); assert.equal(c.div, 3); assert.equal(c.fin.lugares, 20000); virar(true); assert.equal(c.div, 2); assert.equal(c.fin.lugares, 29000);
  // Quem já tinha subido antes desta regra recebe a correção ao abrir, e não de novo.
  c.fin.lugares = 15000; delete m.coroas; const v = C.carregar(C.salvar(m)); assert.equal(C.eu(v).fin.lugares, 29000); assert.equal(C.eu(C.carregar(C.salvar(v))).fin.lugares, 29000);
});
test('jogos pelo clube: somam liga e copa, passam de um ano para o outro e zeram ao trocar de time', () => {
  const m = C.novaCarreira('Teste', 8), c = C.eu(m); m.garantido = m.ano; const antes = new Map(); let n = 0;
  temporada(m, true); for (const x of m.clubes) if (!x.humano) for (const j of x.elenco) if (j.noClube) { n++; antes.set(j.id, [x.id, j.noClube]); }
  assert.ok(n > 500); assert.ok([...antes.values()].some(([, k]) => k > 19)); temporada(m, true);
  let ficou = 0, saiu = 0; for (const x of m.clubes) if (!x.humano) for (const j of x.elenco) { const a = antes.get(j.id); if (!a) continue; if (a[0] === x.id) { assert.ok((j.noClube || 0) >= a[1] || (j.noClube || 0) <= 40); ficou++; } else { assert.ok((j.noClube || 0) <= 40); saiu++; } }
  assert.ok(ficou > 300 && saiu > 20, `${ficou} ${saiu}`);
  const eu = C.eu(m), j = m.leilao.find(j => !C.motivoCompra(m, j, null)); if (j) { j.noClube = 50; assert.equal(C.comprar(m, j.id), null); assert.equal(eu.elenco.find(x => x.id === j.id).noClube, undefined); }
  const t = timeDe(m.clubes.find(x => !x.humano)); assert.equal(Math.max(...t.escalacao.map(j => j.noClube || 0)), t.escalacao.find(j => j.id === t.capitao).noClube || 0);
});
test('um goleiro só: dá para vender o reserva, e machucado ele joga com aviso', () => {
  const m = C.novaCarreira('Teste', 9), c = C.eu(m), gol = () => c.elenco.filter(j => j.pos === 'G').sort((a, b) => b.forca - a.forca);
  assert.equal(gol().length, 2); assert.ok(C.viraGoleiroUnico(c, gol()[1]));
  assert.equal(C.vender(m, gol()[1].id), null);
  const g = gol()[0]; assert.ok(C.motivoVenda(c, g)); assert.deepEqual(C.conferirTime(c), {});
  g.lesao = 2; C.arrumarTatica(c); assert.match(C.conferirTime(c).aviso, /único goleiro/); assert.equal(c.tatica.titulares.length, 11);
  g.lesao = 0; assert.ok(c.tatica.titulares.includes(g.id));
  g.suspenso = 1; assert.equal(C.eu(C.carregar(C.salvar(m))).elenco.find(j => j.id === g.id).suspenso, 0);
  for (let i = 0; i < 2; i++) temporada(m, false, m => assert.ok(m.clubes.every(x => x.elenco.every(j => j.pos !== 'G' || !j.suspenso))));
});
test('rodada no prejuízo mostra a perda de verdade, e o empréstimo aparece à parte', () => {
  const m = C.novaCarreira('Teste', 3), c = C.eu(m), rival = m.clubes.find(x => x !== c && x.div === c.div);
  c.fin.caixa = 0; for (const j of c.elenco) { j.forca += 15; delete j.sal; delete j.salAntes; }
  const r = C.fecharCaixa(m, { copa: false }, { a: rival.id, b: c.id });
  assert.ok(r.total < 0); assert.equal(r.total, r.itens.reduce((s, i) => s + i.v, 0));
  assert.equal(r.coberto, -r.total); assert.equal(c.fin.divida, r.coberto); assert.equal(c.fin.caixa, 0);
  assert.ok(r.itens.some(i => i.texto === 'Cota de visitante' && i.v > 0));
});

test('escalar os melhores respeita a formação e põe o melhor capitão e os melhores cobradores', () => {
  const m = C.novaCarreira('Teste', 77), c = C.eu(m), t = c.tatica;
  const de = p => c.elenco.filter(j => j.pos === p).sort((a, b) => b.forca - a.forca);
  for (const j of c.elenco) { j.selo = null; j.lesao = 0; j.suspenso = 0; }
  const f = C.formacoesPossiveis(c).find(x => x !== t.formacao);
  assert.equal(C.mudarFormacao(c, f), null);
  const dono = de('D')[0].id; t.capitao = t.falta = t.penalti = dono; t.postura = 'ofensiva';
  assert.equal(C.escalarMelhores(c), null);
  assert.equal(C.formacaoAtual(c), f); assert.equal(t.postura, 'ofensiva');
  const campo = () => t.titulares.map(id => c.elenco.find(j => j.id === id)), topo = k => Math.max(...campo().map(j => j[k] || 0)), dele = k => c.elenco.find(j => j.id === t[k])[k] || 0;
  for (const k of ['falta', 'penalti']) assert.equal(dele(k), topo(k));
  // Capitão: mais jogos pelo clube. No empate, fica quem já estava, e acima do máximo do bônus é empate.
  assert.equal(t.capitao, dono); const [x, y] = campo().filter(j => j.id !== dono);
  x.noClube = 40; C.escalarMelhores(c); assert.equal(t.capitao, x.id);
  x.noClube = 60; y.noClube = 90; C.escalarMelhores(c); assert.equal(t.capitao, x.id);
  const gol = campo().find(j => j.pos === 'G'); gol.penalti = 99; C.escalarMelhores(c); assert.equal(t.penalti, gol.id);
  f.split('-').forEach((n, i) => { const l = de('DMA'[i]), dentro = l.filter(j => t.titulares.includes(j.id)); assert.equal(dentro.at(-1).forca, l[n - 1].forca); });
  // Quem sai dos 11 perde a função.
  x.suspenso = 1; if (c.elenco.filter(j => j.pos === x.pos && !j.suspenso).length >= +f.split('-')['DMA'.indexOf(x.pos)]) { C.escalarMelhores(c); assert.equal(t.capitao, y.id); }
  // Sem gente para a formação: joga na mais parecida, avisa, e a escolhida volta sozinha.
  const g = '4-3-3'; for (const j of c.elenco) j.suspenso = 0;
  while (de('A').length < 3) de('M').at(-1).pos = 'A';
  while (de('D').length < 4) de('M').at(-1).pos = 'D';
  assert.equal(C.mudarFormacao(c, g), null);
  for (const j of de('A').slice(2)) j.suspenso = 1;
  C.arrumarTatica(c); const outra = C.formacaoAtual(c); assert.notEqual(outra, g); assert.match(C.conferirTime(c).aviso, /4-3-3, que precisa de 3 atacantes, e só 2 atacantes podem jogar/);
  assert.match(C.escalarMelhores(c), /precisa de 3 atacantes/); assert.equal(C.formacaoAtual(c), outra); assert.equal(t.formacao, g);
  const fora = c.elenco.find(j => j.pos === 'M' && !t.titulares.includes(j.id)), sai = c.elenco.find(j => j.pos === 'M' && t.titulares.includes(j.id));
  if (fora) { C.trocarTitular(c, sai.id, fora.id); assert.equal(t.formacao, g); }
  for (const j of c.elenco) j.suspenso = 0; C.arrumarTatica(c); assert.equal(C.formacaoAtual(c), g);
  // "Ficar" troca a escolhida pela que está em campo, sem mexer nos 11, e o aviso some.
  for (const j of de('A').slice(2)) j.suspenso = 1;
  C.arrumarTatica(c); const nova = C.conferirTime(c).ficar, onze = t.titulares.join(); assert.equal(nova, C.formacaoAtual(c)); assert.equal(C.mudarFormacao(c, nova), null);
  assert.equal(t.titulares.join(), onze); assert.equal(C.conferirTime(c).ficar, undefined);
  for (const j of c.elenco) j.suspenso = 0; C.arrumarTatica(c); assert.equal(C.formacaoAtual(c), nova);
  // Escolhida pelo jogo: muda sem aviso.
  assert.equal(C.mudarFormacao(c, g), null); t.minha = false; for (const j of de('A').slice(2)) j.suspenso = 1;
  C.arrumarTatica(c); assert.notEqual(C.formacaoAtual(c), g); assert.equal(C.conferirTime(c).ficar, undefined); assert.equal(C.escalarMelhores(c), null);
  for (const j of c.elenco) j.suspenso = 0; C.arrumarTatica(c); assert.equal(C.formacaoAtual(c), g); // era só por uns jogos: volta
  const virou = de('A').slice(2); for (const j of virou) j.pos = 'M'; C.arrumarTatica(c); assert.notEqual(t.formacao, g); assert.equal(t.formacao, C.formacaoAtual(c)); // o elenco mudou: fica
  for (const j of virou) j.pos = 'A';
  for (const j of c.elenco) j.suspenso = 0; assert.equal(C.mudarFormacao(c, g), null);
  // Pela força do número, sem o selo pesar.
  const l = de('D'); for (const j of l.slice(0, 3)) j.forca = 60; l[3].forca = 50; l[4] && (l[4].forca = 49, l[4].selo = 'craque'); C.escalarMelhores(c); if (l[4]) assert.ok(!t.titulares.includes(l[4].id));
});
test('estádio: a primeira ampliação é a mais barata e o preço nunca cai, nem ao subir de divisão', () => {
  const m = C.novaCarreira('Teste', 5, ['Brasil', 'Inglaterra']), c = C.eu(m); let antes = 0;
  for (let i = 0; i < 8; i++) {
    c.fin.caixa = 1e9; const p = C.custoObra(c); assert.ok(p > antes); antes = p;
    const l = c.fin.lugares; assert.equal(C.ampliar(c), null); assert.equal(c.fin.lugares, l + 1000); assert.match(C.ampliar(c), /faltam 2 rodadas/); delete c.fin.espera;
    if (i === 3) c.div = 3;
  }
});
test('brasileiros, River e Boca entram mais quando há muitos países, sem passar de 90', () => {
  let br = 0; const n = 20;
  for (let s = 1; s <= n; s++) br += C.novaCarreira('Teste', s, C.PAISES).clubes.filter(c => c.pais === 'Brasil').length / n;
  assert.ok(br > 14 && br < 23, br);
  const m = C.novaCarreira('Teste', 3, ['Brasil', 'Argentina']); assert.ok(m.clubes.every(c => c.elenco.every(j => j.forca <= 90)));
});

test('prêmios: quem sobe recebe igual, o campeão soma só o título, e a colocação vale mais nas divisões de cima', () => {
  for (const d of [2, 3, 4]) { for (const p of [1, 2, 3]) assert.equal(C.premioColocacao(d, p), C.premioColocacao(d, 4)); assert.ok(C.premioColocacao(d, 5) < C.premioColocacao(d, 4)); }
  for (const p of [1, 10, 20]) for (const d of [2, 3, 4]) assert.ok(C.premioColocacao(d - 1, p) > C.premioColocacao(d, p));
  assert.ok(C.premioColocacao(1, 1) > C.premioColocacao(1, 2));
});

test('convite: o dinheiro mostrado é o que a pessoa recebe ao assumir, e na virada cada clube lembra como terminou', () => {
  const m = C.novaCarreira('x', 11), c = m.clubes.find(c => c.div === 3 && !c.humano), f = structuredClone(C.finDe(c));
  assert.equal(c.fin, undefined); C.assumir(m, c.id); assert.deepEqual(c.fin, f);
  c.fin.caixa = -5; const d = m.clubes.find(x => x.div === 4 && !x.humano); C.assumir(m, d.id); assert.equal(C.finDe(c).caixa, -5);
  const antes = new Map(); let data; while ((data = proximaData(m))) { C.arrumarTatica(C.eu(m)); fecharData(m, data, data.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), data.copa)) }))); }
  for (const k of [1, 2, 3, 4]) classificar(divisao(m, k)).forEach((x, i) => antes.set(x.id, { div: k, pos: i + 1 }));
  C.encerrarAno(m); for (const x of m.clubes) if (antes.has(x.id)) assert.deepEqual(x.fim, antes.get(x.id));
});

test('convite: só de time da divisão de cima com elenco mais forte, fora os 4 primeiros, e sem time assim não se gasta', () => {
  let veio = 0; for (let s = 1; s <= 12; s++) {
    const m = C.novaCarreira('x', s), c = m.clubes.find(x => x.div === 3); C.assumir(m, c.id); m.rodada = 8; c.esperado = 18; divisao(m, 3).forEach(x => { x.t.j = 8; x.t.pts = x === c ? 24 : 5; }); divisao(m, 2).forEach((x, i) => { x.t.j = 8; x.t.pts = i; });
    const topo = classificar(divisao(m, 2)).slice(0, 4), ha = divisao(m, 2).some(x => !topo.includes(x) && nivel(x) >= nivel(c) + 3);
    for (let i = 0; i < 40 && m.convidado !== m.ano; i++) { const P = C.avaliar(m); if (!P) continue; veio++; assert.equal(P.tipo, 'convite'); assert.equal(P.ofertas.length, 1); const o = clubeDe(m, P.ofertas[0]); assert.ok(o.div === 2 && !topo.includes(o) && nivel(o) >= nivel(c) + 3); }
    assert.equal(m.convidado === m.ano, ha); assert.equal(C.avaliar(m), null);
    m.convidado = undefined; for (const j of c.elenco) j.forca = 97; for (let i = 0; i < 20; i++) assert.equal(C.avaliar(m), null); assert.equal(m.convidado, undefined);
  }
  assert.ok(veio >= 8, `${veio}`);
});

test('multa do teto: até 15% acima, só com caixa para o resto da temporada, e o leilão do meio respeita quem paga', () => {
  const m = C.novaCarreira('x', 4), c = C.eu(m), L = limiteFolha(c), cheia = k => { for (const j of c.elenco) j.sal = L * k / c.elenco.length; }, alvo = m.leilao.find(j => j.selo !== 'base'), s = salario(alvo);
  cheia(1 - s / L * 0.5); c.fin.caixa = 1e9; assert.equal(C.motivoCompra(m, alvo, null), null); const v = C.multaCom(c, alvo); assert.ok(v > 0 && Math.abs(v - 3 * (folha(c.elenco) + s - L)) < 1500);
  c.fin.caixa = C.custo(m, alvo, 'livre') + v * 18; assert.match(C.motivoCompra(m, alvo, null), /19 rodadas de multa/); c.fin.caixa = 1e9;
  assert.equal(C.comprar(m, alvo.id), null); assert.ok(C.pagaMulta(c)); assert.equal(C.saiPeloTeto(m), null); const R = C.fecharCaixa(m, { rodada: 0 }, null); assert.ok(R.itens.some(i => /Multa/.test(i.texto) && Math.abs(i.v + v) < 3000));
  cheia(1.3); assert.ok(C.saiPeloTeto(m)); assert.ok(Math.abs(C.multaAgora(c) - L * 0.15 * 3) <= 1000); assert.match(C.motivoCompra(m, m.leilao.find(j => j.selo !== 'base'), null), /mais de 15%/);
  cheia(0.9); C.fecharCaixa(m, { rodada: 1 }, null); assert.equal(c.fin.multa, undefined);
  cheia(1.1); assert.equal(C.multaAgora(c), 0); assert.ok(C.saiPeloTeto(m)); assert.equal(C.aceitarMulta(m), null); assert.ok(C.multaAgora(c) > 0); assert.equal(C.saiPeloTeto(m), null); c.div = 3; assert.equal(C.multaAgora(c), 0); c.div = 4;
  cheia(1.1); delete c.fin.multa; c.fin.caixa = 1; assert.match(C.aceitarMulta(m), /caixa/);
});

test('centro de treinamento e museu: preço fixo, 5 níveis, o museu não mexe em nada e o treino segura os veteranos', () => {
  const m = C.novaCarreira('x', 4), c = C.eu(m); c.fin.caixa = 1e9; for (const k of ['treino', 'museu']) { for (let i = 0; i < 5; i++) { c.fin.espera = {}; const v = C.custoMelhoria(c, k), a = c.fin.caixa; assert.equal(v, DINHEIRO.rico[k][i]); assert.equal(C.melhorar(c, k), null); assert.equal(a - c.fin.caixa, v); } assert.match(C.melhorar(c, k), /máximo/); }
  assert.equal(c.museu, 5); assert.equal(c.fin.museu, undefined);
  const perde = t => { const S = criarSorte(9); let d = 0; for (let i = 0; i < 4000; i++) { const j = { idade: 34, forca: 70, teto: 80 }; envelhecer(j, S, true, t); d += 70 - j.forca; } return d / 4000; }; const a = perde(0), b = perde(5); assert.ok(a > b + 0.4 && b > a * 0.6, `${a} ${b}`);
});

test('novos ares: times parecidos, uma vez por temporada, sem fugir de dívida nem de demissão', () => {
  const vistos = new Set(); let vieram = 0;
  for (let s = 1; s <= 40; s++) for (const d of [1, 2, 3, 4]) {
    const m = C.novaCarreira('x', s), c = divisao(m, d)[s % 20]; C.assumir(m, c.id); if (s % 2) { m.rodada = 8; divisao(m, d).forEach((x, i) => { x.t.j = 6; }); for (const x of m.clubes) { x.t.j = 6; x.t.pts = 21 - x.esperado; } }
    const casa = s % 4; for (let a = 0; a < casa; a++) m.historico.push({ ano: a, clube: c.nome, div: d, pos: 9 });
    c.fin.divida = 1000; assert.match(C.motivoAres(m), /dívida/); c.fin.divida = 0;
    m.avisado = m.ano; assert.match(C.motivoAres(m), /risco/); m.avisado = undefined; if (C.motivoAres(m)) continue;
    const e = C.procurarAres(m); if (e) { assert.match(e, /parecido/); assert.notEqual(m.ares, m.ano); continue; }
    const P = m.proposta, l = P.ofertas.map(id => clubeDe(m, id)); vieram++; assert.equal(m.passo, 'proposta'); assert.ok(l.length <= 3); assert.equal(new Set(l.map(x => x.div)).size, l.length);
    for (const x of l) { assert.ok(!x.humano && Math.abs(nivel(x) - nivel(c)) <= 2); const p = x.esperado; vistos.add(x.div - d); assert.ok(x.div >= d || (casa >= 3 && m.rodada >= 8), 'de cima, só com 3 temporadas no clube e da rodada 8 em diante'); assert.ok(x.div === d ? Math.abs(p - c.esperado) <= 4 : x.div > d ? p <= 6 : p >= 17); }
    assert.match(C.motivoAres(m), /já procurou/); assert.deepEqual(C.carregar(C.salvar(m)).proposta, P);
    C.assumir(m, l[0].id); assert.equal(C.eu(m), l[0]); m.ano++; m.garantido = undefined; assert.equal(m.antigo, c.id);
  }
  assert.ok(vieram > 40, `${vieram}`); assert.ok(vistos.has(-1) && vistos.has(0)); // da de baixo é raro com 2 pontos de diferença
});

// Elenco no mínimo e folha acima do teto: antes, não dava para vender nem para contratar.
test('12 jogadores e folha acima do teto: dá para trocar, a folha só cai e o leilão do meio não perdoa', () => {
  for (const semente of [3, 8, 21]) {
    const m = C.novaCarreira('Teste', semente), c = C.eu(m), eMin = () => c.elenco.filter(j => !['G'].includes(j.pos));
    while (c.elenco.length > ELENCO.min) c.elenco.splice(c.elenco.indexOf(c.elenco.find(j => !C.motivoVenda(c, j))), 1);
    for (const j of eMin()) if (j.selo !== 'base') { j.forca = Math.min(98, j.forca + 22); delete j.sal; delete j.salAntes; }
    c.fin.caixa = 0; assert.ok(folha(c.elenco) > limiteFolha(c));
    const caro = () => [...c.elenco].filter(j => !C.recemChegado(m, j)).sort((a, b) => salario(b) - salario(a))[0];
    assert.match(C.vender(m, caro().id), /não dá para vender/); assert.ok(C.vender(m, caro().id, -5));
    const outro = m.clubes.find(r => r !== c).elenco.reduce((a, b) => (salario(b) > salario(a) ? b : a)); outro.forca = 98; assert.ok(C.vender(m, caro().id, outro.id));
    const copia = structuredClone(c.elenco);
    let voltas = 0;
    for (; folha(c.elenco) > limiteFolha(c) && caro(); voltas++) {
      const antes = folha(c.elenco), sai = caro(), op = C.substitutos(m, sai); assert.ok(op.length);
      const entra = op.reduce((a, b) => (salario(b.j) < salario(a.j) ? b : a)); assert.equal(C.vender(m, sai.id, entra.j.id), null);
      assert.equal(c.elenco.length, ELENCO.min); assert.ok(folha(c.elenco) < antes || folha(c.elenco) <= limiteFolha(c)); assert.ok(c.fin.caixa >= 0);
      for (const p in MINIMO) assert.ok(c.elenco.filter(j => j.pos === p).length >= MINIMO[p]);
    }
    assert.ok(voltas && folha(c.elenco) <= limiteFolha(c));
    const ids = [...m.clubes.flatMap(x => x.elenco), ...m.leilao].map(j => j.id); assert.equal(new Set(ids).size, ids.length);
    c.elenco = copia; const x = C.saiPeloTeto(m); assert.ok(x.entra); const pool = C.poolMeio(m);
    assert.ok(pool.some(j => j.id === x.j.id)); assert.ok(folha(c.elenco) <= limiteFolha(c)); assert.equal(c.elenco.length, ELENCO.min);
  }
});

test('goleiro de time com 2: dá para comprar, o time repõe na hora e só vende 1 por temporada', () => {
  const m = C.novaCarreira('Teste', 5), c = C.eu(m), r = m.clubes.find(x => x !== c && x.div === 4); c.fin.caixa = 1e9;
  while (c.elenco.length > ELENCO.min) assert.equal(C.vender(m, c.elenco.find(j => !C.motivoVenda(c, j)).id), null);
  const gol = () => r.elenco.filter(j => j.pos === 'G').sort((a, b) => b.forca - a.forca); assert.equal(gol().length, 2);
  const g = gol()[0]; assert.equal(C.comprar(m, g.id), null); assert.ok(c.elenco.includes(g)); assert.equal(gol().length, 2);
  assert.match(C.comprar(m, gol()[0].id), /já vendeu um goleiro/);
  const n = C.carregar(C.salvar(m)); assert.match(C.comprar(n, gol()[0].id), /já vendeu um goleiro/);
  m.ano++; assert.doesNotMatch(C.comprar(m, gol()[0].id) || '', /já vendeu/);
});
test('extrato por data: as partes fecham com o caixa, e a carreira antiga recebe as datas certas', () => {
  for (const s of [1, 2]) {
    const m = C.novaCarreira('Teste', s);
    for (let k = 0; k < 2; k++) temporada(m, true, m => {
      const c = C.eu(m), g = C.extratoPorData(m); assert.equal(g[0].caixa, c.fin.caixa);
      for (let i = 0; i + 1 < g.length; i++) assert.equal(g[i].caixa - g[i].total, g[i + 1].caixa);
      const v = JSON.parse(C.salvar(m)), f = v.clubes.find(x => x.id === c.id).fin, certo = f.extrato.slice(0, 40).map(e => `${e.a} ${e.r}`); delete f.datas;
      f.extrato = f.extrato.slice(0, 40).map(({ v, texto }) => ({ v, texto }));
      const novo = C.eu(C.carregar(JSON.stringify(v))).fin.extrato; // só o prêmio da copa e as rodadas cortadas podem diferir
      novo.forEach((e, i) => { if (e.r !== 'antes' && e.r !== undefined && !e.texto.includes('copa')) assert.equal(`${e.a} ${e.r}`, certo[i], e.texto); });
    });
  }
});
test('patrocínio: três empresas até a 1ª rodada, cada uma paga o que promete, e sem escolha vale a que paga igual', () => {
  for (const tipo of ['igual', 'comeco', 'fim', null]) for (const s of [1, 2]) {
    const m = C.novaCarreira('Teste', s), c = C.eu(m), P = C.propostas(m); assert.deepEqual(P.map(p => p.tipo), ['igual', 'comeco', 'fim']);
    assert.equal(new Set(P.map(p => p.nome)).size, 3); const [i, a, f] = P.map(C.totalPatrocinio); assert.ok(a < i && i < f && Math.abs(a / i - 0.9) < 0.03 && Math.abs(f / i - 1.1) < 0.03); assert.deepEqual(C.propostas(m), P); // não muda ao reabrir a tela
    assert.ok(C.patrocinar(m, 'outra')); if (tipo) { assert.equal(C.patrocinar(m, tipo), null); assert.ok(C.patrocinar(m, tipo === 'fim' ? 'igual' : 'fim')); assert.equal(C.patrocinio(m).tipo, tipo); } // assinou, fica
    const p = tipo ? P.find(p => p.tipo === tipo) : P[0]; 
    temporada(m, false, m => {
      if (C.eu(m) !== c) return; assert.ok(C.patrocinar(m, 'igual')); assert.equal(C.patrocinio(m).nome, p.nome);
      assert.equal(c.fin.extrato.filter(e => e.a === m.ano && e.texto === 'Patrocínio').reduce((s, e) => s + e.v, 0), C.totalPatrocinio(p));
    });
    assert.equal(C.patrocinio(m), null); // ano novo, contrato novo
  }
  // Assumiu com a temporada andando: fica com a igual do clube novo.
  const m = C.novaCarreira('Teste', 5); m.rodada = 6; C.assumir(m, divisao(m, 3).find(c => !c.humano).id); assert.ok(C.patrocinar(m, 'igual')); assert.equal(C.patrocinio(m), null);
});
test('patrocínio cresce por temporada seguida no mesmo clube, até o máximo, e recomeça ao trocar', () => {
  const m = C.novaCarreira('Teste', 5), c = C.eu(m), igual = () => C.propostas(m)[0].partes[0], base = igual(), G = DINHEIRO.patrocinioCresce, perto = v => assert.ok(Math.abs(igual() / base - v) < 0.03, `${igual() / base} e ${v}`);
  for (let i = 1; i <= 8; i++) { m.historico.push({ campeoes: [] }, { ano: i, clube: c.nome, div: c.div, pos: 5 }); assert.equal(C.anosNoClube(m), i); assert.equal(C.crescePatrocinio(m), Math.min(G.max, i * G.ano)); perto(1 + Math.min(G.max, i * G.ano)); }
  const o = divisao(m, c.div).find(x => x !== c); C.assumir(m, o.id); assert.equal(C.crescePatrocinio(m), 0); m.historico.push({ ano: 9, clube: o.nome }); assert.equal(C.anosNoClube(m), 1); assert.equal(C.anosNoClube(m, c), 0);
});

test('patrocínio: contrato antigo, com bônus e bolada, vale até o fim da temporada dele', () => {
  const m = C.novaCarreira('Teste', 3), c = C.eu(m); c.fin.patrocinio = { ano: m.ano, tipo: 'ousada', fixo: 1000, vitoria: 5000, bolada: 777000 };
  temporada(m, false, () => { if (C.eu(m) === c) { const soma = t => c.fin.extrato.filter(e => e.a === m.ano && e.texto === t).reduce((s, e) => s + e.v, 0); assert.equal(soma('Patrocínio'), 19000); assert.equal(soma('Patrocínio: bônus por vitória'), c.t.v * 5000); } });
});
test('melhor do mundo: um só, sempre craque, paga o clube, brilha no lugar do outro craque e passa adiante no ano seguinte', () => {
  const m = C.novaCarreira('Teste', 4), donos = () => m.clubes.flatMap(c => c.elenco).concat(m.leilao).filter(j => j.mundo); assert.equal(donos().length, 0);
  let antes = null;
  for (let a = 0; a < 4; a++) {
    temporada(m, false, m => { if (!antes) return; const d = m.clubes.find(c => c.elenco.includes(antes)); if (d) { conferirCraques(d); assert.ok(!antes.apagado); assert.equal(bonus(antes), PARTIDA.mundo); } });
    const l = donos(); assert.ok(l.length <= 1); const F = m.historico.at(-1); assert.ok(F);
    if (l[0]) { assert.equal(l[0].selo, coroaDe(l[0].pos)); assert.equal(l[0].premios.at(-1).k, 'mundo'); assert.equal(l[0].premios.at(-1).ano, F.ano); }
    antes = l[0];
  }
});
test('copa: o mandante recebe a bilheteria e o visitante, 30% da do adversário', () => {
  let casa = 0, fora = 0;
  for (let s = 1; s < 9; s++) { const m = C.novaCarreira('Teste', s); let d; while ((d = proximaData(m)) && m.rodada < 9) {
    C.arrumarTatica(C.eu(m), true); const feitos = d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) })); fecharData(m, d, feitos);
    const g = feitos.find(g => g.a === m.humano || g.b === m.humano), n = C.eu(m).fin.publico?.jogos || 0, r = C.fecharCaixa(m, d, g); if (!d.copa || !g) continue;
    const tem = t => r.itens.find(i => i.texto.startsWith(t)), e = g.a === m.humano;
    assert.equal(!!tem('Bilheteria da copa: '), e); assert.equal(!!tem('Cota de visitante na copa'), !e); assert.equal(C.eu(m).fin.publico?.jogos || 0, n + (e ? 1 : 0));
    if (e) casa++; else { fora++; const a = clubeDe(m, g.a); assert.ok(tem('Cota').v <= DINHEIRO.lugares[a.div] * C.ingresso(a.div) * DINHEIRO.visitanteCopa * 1.01); }
  } }
  assert.ok(casa && fora, `${casa} ${fora}`);
});
test('salário: fixo durante a temporada, com a força subindo ou caindo, e muda na virada ou na renovação', () => {
  const m = C.novaCarreira('Teste', 3), c = C.eu(m), [a, b, d] = c.elenco.filter(j => j.pos !== 'G'); c.fin.caixa = 1e9;
  const antes = folha(c.elenco), [sa, sb] = [a, b].map(recebe); assert.equal(sa, salario(a));
  a.forca += 12; b.forca -= 8; assert.equal(folha(c.elenco), antes); assert.equal(recebe(a), sa); assert.equal(recebe(b), sb); assert.ok(salario(a) > sa);
  assert.equal(C.eu(C.carregar(C.salvar(m))).elenco.find(j => j.id === a.id).sal, sa);
  a.contrato = 1; assert.equal(C.renovar(m, a.id, 2), null); assert.equal(recebe(a), Math.min(salario(a), Math.round(sa * 1.3))); // renovou: vale o de agora, até 30% a mais
  d.forca = Math.min(d.teto, d.forca + 3); const n = m.leilao.find(j => !C.motivoCompra(m, j, null)); assert.equal(C.comprar(m, n.id), null); assert.equal(recebe(n), salario(n));
  // Carreira que já estava andando: trava no salário de hoje. Quem troca de time não leva o combinado do clube antigo.
  const v = JSON.parse(C.salvar(m)); for (const x of v.clubes) for (const j of x.elenco) { delete j.sal; delete j.salAntes; } assert.ok(C.eu(C.carregar(JSON.stringify(v))).elenco.every(j => j.sal === salario(j)));
  m.rodada = 5; C.assumir(m, divisao(m, 3).find(x => !x.humano).id); assert.ok(c.elenco.every(j => j.sal === undefined)); assert.ok(C.eu(m).elenco.every(j => j.sal === salario(j)));
  const w = C.novaCarreira('Teste', 4); temporada(w, true); assert.ok(C.eu(w).elenco.every(j => j.sal === Math.min(salario(j), Math.round(j.salAntes * 1.3)))); assert.ok(C.eu(w).elenco.some(j => j.sal === salario(j))); // ano novo, reajuste
});
test('tabela: guarda os últimos 5 resultados, o mais novo no fim, e zera na virada', () => {
  const m = C.novaCarreira('Teste', 5), c = C.eu(m); let tudo = '', data;
  while ((data = proximaData(m))) {
    const feitos = data.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), data.copa)) }));
    fecharData(m, data, feitos); if (data.copa) continue;
    const g = feitos.find(g => g.a === c.id || g.b === c.id), [f, s] = g.p.lados.map(l => l.gols), d = g.a === c.id ? f - s : s - f;
    tudo += d > 0 ? 'V' : d ? 'D' : 'E'; assert.equal(c.t.ult, tudo.slice(-5));
  }
  assert.equal(tudo.length, 19); const w = C.novaCarreira('Teste', 6); temporada(w, true); assert.ok(w.clubes.every(x => !x.t.ult));
});
test('público: torcida fixa da divisão mais a parte da posição, de 85% no líder a 10% no lanterna, e no começo do ano vale o meio', () => {
  const m = C.novaCarreira('Teste', 8);
  for (const d of [1, 2, 3, 4]) {
    const l = divisao(m, d), n = DINHEIRO.lugares[d], F = DINHEIRO.torcida.fixa[d]; for (const c of l) assert.equal(C.publico(m, c, n), Math.round(F + (n - F) * 0.475));
    l.forEach((c, i) => { c.t.j = 3; c.t.pts = 40 - i; }); const x = l.map(c => C.publico(m, c, n));
    assert.equal(x[0], Math.round(F + (n - F) * 0.85)); assert.equal(x[19], Math.round(F + (n - F) * 0.1)); for (let i = 1; i < 20; i++) assert.ok(x[i] < x[i - 1]);
    assert.ok(x[0] < DINHEIRO.publico[d] && n < DINHEIRO.publico[d]); assert.equal(C.publico(m, l[0], F - 500), F - 500);
  }
  const c = C.eu(m), rival = divisao(m, 4).find(x => x !== c); C.fecharCaixa(m, { copa: true }, { a: c.id, b: rival.id }); assert.equal(c.fin.publico.soma, C.publico(m, c));
});
test('público: cada divisão tem um máximo por jogo, a 1 enche o estádio inteiro, e a tela sabe quando ampliar não rende', () => {
  assert.deepEqual([4, 3, 2, 1].map(d => DINHEIRO.publico[d]), [12000, 20000, 35000, Infinity]);
  const m = C.novaCarreira('Teste', 9), c = C.eu(m), rival = m.clubes.find(x => x !== c && x.div === 4), jogar1 = () => { c.fin.publico = undefined; for (let i = 0; i < 10; i++) C.fecharCaixa(m, { copa: true }, { a: c.id, b: rival.id }); return C.publicoDoAno(m); };
  const p = jogar1(); assert.ok(p.media < 10000 && p.rende > 0);
  c.fin.caixa = 1e9; for (let i = 0; i < 20; i++) { assert.equal(C.ampliar(c), null); delete c.fin.espera; } // ampliar continua livre
  const q = jogar1(); assert.equal(c.fin.lugares, 30000); assert.equal(q.media, 12000); assert.equal(q.rende, 0);
  c.div = 3; const r = jogar1(); assert.ok(r.media > 18000 && r.media <= 20000); c.div = 1; const s = jogar1(); assert.ok(s.media > 20000 && s.rende > 0);
});

test('patrocínio: contrato com empresa inventada ganha o nome da real quando a lista chega, sem mudar o valor', () => {
  const m = C.novaCarreira('Teste', 3); C.patrocinar(m, 'fim'); const antes = { ...C.eu(m).fin.patrocinio };
  try {
    C.trocarElencos(null, [1, 2, 3, 4].map(d => ['A', 'B', 'C', 'D'].map(x => `Real ${x}${d}`)));
    const n = C.carregar(C.salvar(m)), p = C.eu(n).fin.patrocinio; assert.match(p.nome, /^Real .4$/); assert.deepEqual({ ...p, nome: 0 }, { ...antes, nome: 0 });
    assert.equal(C.eu(C.carregar(C.salvar(n))).fin.patrocinio.nome, p.nome);
  } finally { C.trocarElencos(null); }
});

test('contrato acabado: o leilão não paga ao time antigo; com contrato, paga', () => {
  for (const contrato of [0, 2]) {
    const m = C.novaCarreira('Teste', 5), c = C.eu(m), j = c.elenco[3]; c.elenco.splice(3, 1); j.contrato = contrato; j.de = c.id;
    const l = C.abrirLote(m, j), robo = divisao(m, 1).find(x => !x.humano), caixa = c.fin.caixa; l.dono = robo.id; l.atual = 5e5; C.baterMartelo(m, l);
    assert.equal(c.fin.caixa - caixa, contrato ? 5e5 : 0); assert.ok(robo.elenco.includes(j));
  }
});

test('teto de salários: é sempre o da divisão atual, também para quem acabou de subir', () => {
  const m = C.novaCarreira('Teste', 6), c = C.eu(m), fecha = () => { let d; while ((d = proximaData(m))) { C.arrumarTatica(c); fecharData(m, d, d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) }))); } };
  assert.equal(limiteFolha(c), TETO[4] * 1.5); fecha(); for (const x of divisao(m, 4)) x.t.pts = x === c ? 99 : Math.min(x.t.pts, 50); C.encerrarAno(m);
  assert.equal(c.div, 3); assert.equal(limiteFolha(c), TETO[3] * 1.5);
  C.fecharLeilao(m, C.poolFim(m), true); C.comecarAno(m); assert.equal(limiteFolha(C.eu(C.carregar(C.salvar(m)))), TETO[3] * 1.5);
});

test('salário de quem já está no clube sobe no máximo 30% por temporada, somando virada e renovações', () => {
  const m = C.novaCarreira('Teste', 6), c = C.eu(m), j = c.elenco.find(x => x.pos === 'M' && x.selo !== 'base'), era = recebe(j), perto = (a, b) => assert.ok(Math.abs(a - b) <= 1, `${a} ${b}`); c.fin.caixa = 1e9;
  j.forca += 15; j.contrato = 1; assert.equal(C.renovar(m, j.id, 1), null); perto(recebe(j), era * 1.3); assert.equal(C.renovar(m, j.id, 1), null); perto(recebe(j), era * 1.3);
  virarSalario(j); combinar(j); perto(recebe(j), era * 1.69); assert.equal(C.renovar(m, j.id, 1), null); perto(recebe(j), era * 1.69); // o que faltou vai para o ano seguinte, uma vez só
  virarSalario(j); j.forca -= 25; combinar(j); assert.equal(recebe(j), salario(j)); // descer não tem limite
  // No fim do ano, renovar não mexe no salário: a tela mostra o que ele vai ganhar, e a virada acerta uma vez só.
  j.forca += 25; const r = m.rodada, agora = recebe(j); m.rodada = 19; assert.equal(C.renovar(m, j.id, 1), null); assert.equal(recebe(j), agora); perto(proximoSalario(j), agora * 1.3); m.rodada = r;
  // Quem ia parar ganha 50% a mais por cima do limite, e só nessa temporada.
  j.fica = true; perto(proximoSalario(j) / 1000, Math.round(agora * 1.3 * 1.5 / 1000)); virarSalario(j); delete j.fica; j.aumento = 1.5; combinar(j); perto(recebe(j) / 1000, Math.round(agora * 1.95 / 1000));
  virarSalario(j); delete j.aumento; combinar(j); assert.ok(Math.abs(recebe(j) / (agora * 1.69) - 1) < 0.05, `${recebe(j)} ${agora}`);
  // Quem chega ao clube entra pelo salário cheio, mesmo que já tenha passado por aqui.
  c.elenco.splice(c.elenco.indexOf(j), 1); contratar(c, j, 2); assert.equal(recebe(j), salario(j));
});

test('idade durante a temporada: 32 não sobe, 35 cai aos poucos, 38 cai sempre', () => {
  const S = criarSorte(9), faz = (idade, notas) => { let sobe = 0, cai = 0; for (let i = 0; i < 1000; i++) { const d = revisar({ pos: 'A', idade, forca: 60, teto: 90, saldo: 0, lesao: 0, notas: [...notas] }, S); sobe += d > 0; cai += d < 0; assert.ok(notas[0] < 6 || d >= -1 || d > 0); } return [sobe, cai]; };
  assert.ok(faz(31, [8])[0] > 500); assert.deepEqual(faz(32, [8]), [0, 0]); assert.deepEqual(faz(34, [8]), [0, 0]);
  const [s35, c35] = faz(35, [8]); assert.equal(s35, 0); assert.ok(Math.abs(c35 / 1000 - EVOLUCAO.chanceCai) < 0.06); assert.deepEqual(faz(38, [8]), [0, 1000]);
});

test('chave de escalar sozinho: põe os melhores, guarda a formação, e a troca à mão vale até o próximo jogo', () => {
  const m = C.novaCarreira('Teste', 7), c = C.eu(m), t = c.tatica; C.mudarFormacao(c, C.formacaoAtual(c)); C.escalarMelhores(c); const bons = [...t.titulares], f = C.formacaoAtual(c);
  const tit = c.elenco.find(j => t.titulares.includes(j.id) && j.pos !== 'G' && j.id !== t.capitao && j.id !== t.falta && j.id !== t.penalti), res = c.elenco.find(j => j.pos === tit.pos && !t.titulares.includes(j.id) && !j.lesao && j.forca < tit.forca);
  const troca = () => assert.equal(C.trocarTitular(c, tit.id, res.id), null), cap = t.capitao;
  troca(); C.prepararTime(c); assert.ok(t.titulares.includes(res.id)); // desligada, não mexe
  t.auto = true; C.arrumarTatica(c); assert.ok(t.titulares.includes(res.id)); C.prepararTime(c);
  assert.deepEqual([...t.titulares].sort(), bons.sort()); assert.equal(t.capitao, cap); assert.equal(C.formacaoAtual(c), f);
  assert.ok(C.eu(C.carregar(C.salvar(m))).tatica.auto); C.assumir(m, divisao(m, 4).find(x => !x.humano).id); assert.equal(C.eu(m).tatica.auto, true);
});

test('seleção do ano: 4-3-3, o melhor do mundo sempre dentro, e as divisões de baixo quase nunca no pódio', () => {
  let podio = 0, baixo = 0;
  for (const s of [3, 8]) {
    const m = C.novaCarreira('Teste', s);
    for (let a = 0; a < 2; a++) {
      const F = temporada(m, false); assert.deepEqual(['G', 'D', 'M', 'A'].map(p => F.selecao.filter(x => x.pos === p).length), Object.values(MUNDO.selecao));
      const x = F.selecao.filter(x => x.mundo); assert.equal(x.length, 1); assert.equal(x[0].nome, F.mundo[0].nome); assert.ok(F.selecao.every(y => F.selecao.filter(z => z.clube === y.clube).length <= MUNDO.naSelecao.porClube)); podio += 3; baixo += F.mundo.filter(x => x.div > 2).length;
    }
  }
  assert.ok(baixo / podio < 0.1);
});

test('renovar para vender não é dinheiro fácil: trava de uma temporada, e no último ano o time recebe metade', () => {
  const m = C.novaCarreira('Teste', 9), c = C.eu(m), livres = () => c.elenco.filter(j => !C.motivoVenda(c, j) && !C.recemChegado(m, j) && j.selo !== 'base'), j = livres()[0]; c.fin.caixa = 1e9;
  j.contrato = 2; const cheio = C.preco(j, 'venda'); j.contrato = 1; assert.ok(Math.abs(C.preco(j, 'venda') - cheio / 2) <= 1000);
  assert.equal(C.renovar(m, j.id, 1), null); assert.match(C.vender(m, j.id), /renovou há menos de uma temporada/); assert.ok(C.vendaLibera(m, j));
  m.ano++; j.contrato = 1; assert.equal(C.recemChegado(m, j), false); assert.ok(C.preco(j, 'venda') < cheio * 0.6); assert.equal(C.vender(m, j.id), null); assert.equal(j.renovou, undefined);
  // Renovar e vender, por 1, 2 ou 3 anos: o que a venda paga não cobre a renovação mais os salários da temporada em que ele fica preso.
  for (const n of [1, 2, 3]) for (const x of livres()) { const v = C.custoRenovar(x, n), sal = salario(x) * 19, paga = C.preco({ ...x, contrato: Math.max(1, n) }, 'venda'); assert.ok(paga < v + sal, `${x.nome} ${n}`); }
  // Acima do teto, o leilão do meio ainda tira quem renovou: a trava não deixa ninguém preso.
  for (const x of c.elenco) { x.renovou = m.ano * 19 + m.rodada; x.sal = limiteFolha(c) / 8; } C.poolMeio(m); assert.ok(folha(c.elenco) <= limiteFolha(c) || c.elenco.length === ELENCO.min);
});

test('aposentadoria: avisa na rodada 15, dá para convencer ou vender, e quem não é avisado não para', () => {
  const m = C.novaCarreira('Teste', 12), c = C.eu(m), roda = () => { let d; while ((d = proximaData(m))) { C.arrumarTatica(c); fecharData(m, d, d.jogos.map(g => ({ ...g, p: jogar(criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), d.copa)) }))); if (m.rodada < 15) assert.ok(c.elenco.every(j => !j.para)); } };
  const [a, b, d, e] = c.elenco.filter(j => j.pos !== 'G'); a.idade = 38; b.idade = 39; d.idade = 38; e.idade = 30; for (const j of [a, b, d, e]) { j.contrato = 1; j.selo = null; } m.garantido = m.ano;
  roda(); assert.ok(b.para && !e.para); a.para = d.para = true;
  assert.equal(C.convencer(a, m), null); assert.match(C.convencer(b, m), /faz 40 anos na virada e vai parar/); assert.match(C.convencer(e, m), /não está pensando/); assert.ok(C.recemChegado(m, a));
  assert.ok(C.avisoLeilao(d)); assert.equal(C.avisoLeilao(a), null);
  const dois = { ...d, contrato: 3 }; assert.equal(C.preco(dois, 'venda'), C.preco(d, 'venda')); // não soma com o corte do último ano
  c.t.pts = 40; // longe das 4 últimas, que fecham as portas
  C.encerrarAno(m); const pool = C.poolFim(m); assert.ok(c.elenco.includes(a) && !c.elenco.includes(b) && !c.elenco.includes(d)); assert.ok(!pool.includes(d) && pool.includes(e)); assert.ok(a.contrato >= 1 && !a.para && !a.fica);
  assert.match(m.avisos.join(), new RegExp(d.nome)); C.fecharLeilao(m, pool, true); C.comecarAno(m); assert.ok(Math.abs(recebe(a) / salario(a) - 1.5) < 0.05);
});

test('veterano: o preço desce um pouco a cada ano, ele cai na virada desde os 33, e a chance de parar sobe até ser certa aos 40', () => {
  const v = i => C.valor({ forca: 70, idade: i }); for (let i = 28; i < 37; i++) assert.ok(v(i + 1) < v(i) && v(i + 1) > v(i) * 0.8, `${i}`);
  const S = C.novaCarreira('Teste', 5).sorte, queda = i => Array.from({ length: 200 }, () => { const j = { forca: 70, idade: i - 1, teto: 80 }; envelhecer(j, S, true); return 70 - j.forca; }), faixa = i => { const q = queda(i); return [Math.min(...q), Math.max(...q)]; };
  assert.deepEqual([32, 33, 34, 35].map(faixa), [[0, 0], [1, 2], [1, 2], [3, 6]]);
  assert.equal(PARADA.chance(32), 0); for (let i = 32; i < 40; i++) assert.ok(PARADA.chance(i + 1) > PARADA.chance(i)); assert.equal(PARADA.chance(40), 1);
});

test('moral: começa no meio, e quem corre risco de verdade fica sempre no vermelho', () => {
  const m = C.novaCarreira('Teste', 7), c = C.eu(m), cs = divisao(m, c.div); m.garantido = 0; c.esperado = 9; assert.equal(C.moral(m).nivel, 'neutro');
  const poe = (j, pos, ult) => { const o = cs.filter(x => x !== c); o.splice(pos - 1, 0, c); o.forEach((x, k) => Object.assign(x.t, { j, pts: 60 - k * 2 })); c.t.ult = ult; m.rodada = j; return C.moral(m).nivel; };
  assert.equal(poe(8, 9, 'VEDVE'), 'neutro'); assert.equal(poe(8, 3, 'VVVEV'), 'bem'); assert.equal(poe(8, 17, 'VVVVV'), 'mal'); assert.equal(poe(1, 20, 'D'), 'neutro');
  c.fin.vermelho = 5; assert.equal(poe(8, 1, 'VVVVV'), 'mal'); c.fin.vermelho = 0;
  m.avisado = m.ano; assert.equal(poe(8, 3, 'VVVVV'), 'neutro'); assert.equal(poe(8, 18, 'VVVVV'), 'mal'); m.avisado = 0;
  m.garantido = m.ano; assert.equal(poe(8, 20, 'DDDDD'), 'neutro'); assert.equal(poe(18, 20, 'DDDDD'), c.div === 4 ? 'mal' : 'neutro');
});

test('leilão: quem quer o jogador paga em média menos que o valor dele, em poucos lances', () => {
  const m = C.novaCarreira('Teste', 31), c = C.eu(m), pool = C.poolMeio(m).filter(j => j.de !== c.id && j.selo !== 'base').slice(0, 30); let soma = 0, lances = 0, n = 0;
  for (const j of pool) for (let r = 0; r < 10; r++) {
    const l = C.abrirLote(m, j); assert.ok(l.robos.length <= DINHEIRO.disputa.robos); let k = 0;
    while (l.dono !== c.id) { l.atual = C.proximoLance(l); l.dono = c.id; k++; if (C.lanceRobo(m, l)) k++; }
    soma += l.atual / C.valor(j); lances += k; n++;
  }
  assert.ok(soma / n > 0.7 && soma / n < 1, `${soma / n}`); assert.ok(lances / n < 6.5, `${lances / n}`);
});

test('jogo em casa não dá prejuízo: até o lanterna sem pontos, com a folha no teto e no estádio comum da divisão', () => {
  for (const d of [1, 2, 3, 4]) for (const tipo of ['igual', 'comeco', 'fim']) {
    const m = C.novaCarreira('Teste', 13), c = C.eu(m), rival = divisao(m, d).find(x => !x.humano);
    C.patrocinar(m, tipo); const p = DINHEIRO.patrocinio[tipo]; c.div = d; c.fin.lugares = DINHEIRO.lugares[d]; c.fin.patrocinio.partes = p.map(v => v * TETO[d]); c.fin.caixa = 1e9;
    c.t.j = 12; c.t.pts = 0; for (const j of c.elenco) j.sal = limiteFolha(c) / c.elenco.length;
    for (let i = 0; i < 20; i++) { m.rodada = i % 19; assert.ok(C.fecharCaixa(m, { rodada: i % 19 }, { a: c.id, b: rival.id }).total >= 0, `Divisão ${d}, ${tipo}`); }
  }
});

test('acontecimentos: o topo paga mais vezes, o fundo recebe mais, com o mesmo tamanho para todos e sem repetir', () => {
  const vezes = { cima: [0, 0], meio: [0, 0], baixo: [0, 0] }, soma = [0, 0]; let n = 0;
  for (let s = 1; s <= 6; s++) for (const [k, pos] of [['cima', 2], ['meio', 10], ['baixo', 18]]) {
    const m = C.novaCarreira('Teste', s), c = C.eu(m), l = divisao(m, 4).filter(x => x !== c); l.splice(pos - 1, 0, c); l.forEach((x, i) => { x.t.j = 6; x.t.pts = 40 - i; }); assert.equal(classificar(divisao(m, 4)).indexOf(c) + 1, pos);
    for (let i = 0; i < 700; i++) {
      delete m.acasos; const ev = C.acaso(m); if (!ev) continue; n++;
      const u = ev.opcoes.at(-1), v = ev.opcoes[0].caixa || 0; if (ev.opcoes.length > 1) { assert.ok(!u.caixa && !u.forca); continue; } if (!v) continue;
      vezes[k][+(v > 0)]++; soma[+(v > 0)] += Math.abs(v) / TETO[4]; assert.ok(Math.abs(v) >= TETO[4] * 0.13 && Math.abs(v) <= TETO[4] * 0.42);
    }
  }
  const paga = k => vezes[k][0] / (vezes[k][0] + vezes[k][1]), N = [0, 1].map(i => Object.values(vezes).reduce((a, x) => a + x[i], 0)); assert.ok(Math.abs(n / 12600 - DINHEIRO.acaso.chance) < 0.02);
  assert.ok(Math.abs(paga('cima') - DINHEIRO.acaso.cimaPaga) < 0.05 && Math.abs(paga('meio') - 0.5) < 0.06 && Math.abs(paga('baixo') - 0.25) < 0.05, JSON.stringify(vezes)); assert.ok(Math.abs(soma[0] / N[0] - soma[1] / N[1]) < 0.02);
  // Descanso de 3 rodadas depois de qualquer um, também na virada e ao recarregar; 2 contas por temporada, com 4 rodadas entre elas.
  const A = DINHEIRO.acaso; let contas = 0, todos = 0;
  for (let s = 1; s <= 30; s++) {
    let m = C.novaCarreira('Teste', s); const dias = [], pagos = [];
    for (let ano = 1; ano <= 3; ano++) for (let r = 1; r <= 19; r++) {
      m.ano = ano; m.rodada = r; if (r % 3 === 0) m = C.carregar(C.salvar(m));
      for (let v = 0; v < 6; v++) { const ev = C.acaso(m); if (ev) { dias.push(ano * 19 + r); if (ev.opcoes[0].nome === 'Pagar') pagos.push(ano * 19 + r); } }
    }
    for (let i = 1; i < dias.length; i++) assert.ok(dias[i] - dias[i - 1] > A.descanso, dias.join());
    for (let i = 1; i < pagos.length; i++) assert.ok(pagos[i] - pagos[i - 1] > A.entreContas, pagos.join());
    for (let ano = 1; ano <= 3; ano++) assert.ok(pagos.filter(d => Math.ceil(d / 19) - 1 === ano).length <= A.contas);
    contas += pagos.length; todos += dias.length;
  }
  assert.ok(contas > 60 && todos > contas * 1.5, `${contas} de ${todos}`);
  const m = C.novaCarreira('Teste', 2), vistos = []; while (vistos.length < 6) { m.rodada += 5; const ev = C.acaso(m); if (ev) vistos.push(m.acasos.l.at(-1)); } assert.equal(new Set(vistos).size, 6);
});

test('histórico e hall da fama: uma linha por temporada, e quem sai continua no hall', () => {
  const m = C.novaCarreira('Teste', 8); temporada(m, true); const c = C.eu(m), todos = m.clubes.flatMap(x => x.elenco), l = todos.flatMap(j => C.historicoDe(m, j)); assert.ok(l.length > 500);
  for (const x of l) assert.ok(x.ano === 1 && x.jogos > 0 && x.nota > (x.jogos < 5 ? 0 : 3) && x.nota <= 10 && x.div >= 1 && x.div <= 4 && x.clube);
  assert.ok(l.some(x => x.copa) && l.some(x => x.liga > 5) && l.some(x => x.limpos > 2)); for (const j of todos) if (j.pos === 'M' || j.pos === 'A') assert.ok(C.historicoDe(m, j).every(x => !x.limpos));
  const livre = { temporadas: 1, jogos: 19, nota: { G: 0, D: 0, M: 0, A: 0 }, titulos: 0, A: 0, M: 0, G: 0, D: 0 };
  const w = C.novaCarreira('Teste', 9), eu = C.eu(w); let d; while ((d = proximaData(w))) { C.arrumarTatica(eu); fecharData(w, d, d.jogos.map(g => ({ ...g, p: jogar(criarJogo(w, clubeDe(w, g.a), clubeDe(w, g.b), d.copa)) }))); }
  const h = C.hallDaFama(w, eu, livre); assert.ok(h.length >= 5 && h.length <= 10); assert.ok(new Set(h.map(x => x.p)).size >= 3, h.map(x => x.p).join()); assert.ok(h.every(x => x.j >= 19 && x.t === 1 && x.onde.tipo === 'aqui'));
  const j = eu.elenco.find(x => String(x.id) === h[0].id); assert.equal(h[0].j, j.noClube); assert.equal(h[0].g, j.gols); eu.elenco.splice(eu.elenco.indexOf(j), 1);
  const sem = C.hallDaFama(w, eu, livre)[0]; assert.equal(sem.n, j.nome); assert.ok(sem.media >= 3 && sem.media <= 10 && sem.k === j.nac);
  const par = (id, jogos, nota) => ({ n: id, p: 'M', j: jogos, g: 0, s: jogos * nota, f: 50, t: 1, c: 0, x: 0, l: 0 });
  assert.deepEqual(C.hallDaFama({ clubes: [], leilao: [] }, { elenco: [], hall: { a: par('a', 60, 6), b: par('b', 40, 7), c: par('c', 60, 5.6) } }, livre).map(x => x.n), ['b', 'a', 'c']); // nota boa vence mais jogos
  const E = C.HALL.exige, bom = p => ({ ...par(p, 100, E.nota[p] + 0.1), p, t: E.temporadas, c: E.titulos, g: p === 'A' || p === 'M' ? E[p] * 100 : 0, l: p === 'G' || p === 'D' ? E[p] * 100 : 0 });
  const entram = hall => C.hallDaFama({ clubes: [], leilao: [] }, { elenco: [], hall }).length; assert.equal(entram({ a: bom('A'), b: bom('M'), c: bom('D'), d: bom('G') }), 4);
  for (const p of ['A', 'M', 'D', 'G']) for (const falta of [{ t: E.temporadas - 1 }, { c: E.titulos - 1 }, { s: (E.nota[p] - 0.1) * 100 }, p === 'A' || p === 'M' ? { g: E[p] * 100 - 1 } : { l: E[p] * 100 - 1 }, { j: 44, s: 44 * 7 }]) assert.equal(entram({ a: { ...bom(p), ...falta } }), 0);
  assert.equal(C.hallDaFama(w, eu).length, 0); // uma temporada só não basta
  assert.equal(sem.onde.tipo, 'parou');
  w.leilao.push(j); assert.equal(C.hallDaFama(w, eu, livre)[0].onde.tipo, 'livre'); w.leilao.pop(); const outro = w.clubes.find(x => x !== eu); outro.elenco.push(j); assert.equal(C.hallDaFama(w, eu, livre)[0].onde.clube, outro); assert.ok(w.clubes.every(x => x === eu || !x.hall));
});
