// Uma sala inteira com técnicos de mentira e um relógio de mentira.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../sala.js';
import { criarSorte } from '../sorte.js';
import { DINHEIRO, ELENCO, FORMACOES, limiteFolha, salario } from '../regras.js';
import { formacaoDe, planejar } from '../motor.js';
import { limite, multaAgora, proximoLance, relatorio } from '../carreira.js';
import { folha, proximaData } from '../temporada.js';

export function montar(n, paises = []) {
  let s = S.novaSala('TESTE', 1e6); const vistos = {}, mundo = { agora: 1e6, vistos, get s() { return s; }, set s(x) { s = x; } };
  for (let i = 1; i <= n; i++) { const r = S.entrar(s, 'T' + i, 'x'); vistos[r.id] = 1e6; }
  mundo.pedir = (id, acao, ...args) => { vistos[id] = mundo.agora; S.andar(s, mundo.agora, vistos); return S.pedir(s, id, acao, args, vistos); };
  mundo.passar = (ms, quem = s.tecnicos.map(t => t.id)) => { for (let r = ms; r > 0; r -= 5000) { mundo.agora += Math.min(r, 5000); for (const id of quem) vistos[id] = mundo.agora; S.andar(s, mundo.agora, vistos); } };
  mundo.pedir(1, 'paises', paises);
  return mundo;
}
const conferir = s => {
  const m = s.m, ids = [...m.clubes.flatMap(c => c.elenco), ...m.leilao, ...(m.pool || []), ...(s.leilao?.lote && !s.leilao.lote.vendido ? [s.leilao.lote.j] : [])].map(j => j.id);
  assert.equal(new Set(ids).size, ids.length, 'jogador repetido');
  const donos = s.tecnicos.map(t => t.humano).filter(Boolean); assert.equal(new Set(donos).size, donos.length, 'dois técnicos no mesmo time');
  assert.deepEqual(m.clubes.filter(c => c.humano).map(c => c.id).sort(), [...donos].sort());
  for (const c of m.clubes) { assert.ok(c.elenco.length <= ELENCO.max, `${c.nome} ${c.elenco.length} humano ${c.humano} ${s.fase} fin ${!!c.fin} antigo ${s.tecnicos.some(t => t.antigo === c.id)} rodada ${m.rodada}`); if (c.fin) assert.ok(Number.isFinite(c.fin.caixa)); }
};

for (const [voltas, ate] of [[1, 3], [2, 2]]) test(`10 técnicos, ${19 * voltas} rodadas, ${ate - 1} temporada(s): ninguém trava, ninguém repete time ou jogador`, () => {
  const w = montar(10), R = criarSorte(4), fases = new Set(); let compras = 0, lances = 0, ganhou = 0;
  w.pedir(1, 'voltas', voltas); assert.ok(w.pedir(2, 'comecar').erro); assert.deepEqual(w.pedir(1, 'comecar'), {});
  for (let k = 0; k < 6000 && w.s.m.ano < ate; k++) {
    if (k % 40 === 0) w.s = S.abrirSala(S.guardarSala(w.s)); // o servidor não lembra de nada entre um pedido e outro
    const s = w.s, t = s.tecnicos[k % 10], v = () => S.verPara(s, t.id, w.vistos); fases.add(s.fase);
    if (t.passo === 'escolha') assert.deepEqual(w.pedir(t.id, 'assumir', t.tres[0]), {});
    else if (s.fase === 'janela' || s.fase === 'virada') {
      if (t.resumo?.acaso) w.pedir(t.id, 'acaso', 0); if (t.resumo?.oferta) w.pedir(t.id, 'oferta', 'aceitar');
      for (let i = 0; i < 3 && ['resumo', 'fim'].includes(t.passo); i++) w.pedir(t.id, 'seguir');
      if (t.proposta) assert.deepEqual(w.pedir(t.id, 'aceitar', t.proposta.ofertas[0]), {});
      if (s.fase === 'janela') { const j = R.um(s.m.leilao); if (!w.pedir(t.id, 'comprar', j.id).erro) compras++; w.pedir(t.id, 'melhores'); }
      assert.deepEqual(w.pedir(t.id, 'pronto', true), {});
    } else if (s.fase === 'marcar') { for (const j of R.embaralhar(s.m.pool).slice(0, 3)) w.pedir(t.id, 'marcar', j.id); w.pedir(t.id, 'pronto', true); }
    else if (s.fase === 'leilao') { const l = s.leilao.lote; if (!l.vendido && !w.pedir(t.id, 'lance', l.j.id, proximoLance(l)).erro) { lances++; } if (l.vendido && s.tecnicos.some(x => x.humano === l.dono)) ganhou++; w.passar(700); }
    else if (s.fase === 'jogo') { const c = s.m.clubes.find(c => c.id === t.humano), fora = c.elenco.find(j => !c.tatica.titulares.includes(j.id) && j.pos !== 'G'); w.pedir(t.id, 'postura', 'ofensiva'); if (fora) w.pedir(t.id, 'trocar', c.tatica.titulares.find(id => c.elenco.find(j => j.id === id).pos !== 'G'), fora.id); w.passar(9000); }
    if (['resumo', 'contratos', 'escritorio'].includes(t.passo) && w.s.fase !== 'jogo') assert.ok(t.humano, `${t.passo} sem time`); // essas telas mostram o clube
    if (k % 10 === 0) { conferir(w.s); v(); }
  }
  assert.equal(w.s.m.ano, ate); assert.equal(w.s.m.jogos[0].length, 19 * voltas); assert.deepEqual([...fases].sort(), ['escolha', 'janela', 'jogo', 'leilao', 'marcar', 'virada']);
  assert.ok(compras && lances && ganhou);
  console.log(`compras ${compras}, lances ${lances}, placar ${w.s.tecnicos.map(t => t.pontos).join(' ')}`);
});

test('acontecimentos na sala: um por rodada no máximo, com descanso, por pessoa, e o servidor não sorteia de novo', () => {
  const w = montar(3), dias = {}; w.pedir(1, 'comecar'); let n = 0;
  for (let k = 0; k < 4000 && w.s.m.ano < 4; k++) {
    for (const t of w.s.tecnicos) {
      const a = t.resumo?.acaso, d = w.s.m.ano * 19 + w.s.m.rodada, l = dias[t.id] ||= [];
      if (a) { if (l.at(-1) !== d) { l.push(d); n++; } w.s = S.abrirSala(S.guardarSala(w.s)); assert.deepEqual(w.s.tecnicos.find(x => x.id === t.id).resumo.acaso, a); assert.deepEqual(w.pedir(t.id, 'acaso', 0), {}); assert.ok(w.pedir(t.id, 'acaso', 0).erro || !w.s.tecnicos.find(x => x.id === t.id).resumo?.acaso); }
    }
    for (const { id } of [...w.s.tecnicos]) { const t = w.s.tecnicos.find(x => x.id === id); if (t.passo === 'escolha') w.pedir(id, 'assumir', t.tres[0]); else { for (let i = 0; i < 3 && ['resumo', 'fim'].includes(t.passo); i++) w.pedir(id, 'seguir'); if (t.proposta) w.pedir(id, 'aceitar', t.proposta.ofertas[0]); w.pedir(id, 'pronto', true); } if (w.s.tecnicos.some(x => x.resumo?.acaso)) break; }
    if (!w.s.tecnicos.some(x => x.resumo?.acaso)) w.passar(w.s.fase === 'jogo' ? 9000 : 700);
  }
  assert.equal(w.s.m.ano, 4); assert.ok(n >= 5, `${n}`);
  for (const l of Object.values(dias)) for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] > DINHEIRO.acaso.descanso, l.join());
});

test('novos ares na sala: não oferece time de amigo, não sorteia de novo, e quem não responde fica', () => {
  let viu = 0; for (let k = 0; k < 8 && viu < 3; k++) {
    const w = montar(3 + k % 3), pega = id => w.s.tecnicos.find(t => t.id === id); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[k % 3]);
    for (const t of w.s.tecnicos) { for (let i = 0; i < 3 && ['resumo', 'fim'].includes(pega(t.id).passo); i++) w.pedir(t.id, 'seguir'); }
    if (w.s.fase !== 'janela' || w.pedir(2, 'ares').erro) continue; viu++;
    const P = pega(2).proposta; assert.ok(P.ofertas.length && P.ofertas.every(id => !w.s.m.clubes.find(c => c.id === id).humano));
    w.s = S.abrirSala(S.guardarSala(w.s)); assert.deepEqual(pega(2).proposta, P); assert.ok(w.pedir(2, 'ares').erro);
    const antes = pega(2).humano; if (viu % 2) { assert.deepEqual(w.pedir(2, 'aceitar', P.ofertas[0]), {}); assert.equal(pega(2).humano, P.ofertas[0]); } else { assert.deepEqual(w.pedir(2, 'recusar'), {}); assert.equal(pega(2).humano, antes); }
    assert.equal(pega(2).passo, 'escritorio'); assert.ok(w.pedir(2, 'ares').erro); conferir(w.s);
  }
  assert.ok(viu >= 2, `${viu}`);
});

test('ninguém fica pronto: os prazos levam a sala; sala vazia fica parada', () => {
  const w = montar(3); w.pedir(1, 'comecar');
  for (let i = 0; i < 120; i++) { w.passar(30e3); w.pedir(1, 'aqui'); }
  assert.ok(w.s.m.rodada > 5 || w.s.m.ano > 1); conferir(w.s);
  const { rodada } = w.s.m, resta = w.s.ate - w.agora, fase = w.s.fase;
  w.agora += 8 * 3600e3; w.vistos[2] = w.agora; S.andar(w.s, w.agora, w.vistos);
  assert.equal(w.s.m.rodada, rodada); assert.equal(w.s.fase, fase); assert.ok(Math.abs(w.s.ate - w.agora - resta) < 2000);
});

test('partida: a mesma para todos, a troca vale do minuto dela em diante e o futuro não vaza', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  for (const t of w.s.tecnicos) w.pedir(t.id, 'pronto', true);
  assert.equal(w.s.fase, 'jogo'); w.passar(20e3);
  const min = S.minutoDe(w.s); assert.equal(min, 30);
  const antes = S.jogos(w.s, 90).feitos.map(g => JSON.stringify(g.p.lances)), t = w.s.tecnicos[0], c = w.s.m.clubes.find(c => c.id === t.humano);
  const jogo = S.verPara(w.s, 1, w.vistos).jogo; assert.equal(jogo.ate, 45); assert.ok(jogo.jogos.every(g => g.lances.every(l => l.minuto <= 45)));
  // Escolhe entre quem está em campo e no banco aos 30: uma lesão ou um vermelho antes disso já pode ter mexido no time.
  const g30 = S.jogos(w.s, 30).feitos.find(g => g.a === c.id || g.b === c.id), l30 = g30.p.lados[g30.a === c.id ? 0 : 1];
  const sai = l30.campo.find(x => x.j.pos === 'M').j.id, entra = l30.banco.find(j => j.pos !== 'G');
  assert.deepEqual(w.pedir(1, 'trocar', sai, entra.id), {}); assert.ok(w.pedir(1, 'trocar', sai, entra.id).erro);
  const depois = S.jogos(w.s, 90).feitos; let mudou = 0;
  depois.forEach((g, i) => { const a = JSON.parse(antes[i]), b = g.p.lances, ate = l => JSON.stringify(l.filter(x => x.minuto <= 30 && x.tipo !== 'troca')); assert.equal(ate(a), ate(b)); if (JSON.stringify(b) !== antes[i]) mudou++; });
  assert.equal(mudou, 1);
  assert.ok(w.pedir(1, 'comprar', w.s.m.leilao[0].id).erro); assert.ok(w.pedir(1, 'melhores').erro);
});

test('pedidos errados não passam', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  const [a, b] = w.s.tecnicos.map(t => w.s.m.clubes.find(c => c.id === t.humano)), caixa = a.fin.caixa;
  for (const x of [[NaN], [-5e6], ['1e9'], [Infinity], [null], []]) { assert.ok(w.pedir(1, 'emprestar', ...x).erro); assert.ok(w.pedir(1, 'quitar', ...x).erro); }
  assert.equal(a.fin.caixa, caixa);
  assert.match(w.pedir(1, 'comprar', b.elenco[0].id).erro, /amigo/);
  assert.ok(w.pedir(1, 'vender', b.elenco[0].id).erro); assert.ok(w.pedir(1, 'renovar', b.elenco[0].id, 1).erro); assert.ok(w.pedir(1, 'renovar', a.elenco[0].id, -3).erro);
  for (const x of ['constructor', '__proto__', 'nada']) assert.ok(w.pedir(1, x).erro);
  const v = S.verPara(w.s, 1, w.vistos); assert.ok(v.m.clubes.every(c => c.elenco.every(j => j.forca && j.teto === undefined && j.tipo === undefined))); assert.ok(!JSON.stringify(v).includes('"senha"'));
  const rival = S.verPara(w.s, 1, w.vistos).m.clubes.find(c => c.id === b.id); assert.equal(rival.fin, undefined); assert.equal(rival.tatica, undefined);
  // Mesmo jogador, dois técnicos: leva quem pediu primeiro.
  const j = w.s.m.leilao.find(j => salario(j) + folha(a.elenco) < limiteFolha(a) && !w.pedir(1, 'comprar', j.id).erro); assert.ok(j); assert.ok(w.pedir(2, 'comprar', j.id).erro);
});

test('velocidade no meio da partida: só quem abriu muda, o minuto não pula nem volta, e o resultado é o mesmo', () => {
  for (const espera of [10e3, 35e3, 60e3]) for (const v of [2, 4]) {
    const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
    for (const t of w.s.tecnicos) w.pedir(t.id, 'pronto', true);
    w.passar(espera); const min = S.minutoDe(w.s), fim = JSON.stringify(S.jogos(w.s, 90).feitos.map(g => g.p.lances)), resta = w.s.ate - w.agora, meio = espera === 35e3;
    assert.match(w.pedir(2, 'veloz', v).erro, /Só quem abriu/); assert.equal(w.s.veloz, 1);
    assert.deepEqual(w.pedir(1, 'veloz', v), {}); assert.equal(S.minutoDe(w.s), min); assert.ok(w.s.ate - w.agora < resta);
    assert.equal(JSON.stringify(S.jogos(w.s, 90).feitos.map(g => g.p.lances)), fim);
    if (meio) { w.passar(5e3); assert.equal(S.minutoDe(w.s), 45); w.passar(5e3 + 30e3 / v / 2); assert.ok(Math.abs(S.minutoDe(w.s) - 67) <= 1); }
    else { w.passar(2e3); assert.ok(Math.abs(S.minutoDe(w.s) - min - 3 * v) <= 1); }
    const agora = S.minutoDe(w.s); w.pedir(1, 'veloz', 1); assert.equal(S.minutoDe(w.s), agora);
    assert.equal(S.verPara(w.s, 2, w.vistos).jogo.meia, 30e3);
  }
});

test('multa do teto na sala: aceita com caixa, fica no estado salvo, entra na rodada e o museu aparece para os outros', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  const c = () => w.s.m.clubes.find(c => c.id === w.s.tecnicos[0].humano); assert.ok(w.pedir(1, 'multa').erro);
  for (const j of c().elenco) j.sal = limiteFolha(c()) * 1.08 / c().elenco.length; c().fin.caixa = 1; assert.match(w.pedir(1, 'multa').erro, /caixa/);
  c().fin.caixa = 60e6; assert.deepEqual(w.pedir(1, 'multa'), {}); assert.deepEqual(w.pedir(1, 'melhorar', 'museu'), {}); w.s = S.abrirSala(S.guardarSala(w.s)); assert.ok(multaAgora(c()) > 0); assert.equal(c().museu, 1);
  assert.equal(S.verPara(w.s, 2, w.vistos).m.clubes.find(x => x.id === c().id).museu, 1); conferir(w.s);
});

test('formação no meio do jogo: várias trocas valem juntas, só na partida, e as melhorias do clube valem na sala', () => {
  const w = montar(1); w.pedir(1, 'comecar'); const t = w.s.tecnicos[0]; w.pedir(1, 'assumir', t.tres[0]);
  const c = () => w.s.m.clubes.find(c => c.id === t.humano);
  assert.deepEqual(w.pedir(1, 'melhorar', 'medico'), {}); assert.equal(c().fin.medico, 1); assert.ok(w.pedir(1, 'melhorar', '__proto__').erro);
  w.pedir(1, 'pronto', true); assert.equal(w.s.fase, 'jogo'); w.passar(7000);
  const jogo = () => { const { feitos } = S.jogos(w.s, S.minutoDe(w.s)), g = feitos.find(g => g.a === t.humano || g.b === t.humano); return g.p.lados[g.a === t.humano ? 0 : 1]; };
  const l = jogo(), n = FORMACOES.map(f => planejar(l, f, S.minutoDe(w.s))).find(n => !n.motivo && n.sai.length > 1), tatica = JSON.stringify(c().tatica);
  for (const ruim of [null, [], [[1]], [[n.sai[0], n.entra[0]], [n.sai[0], n.entra[1]]], [['a', {}]], Array(9).fill([1, 2])]) assert.ok(w.pedir(1, 'trocas', ruim).erro);
  assert.deepEqual(w.pedir(1, 'trocas', n.sai.map((x, i) => [x, n.entra[i]])), {}); w.s = S.abrirSala(S.guardarSala(w.s));
  assert.equal(jogo().trocas, n.sai.length); assert.equal(jogo().paradas, 1); assert.equal(formacaoDe(jogo().campo), n.alvo); assert.equal(JSON.stringify(c().tatica), tatica);
  assert.ok(w.pedir(1, 'melhorar', 'academia').erro);
});

test('no começo cada pessoa recebe 3 times diferentes, de força parecida entre as pessoas', () => {
  for (let n = 1; n <= 10; n++) for (let vez = 0; vez < 6; vez++) {
    const w = montar(n); w.pedir(1, 'comecar'); const s = w.s, conta = {};
    for (const t of s.tecnicos) { assert.equal(new Set(t.tres).size, 3); for (const id of t.tres) { conta[id] = (conta[id] || 0) + 1; assert.equal(s.m.clubes.find(c => c.id === id).div, 4); } }
    const repetidos = Object.values(conta).filter(x => x > 1);
    assert.equal(repetidos.length, Math.max(0, n * 3 - 20), `${n} pessoas`); assert.ok(repetidos.every(x => x === 2));
    // Quem perde uma opção ganha outra na hora, e ninguém fica com time de outro.
    for (const t of s.tecnicos) {
      assert.deepEqual(w.pedir(t.id, 'assumir', t.tres[vez % 3]), {});
      for (const x of s.tecnicos) if (x.passo === 'escolha') { assert.equal(new Set(x.tres).size, 3); assert.ok(x.tres.every(id => !s.m.clubes.find(c => c.id === id).humano)); }
    }
    conferir(s);
  }
});
test('quem entra durante a escolha recebe times que ninguém tem na lista', () => {
  const w = montar(4); w.pedir(1, 'comecar'); const r = S.entrar(w.s, 'Novo', 'x'), t = w.s.tecnicos.find(t => t.id === r.id);
  assert.equal(t.tres.length, 3); for (const x of w.s.tecnicos) if (x !== t) assert.ok(x.tres.every(id => !t.tres.includes(id)));
});

test('intervalo da copa: espera só quem está jogando', () => {
  let alguns = 0;
  for (let vez = 0; vez < 12 && !alguns; vez++) {
    const w = montar(3); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
    const s = w.s, joga = () => { const ids = proximaData(s.m).jogos.flatMap(g => [g.a, g.b]); return s.tecnicos.filter(t => ids.includes(t.humano)); };
    for (let k = 0; k < 400 && s.m.ano === 1 && s.m.rodada < 12 && !alguns; k++) {
      for (const t of s.tecnicos) { if (t.resumo?.acaso) w.pedir(t.id, 'acaso', 0); if (t.resumo?.oferta) w.pedir(t.id, 'oferta', 'aceitar'); if (t.proposta) w.pedir(t.id, 'aceitar', t.proposta.ofertas[0]); }
      if (s.fase !== 'jogo') { for (const t of s.tecnicos) w.pedir(t.id, 'pronto', true); if (s.fase !== 'jogo') w.passar(5000); continue; }
      const l = joga(); assert.ok(l.length);
      if (l.length < 3) {
        alguns++; w.passar(31e3); assert.equal(S.minutoDe(s), 45); w.passar(3000); assert.equal(S.minutoDe(s), 45);
        for (const t of l) w.pedir(t.id, 'pronto', true);
        w.passar(3000); assert.ok(S.minutoDe(s) > 45, 'esperou quem não joga');
      }
      w.passar(s.ate - w.agora + 1000);
    }
  }
  assert.ok(alguns);
});

test('fim da temporada: o resultado do último jogo mostra os dois times, mesmo que um tenha fechado as portas', () => {
  let sumiram = 0;
  for (let r = 0; r < 12 && !sumiram; r++) {
    const w = montar(3); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
    for (let ano = 0; ano < 3; ano++) {
      for (let k = 0; k < 9000 && w.s.fase !== 'virada'; k++) { w.passar(2000); w.pedir(1, 'aqui'); }
      for (const t of w.s.tecnicos) if (t.passo === 'resumo') {
        const { m } = S.verPara(w.s, t.id, w.vistos), R = m.resumo;
        for (const id of [R.a, R.b]) { if (!m.clubes.some(c => c.id === id)) sumiram++; const c = R.times.find(c => c.id === id); assert.ok(c.nome && c.cores.length === 2); }
      }
      for (let k = 0; k < 200 && w.s.fase === 'virada'; k++) { w.passar(2000); w.pedir(1, 'aqui'); }
    }
  }
  assert.ok(sumiram, 'nenhum adversário fechou: o teste não provou nada');
});

test('jogador do Hangover na sala: compra, escala, dá papel, troca, vende e disputa no leilão como qualquer um', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  w.passar(5000); assert.equal(w.s.fase, 'janela');
  const s = w.s, H = s.m.clubes.find(c => c.hangover), c = s.m.clubes.find(c => c.id === s.tecnicos[0].humano), P = 'MADG'.split('');
  while (c.elenco.length > 14) { const j = c.elenco.find(j => c.elenco.filter(x => x.pos === j.pos).length > 3) || c.elenco[0]; assert.ok(!w.pedir(1, 'vender', j.id).erro); }
  c.fin.caixa = 1e9; for (const j of c.elenco) j.forca = 5; for (const j of H.elenco) { j.forca = 30; j.selo = null; }
  const [a, b] = P.map(p => H.elenco.filter(j => j.pos === p)).find(l => l.length > 4 && l[0].pos !== 'G'); assert.equal(typeof a.id, 'string');
  for (const j of [a, b]) assert.deepEqual(w.pedir(1, 'comprar', j.id), {});
  const visto = id => S.verPara(s, id, {}).m.clubes.find(x => x.id === c.id).elenco.find(j => j.id === a.id).pago;
  assert.ok(a.pago > 0); assert.equal(visto(1), a.pago); assert.equal(visto(2), undefined); // o preço é só de quem comprou
  assert.ok(c.elenco.includes(a) && !H.elenco.includes(a)); assert.deepEqual(w.pedir(1, 'olheiro', a.id), {});
  w.pedir(1, 'melhores'); assert.ok(c.tatica.titulares.includes(a.id)); assert.deepEqual(w.pedir(1, 'papel', 'penalti', a.id), {}); assert.equal(c.tatica.penalti, a.id);
  const fora = c.elenco.find(j => j.pos === a.pos && !c.tatica.titulares.includes(j.id));
  if (fora) { assert.deepEqual(w.pedir(1, 'titular', a.id, fora.id), {}); assert.deepEqual(w.pedir(1, 'titular', fora.id, a.id), {}); }
  delete a.chegou; assert.deepEqual(w.pedir(1, 'aVenda', a.id), {}); assert.deepEqual(w.pedir(1, 'aVenda', a.id), {});
  for (const t of s.tecnicos) w.pedir(t.id, 'pronto', true); w.passar(20000); assert.equal(s.fase, 'jogo');
  const res = c.elenco.find(j => j.pos === a.pos && !c.tatica.titulares.includes(j.id));
  if (res) { const r = w.pedir(1, 'trocar', a.id, res.id); assert.ok(!r.erro || !/indispon/.test(r.erro), r.erro); }
  assert.ok(w.pedir(1, 'comprar', 'hangover-<x>').erro); assert.ok(w.pedir(1, 'comprar', { a: 1 }).erro);
});
test('empréstimo na sala: pegar e pagar no mesmo dia volta ao ponto de partida, e dívida e caixa andam sempre juntos', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  w.passar(5000); const c = w.s.m.clubes.find(c => c.id === w.s.tecnicos[0].humano), f = c.fin, caixa = f.caixa, L = limite(c), v = L / 4;
  for (const n of [1, 2, 4]) { for (let i = 0; i < n; i++) assert.deepEqual(w.pedir(1, 'emprestar', v), {}); assert.equal(f.divida, n * v); assert.equal(f.caixa, caixa + n * v); for (let i = 0; i < n; i++) assert.deepEqual(w.pedir(1, 'quitar', v), {}); assert.equal(f.divida, 0); assert.equal(f.caixa, caixa); }
  assert.ok(w.pedir(1, 'quitar', v).erro); w.pedir(1, 'emprestar', L * 2); assert.equal(f.divida, L); assert.ok(w.pedir(1, 'emprestar', v).erro);
  f.caixa = 1000; w.pedir(1, 'quitar', v); assert.equal(f.divida, L - 1000); assert.equal(f.caixa, 0); // paga só o que tem
  for (const x of [-5, 0, NaN, '5', null]) { assert.ok(w.pedir(1, 'emprestar', x).erro); assert.ok(w.pedir(1, 'quitar', x).erro); } assert.equal(f.divida, L - 1000);
});
test('patrocínio na sala: cada um escolhe o seu, só o dono do contrato vê, e quem não escolhe fica com a que paga igual', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  w.passar(5000); const cs = w.s.tecnicos.map(t => w.s.m.clubes.find(c => c.id === t.humano));
  assert.ok(w.pedir(1, 'patrocinar', 'constructor').erro); assert.ok(w.pedir(1, 'patrocinar').erro); assert.deepEqual(w.pedir(1, 'patrocinar', 'fim'), {});
  assert.ok(w.pedir(1, 'patrocinar', 'igual').erro); assert.equal(cs[0].fin.patrocinio.tipo, 'fim'); assert.equal(cs[1].fin.patrocinio, undefined);
  for (const t of w.s.tecnicos) w.pedir(t.id, 'pronto', true); w.passar(1000); assert.equal(w.s.fase, 'jogo'); assert.ok(w.pedir(1, 'patrocinar', 'igual').erro);
  for (let i = 0; i < 40 && w.s.fase === 'jogo'; i++) w.passar(5000);
  assert.equal(w.s.m.rodada, 1); assert.equal(cs[0].fin.patrocinio.tipo, 'fim'); assert.equal(cs[1].fin.patrocinio.tipo, 'igual'); assert.ok(w.pedir(1, 'patrocinar', 'igual').erro);
});
test('leilão do meio: sempre abre depois da rodada 10, e avisa quando ninguém marcou jogador', () => {
  for (const marca of [true, false]) {
    const w = montar(3), fases = []; w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
    for (let k = 0; k < 3000 && w.s.m.rodada < 11; k++) {
      const s = w.s; if (s.m.rodada === 10 && fases.at(-1) !== s.fase) fases.push(s.fase);
      if (s.fase === 'marcar' && marca) w.pedir(1, 'marcar', s.m.pool[0].id);
      for (const t of s.tecnicos) { if (t.resumo?.acaso) w.pedir(t.id, 'acaso', 0); if (t.resumo?.oferta) w.pedir(t.id, 'oferta', 'aceitar'); if (t.proposta) w.pedir(t.id, 'aceitar', t.proposta.ofertas[0]); if (s.fase === 'janela' || s.fase === 'marcar') w.pedir(t.id, 'pronto', true); }
      const avisou = s.tecnicos.every(t => t.avisos.some(a => a.startsWith('Ninguém marcou'))); if (s.m.rodada === 10 && s.fase === 'janela' && fases.includes('marcar') && !fases.includes('jogo') && !avisou) assert.ok(marca);
      w.passar(2000);
    }
    assert.equal(w.s.m.rodada, 11); assert.ok(fases.includes('marcar'), fases.join()); assert.equal(fases.includes('leilao'), marca, fases.join());
  }
});
test('olheiro: o relatório é só de quem pagou, segue com a pessoa e não vai nos dados dos outros', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]); w.passar(1000);
  const m = w.s.m, [c1, c2] = w.s.tecnicos.map(t => m.clubes.find(c => c.id === t.humano)), garoto = m.leilao.find(j => j.selo === 'base'), comum = m.clubes[0].elenco.find(j => j.selo !== 'base');
  c1.fin.caixa = c2.fin.caixa = 1e9;
  const ve = (id, j) => { const v = S.verPara(w.s, id, {}).m; return relatorio(v, [...v.leilao, ...v.clubes.flatMap(c => c.elenco)].find(x => x.id === j.id)); };
  for (const j of [garoto, comum]) {
    assert.deepEqual(w.pedir(1, 'olheiro', j.id), {}); const r = ve(1, j); assert.ok(r.de <= r.ate); assert.equal(r.tipo, j.selo === 'base' ? j.tipo : undefined);
    assert.equal(ve(2, j), null); assert.ok(!JSON.stringify(S.verPara(w.s, 2, {})).includes(`"${j.id}":[${r.de},${r.ate}`));
    const antes = c2.fin.caixa; assert.deepEqual(w.pedir(2, 'olheiro', j.id), {}); assert.ok(c2.fin.caixa < antes && ve(2, j)); assert.deepEqual(ve(1, j), r); // cada um paga o seu
  }
  // Mudou de time, ou a sala foi guardada e aberta: continua com quem pagou.
  const r = ve(1, garoto); m.leilao.splice(m.leilao.indexOf(garoto), 1); c2.elenco.push(garoto); w.s = S.abrirSala(S.guardarSala(w.s)); assert.deepEqual(ve(1, garoto), r);
  // Sala antiga: o relatório estava no jogador. Vai para quem tem o pagamento no extrato; sem registro, fica como era.
  const s = JSON.parse(S.guardarSala(w.s)); for (const t of s.tecnicos) delete t.olhados;
  const js = s.m.clubes.flatMap(c => c.elenco), g = js.find(j => j.id === garoto.id), x = js.find(j => j.id !== garoto.id && j.id !== comum.id); g.visto = [40, 48]; x.visto = [50, 58];
  const f2 = s.m.clubes.find(c => c.id === c2.id).fin; f2.extrato = f2.extrato.filter(e => !e.texto.startsWith('Olheiro'));
  w.s = S.abrirSala(JSON.stringify(s)); assert.equal(ve(1, g).de, 40); assert.equal(ve(2, g), null); assert.equal(ve(2, x).de, 50);
});
test('navegador aberto sem ninguém: segura um prazo só, e o primeiro toque traz a pessoa de volta', () => {
  const w = montar(3), eu = id => w.s.tecnicos.find(t => t.id === id), aqui = id => S.presentes(w.s, w.vistos).includes(id); w.pedir(1, 'comecar');
  for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  const prontos = () => { for (const id of [1, 2]) if (eu(id).resumo?.acaso) w.pedir(id, 'acaso', 0); w.pedir(1, 'pronto', true); w.pedir(2, 'pronto', true); }, time = eu(3).humano;
  assert.equal(w.s.fase, 'janela'); prontos(); assert.equal(w.s.fase, 'janela'); // ainda espera por ele
  w.passar(S.SALA.inicial); assert.equal(w.s.fase, 'jogo'); assert.ok(!aqui(3)); assert.ok(aqui(1) && aqui(2)); // prazo inteiro sem tocar
  const janela = () => { for (let i = 0; i < 60 && w.s.fase !== 'janela'; i++) w.passar(5000); assert.equal(w.s.fase, 'janela'); };
  assert.ok(w.s.viva.robos.length === 0 || w.s.viva.robos.includes(time));
  janela(); assert.ok(aqui(1) && aqui(2)); // só assistir à partida não conta como ausência
  prontos(); assert.equal(w.s.fase, 'jogo'); assert.equal(eu(3).humano, time);
  janela(); assert.deepEqual(w.pedir(3, 'aqui'), {}); assert.ok(aqui(3)); prontos(); assert.equal(w.s.fase, 'janela'); // voltou, e a sala espera
  w.passar(S.SALA.janela); assert.ok(aqui(3)); // tocou neste prazo: não está ausente
});
test('quem abriu a sala pode seguir sem quem está atrasando, e só ele', () => {
  const w = montar(3); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  for (const id of [1, 2]) w.pedir(id, 'pronto', true);
  assert.ok(w.pedir(2, 'naoEsperar', 3).erro); assert.ok(w.pedir(1, 'naoEsperar', 1).erro); assert.ok(w.pedir(1, 'naoEsperar', 9).erro); assert.equal(w.s.fase, 'janela');
  assert.deepEqual(w.pedir(1, 'naoEsperar', 3), {}); assert.equal(w.s.fase, 'jogo');
  const v = S.verPara(w.s, 3, w.vistos); assert.ok(v.tecnicos[2].longe && !v.tecnicos[2].presente); assert.equal(v.m.longe, undefined);
  w.pedir(3, 'aqui'); assert.ok(S.presentes(w.s, w.vistos).includes(3));
});
test('placar de técnicos: qualquer um marca qualquer um ausente ou presente, e o presente vale até para quem foi tirado da lista', () => {
  const w = montar(3); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  const esta = id => S.presentes(w.s, w.vistos).includes(id);
  assert.ok(w.pedir(2, 'ausente', 9).erro); w.pedir(2, 'ausente', 3); assert.ok(!esta(3)); w.pedir(2, 'presente', 3); assert.ok(esta(3));
  delete w.vistos[3]; assert.ok(!esta(3)); assert.deepEqual(w.pedir(2, 'presente', 3), { volta: 3 }); assert.ok(esta(3)); // tirado pelo SQL
  w.pedir(3, 'ausente', 3); assert.ok(!esta(3)); // sair da partida
  for (const id of [1, 2]) w.pedir(id, 'pronto', true); assert.equal(w.s.fase, 'jogo');
});
test('só páginas esquecidas abertas: a liga para até alguém tocar, e volta com tempo no relógio', () => {
  const w = montar(2); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  w.passar(30 * 60e3); const onde = [w.s.fase, w.s.m.rodada, w.s.ate]; assert.equal(w.s.fase, 'janela'); assert.equal(w.s.ate, 0);
  w.passar(8 * 3600e3, [2]); assert.deepEqual([w.s.fase, w.s.m.rodada, w.s.ate], onde); // a noite toda só com a página de um
  w.pedir(2, 'aqui'); assert.equal(w.s.fase, 'janela'); assert.equal(w.s.ate, w.agora + S.SALA.janela);
  w.pedir(1, 'pronto', true); w.pedir(2, 'pronto', true); assert.equal(w.s.fase, 'jogo');
});
test('proposta na sala: precisa responder antes de seguir, e sem resposta o jogador fica', () => {
  const w = montar(2, ['Brasil']); w.pedir(1, 'comecar'); for (const t of w.s.tecnicos) w.pedir(t.id, 'assumir', t.tres[0]);
  for (let k = 0; k < 400 && w.s.fase !== 'janela'; k++) w.passar(5000);
  const t = w.s.tecnicos[0], c = w.s.m.clubes.find(c => c.id === t.humano), j = c.elenco.find(j => j.pos === 'M'), k = w.s.m.clubes.find(x => x.div === 4 && !x.humano), caixa = c.fin.caixa;
  const por = () => { t.passo = 'resumo'; t.resumo = { oferta: { id: j.id, clube: k.id, v: 50000 } }; };
  por(); assert.ok(w.pedir(1, 'seguir').erro && w.pedir(1, 'pronto', true).erro && w.pedir(1, 'oferta', 'outra').erro);
  assert.deepEqual(w.pedir(1, 'oferta', 'aceitar'), {}); assert.ok(w.pedir(1, 'oferta', 'aceitar').erro); assert.equal(c.fin.caixa, caixa + 50000); assert.ok(!c.elenco.includes(j));
  assert.deepEqual(w.pedir(1, 'seguir'), {});
});
