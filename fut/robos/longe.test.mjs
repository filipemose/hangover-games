// Jogadores fora das divisões, com uma lista inventada no lugar da real (que não fica neste repositório).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../carreira.js';
import * as S from '../sala.js';
import { TIMES } from '../times.js';
import { clubeDe, divisao, encerrarTemporada, folha, virarAno } from '../temporada.js';
import { ELENCO, limiteFolha, salario } from '../regras.js';

const lista = {}; TIMES.forEach(([nome, pais, , , f], i) => { lista[`${pais}|${nome}`] = [...'GGGDDDDDDDDMMMMMMMMAAAAAA'].map((pos, k) => [`J${i} ${k}`, pos, Math.max(20, f - 2 - (k * 7) % 15), 1992 + (k * 5) % 17, 40, 50, 'br']); });
const usar = () => assert.ok(C.usarElencos(JSON.stringify({ base: 'fut-elencos', v: 1, times: lista, empresas: [1, 2, 3, 4].map(d => ['A', 'B', 'C', 'D'].map(x => x + d)) })));
const nova = (s, P = ['Brasil', 'Inglaterra']) => { usar(); return C.novaCarreira('T', s, P); };
const dentro = m => [...m.clubes.flatMap(c => c.elenco), ...m.leilao];

test('entram todos dos países escolhidos que sobraram, sem repetir ninguém, e a lista sai igual ao reabrir', () => {
  const m = nova(3), l = C.deLonge(m), nomes = new Set(dentro(m).map(j => j.nome));
  assert.ok(l.length > 300); assert.ok(l.every(j => ['Brasil', 'Inglaterra'].includes(j.longe.pais) && !nomes.has(j.nome)));
  assert.equal(new Set(l.map(j => j.id)).size, l.length);
  const total = Object.entries(lista).filter(([k], i) => TIMES[i][2] < 3 && /^(Brasil|Inglaterra)\|/.test(k)).flatMap(([, x]) => x).length;
  assert.equal(l.length + dentro(m).filter(j => /^J\d+ \d+$/.test(j.nome) && ['Brasil', 'Inglaterra'].includes(TIMES[+j.nome.slice(1).split(' ')[0]][1])).length, total);
  assert.deepEqual(C.deLonge(C.carregar(C.salvar(m))).map(j => [j.id, j.forca]), l.map(j => [j.id, j.forca]));
  assert.ok(C.salvar(m).length < 420000); // a lista não vai para o estado
  C.trocarElencos(null); const x = C.novaCarreira('T', 3); assert.deepEqual(C.deLonge(x), []); // times inventados: não existe
});
test('contratar custa o preço cheio, respeita teto, caixa e vagas, e ninguém vem duas vezes', () => {
  const m = nova(4), c = C.eu(m); c.fin.caixa = 1e9;
  const caro = C.deLonge(m).find(j => folha(c.elenco) + salario(j) > limiteFolha(c)); if (caro) assert.match(C.comprar(m, caro.id), /teto/);
  const j = C.deLonge(m).filter(j => j.selo !== 'base').sort((a, b) => a.forca - b.forca)[0], preco = C.preco(j, 'compra');
  c.fin.caixa = preco - 1; assert.match(C.comprar(m, j.id), /dinheiro/); c.fin.caixa = preco; assert.equal(C.comprar(m, j.id), null); assert.equal(c.fin.caixa, 0);
  const meu = c.elenco.find(x => x.id === j.id); assert.ok(meu && !meu.longe && meu.pago === preco && C.recemChegado(m, meu)); assert.ok(C.vender(m, j.id)); // só depois de uma temporada
  assert.ok(!C.deLonge(m).some(x => x.id === j.id)); assert.equal(C.comprar(m, j.id), 'Jogador indisponível');
  meu.chegou -= 40; assert.equal(C.vender(m, j.id), null); assert.ok(!C.deLonge(m).some(x => x.id === j.id)); const solto = m.leilao.find(x => x.id === j.id); assert.ok(C.custo(m, solto, 'livre') >= C.preco(solto, 'compra')); // vendido não volta barato
  while (c.elenco.length < ELENCO.max) c.elenco.push({ ...c.elenco[0], id: 1e6 + c.elenco.length, forca: 1 }); c.fin.caixa = 1e9; assert.match(C.comprar(m, C.deLonge(m).at(-1).id), /elenco já tem/);
});
test('a força muda uma vez por ano, os mais velhos param, e o clube que entra traz os seus de agora', () => {
  const m = nova(5), l = C.deLonge(m), um = l.find(j => j.idade < 20), velhos = l.filter(j => j.idade > 32).length;
  m.rodada = 7; assert.equal(C.deLonge(m).find(j => j.id === um.id).forca, um.forca);
  const depois = C.deLonge(m, 6), eu = depois.find(j => j.id === um.id); assert.equal(eu.idade, um.idade + 5); assert.ok(eu.forca >= um.forca && depois.length < l.length); assert.ok(velhos);
  for (let a = 0; a < 6; a++) {
    m.rodada = 19; const antes = new Set(m.clubes.map(c => c.id)), forca = new Map(C.deLonge(m).map(j => [j.id, j.forca])); m.copas.forEach(c => { c.vivos = [c.vivos[0]]; });
    encerrarTemporada(m); if (!C.eu(m)) C.assumir(m, divisao(m, 4)[0].id); for (const j of C.eu(m).elenco) { j.contrato = 5; j.idade = Math.min(j.idade, 28); }
    for (const c of m.clubes.filter(c => !antes.has(c.id))) { assert.ok(c.elenco.length >= 16); for (const j of c.elenco) if (forca.has(j.id)) assert.equal(j.forca, forca.get(j.id)); }
    C.fecharLeilao(m, C.poolFim(m), true); C.comecarAno(m);
    const ids = [...dentro(m), ...C.deLonge(m)].map(j => String(j.id)), nomes = dentro(m).map(j => j.nome).filter(n => /^J\d/.test(n));
    assert.equal(new Set(ids).size, ids.length); assert.equal(new Set(nomes).size, nomes.length);
    assert.ok(m.clubes.every(c => c.elenco.length >= ELENCO.min || c.humano)); assert.ok(m.clubes.every(c => c.elenco.every(j => !j.longe)));
  }
  assert.ok(m.clubes.some(c => !c.humano && c.elenco.some(j => String(j.id).startsWith('f-')))); // os robôs também contratam
});
test('carreira de antes deste mercado ganha a lista ao abrir', () => {
  const m = nova(6); delete m.longe; const x = C.carregar(C.salvar(m)); assert.ok(C.deLonge(x).length > 300); assert.ok(C.deLonge(x).every(j => !dentro(x).some(y => y.nome === j.nome)));
});
test('sala: a vista não leva a lista nem a semente, o pacote não conta o limite de ninguém, e dá para contratar e mandar olheiro', () => {
  usar(); const s = S.novaSala('T', 1e6), V = { 1: 1e6, 2: 1e6 }; s.real = true; S.entrar(s, 'A', 'a'); S.entrar(s, 'B', 'b'); s.paises = ['Brasil', 'Inglaterra']; S.pedir(s, 1, 'comecar', [], V);
  for (const t of s.tecnicos) S.pedir(s, t.id, 'assumir', [t.tres[0]], V);
  const v = JSON.stringify(S.verPara(s, 1, V)), l = C.deLonge(s.m); assert.ok(!v.includes('semente') && !v.includes(l[0].id)); assert.match(v, /"A4"|"B4"/); // empresas da lista
  const p = JSON.parse(JSON.stringify(S.empacotarLonge(s.m))); assert.ok(!/teto|tipo/.test(JSON.stringify(p))); assert.ok(JSON.stringify(p).length < 400000);
  const c = clubeDe(s.m, s.tecnicos[0].humano); c.fin.caixa = 1e9; const j = [...l].sort((a, b) => a.forca - b.forca)[0];
  assert.deepEqual(S.pedir(s, 1, 'olheiro', [j.id], V), {}); assert.deepEqual(S.pedir(s, 1, 'comprar', [j.id], V), {}); assert.ok(c.elenco.some(x => x.id === j.id)); assert.ok(S.pedir(s, 2, 'comprar', [j.id], V).erro);
  for (const x of ['f-0', 'f-999-99', 'f-1-1; ', '__proto__']) assert.ok(S.pedir(s, 1, 'comprar', [x], V).erro);
  // No navegador de quem não tem a lista: a vista e o pacote bastam.
  C.trocarElencos(null); const m = C.abrirVista(JSON.parse(JSON.stringify(S.verPara(s, 2, V))).m); C.receberLonge({ ...p, chave: 'x|1' }); assert.ok(C.faltaLonge({ ...m, longe: { codigo: 'y', usados: [] } }));
  C.receberLonge(p); assert.ok(!C.faltaLonge(m)); const la = C.deLonge(m); assert.equal(la.length, l.length - 1); assert.ok(la.every(x => x.teto === undefined && x.longe.nome));
});

test('reserva: a do clube da pessoa custa como sem clube, a dos outros o preço cheio, e muda com o clube e com a queda do clube', () => {
  const m = nova(3), c = C.eu(m); c.fin.caixa = 1e9; const l = C.deLonge(m), outro = l.find(j => C.clubeDaReserva(m, j) && C.clubeDaReserva(m, j) !== c), dono = C.clubeDaReserva(m, outro);
  assert.ok(!dono.elenco.some(j => j.nome === outro.nome)); assert.equal(C.tipoDe(m, outro, null), 'compra'); assert.equal(C.minhaReserva(m, outro), false);
  m.humano = dono.id; dono.fin = c.fin; dono.humano = true; assert.equal(C.tipoDe(m, outro, null), 'livre'); assert.equal(C.custo(m, outro, C.tipoDe(m, outro, null)), C.preco(outro, 'livre')); m.humano = c.id; delete dono.humano; delete dono.fin;
  m.clubes.splice(m.clubes.indexOf(dono), 1); assert.equal(C.clubeDaReserva(m, outro), null); assert.equal(C.tipoDe(m, outro, null), 'compra');
});
