// O juiz da sala com amigos. Roda no servidor (api/fut.mjs): os navegadores só pedem, e aqui se decide.
// Sem relógio próprio: cada pedido traz a hora, e a sala anda até ela. Nada aqui espera nem usa a rede.
import * as C from './carreira.js';
import { clubeDe, classificar, completar, criarJogo, divisao, fecharData, nivel, notasDoJogo, proximaData, RODADAS } from './temporada.js';
import { minuto, mudarPostura, trocar, trocarVarias } from './motor.js';
import { criarSorte } from './sorte.js';
import { MEIO, ELENCO, FORMACOES, MINIMO, TROCAS } from './regras.js';

export const SALA = {
  gente: 10, times: 3, escolha: 60e3, inicial: 300e3, janela: 120e3, meia: 30e3, intervalo: 15e3, fim: 6e3, marcar: 60e3,
  ausente: 70e3,   // sem dar sinal por esse tempo, não segura mais a sala
  frente: 15,      // quantos minutos de jogo o navegador recebe adiantado
  marcados: 4, lotes: 24, lote: 9e3, lance: 5e3, martelo: 1800,
  escolher: { 1: 10e3, 2: 8e3, 4: 6e3 }, // para dizer quem bate o pênalti ou quem entra no lugar do machucado, por velocidade
};
export const PONTOS = { campeao: { 1: 10, 2: 7, 3: 5, 4: 4 }, acesso: 2, copa: { 0: 6, 1: 3 }, artilheiro: 1 };

/* ---------- a sala ---------- */
export const novaSala = (codigo, agora) => ({ v: 1, codigo, fase: 'espera', ate: 0, agora, veloz: 1, real: false, paises: ['Brasil', 'Inglaterra'], voltas: 1, ids: 0, tecnicos: [], m: null });
export const guardarSala = s => JSON.stringify({ ...s, m: s.m && JSON.parse(C.salvar(s.m)) });
export function abrirSala(texto) { const s = JSON.parse(texto); if (s.m) { s.m = C.carregar(JSON.stringify(s.m)); C.devolverRelatorios(s.m, vistas(s)); } return s; }

const ver = (s, t) => C.vistaDe(s.m, t);
const clube = (s, t) => t.humano && clubeDe(s.m, t.humano);
const comClube = s => s.tecnicos.filter(t => clube(s, t));
const vistas = s => comClube(s).map(t => ver(s, t));
// Navegador aberto não basta: quem deixou um prazo inteiro passar sem tocar em nada fica longe até o primeiro toque.
const presente = (s, t, vistos) => !t.longe && s.agora - (vistos[t.id] || 0) < SALA.ausente;
export const presentes = (s, vistos) => s.tecnicos.filter(t => presente(s, t, vistos)).map(t => t.id);
const COM_PRAZO = new Set(['escolha', 'janela', 'virada', 'marcar']); // na partida e no leilão, ficar só olhando é normal
const pontuar = (t, n, motivo, ano) => { t.pontos += n; t.feitos.push({ n, motivo, ano }); };
// O dono é quem abriu. Se ele sumir, vale o primeiro que estiver presente.
export const donoDe = (s, vistos) => (s.tecnicos.find(t => presente(s, t, vistos)) || s.tecnicos[0])?.id;

export function entrar(s, nome, senha) {
  nome = String(nome || '').trim().slice(0, 24); if (!nome) return { erro: 'Escreva seu nome' };
  if (s.tecnicos.length >= SALA.gente) return { erro: `A sala já tem ${SALA.gente} técnicos` };
  if (s.tecnicos.some(t => t.tecnico.toLowerCase() === nome.toLowerCase())) return { erro: 'Já tem alguém com esse nome na sala' };
  const t = { ...C.novoTecnico(nome), id: ++s.ids, senha, pronto: false, pontos: 0, feitos: [] };
  s.tecnicos.push(t);
  if (s.m) opcoes(s, t);
  return { id: t.id };
}

/* ---------- escolha do time ---------- */
// Ninguém recebe um time que está na lista de outro, a não ser que já não haja times livres para isso (7 pessoas ou mais).
const naLista = (s, t, id) => s.tecnicos.filter(x => x !== t && x.passo === 'escolha' && x.tres?.includes(id)).length;
// Completa a lista de quem entrou depois, ou de quem perdeu uma opção (aí vem o time de força mais parecida com a perdida).
function opcoes(s, t, perdido) {
  const div = divisao(s.m, 4), livres = div.filter(c => !c.humano), fica = (t.tres || []).filter(id => livres.some(c => c.id === id));
  while (fica.length < SALA.times) {
    const resto = livres.filter(c => !fica.includes(c.id)); if (!resto.length) break;
    const menos = Math.min(...resto.map(c => naLista(s, t, c.id))), bons = resto.filter(c => naLista(s, t, c.id) === menos);
    if (perdido) fica.push(bons.sort((a, b) => Math.abs(nivel(a) - nivel(perdido)) - Math.abs(nivel(b) - nivel(perdido)))[0].id);
    else fica.push(s.m.sorte.um(bons.sort((a, b) => nivel(a) - nivel(b)).slice(0, 10)).id);
  }
  t.tres = fica; t.passo = 'escolha';
}
// No começo da sala: três faixas de força (fracos, médios e fortes entre os sorteados) e cada pessoa recebe um time de cada uma.
function repartir(s) {
  const S = s.m.sorte, n = s.tecnicos.length, vagas = n * SALA.times, forca = (a, b) => nivel(a) - nivel(b);
  const div = divisao(s.m, 4).sort(forca), base = div.slice(0, Math.max(10, vagas)), pessoas = s.tecnicos;
  const usados = vagas <= base.length ? S.embaralhar(base).slice(0, vagas) : [...base, ...S.embaralhar(base).slice(0, vagas - base.length)];
  usados.sort(forca);
  for (const t of pessoas) t.tres = [];
  for (let f = 0; f < SALA.times; f++) {
    const faixa = S.embaralhar(usados.slice(f * n, f * n + n));
    // Com times repetidos, troca de lugar quem receberia o mesmo time duas vezes.
    for (let i = 0; i < n; i++) if (pessoas[i].tres.includes(faixa[i].id)) {
      const k = faixa.findIndex((c, k) => !pessoas[i].tres.includes(c.id) && !pessoas[k].tres.includes(faixa[i].id));
      if (k >= 0) [faixa[i], faixa[k]] = [faixa[k], faixa[i]];
    }
    pessoas.forEach((t, i) => { if (!t.tres.includes(faixa[i].id)) t.tres.push(faixa[i].id); });
  }
  for (const t of pessoas) t.passo = 'escolha';
  for (const t of pessoas) if (t.tres.length < SALA.times) opcoes(s, t);
}
function assumir(s, t, id) {
  if (!t.tres?.includes(id) || clubeDe(s.m, id)?.humano) return 'Esse time já foi escolhido';
  C.escolherTime(ver(s, t), id);
  const c = clube(s, t); t.avisos.push(`Você assumiu o ${c.nome}, da Divisão 4. A diretoria espera algo perto do ${c.esperado}º lugar, mas os 4 últimos fecham as portas.`);
  for (const x of s.tecnicos) if (x !== t && x.passo === 'escolha' && x.tres?.includes(id)) opcoes(s, x, c);
  return null;
}
function comecar(s) {
  s.m = C.novaCarreira('', s.m ? undefined : Math.floor(Math.random() * 2 ** 32), s.paises.length ? s.paises : null, true, s.voltas || 1);
  for (const k of ['tres', 'tecnico', 'avisos', 'titulos', 'passo']) delete s.m[k];
  repartir(s);
  fase(s, 'escolha', SALA.escolha);
}

/* ---------- fases ---------- */
function fase(s, nome, ms) { s.fase = nome; s.ate = s.agora + ms; for (const t of s.tecnicos) { t.pronto = false; t.tocou = false; } }
const todosProntos = (s, vistos) => { const l = s.tecnicos.filter(t => presente(s, t, vistos)); return l.length > 0 && l.every(t => t.pronto); };

// No intervalo só conta quem tem jogo na data: na copa, os eliminados não precisam apertar nada.
const joga = (s, t) => !!t.humano && proximaData(s.m).jogos.some(g => g.a === t.humano || g.b === t.humano);
const segundoTempo = (s, vistos) => s.tecnicos.filter(t => presente(s, t, vistos) && joga(s, t)).every(t => t.pronto);

// Leva a sala até a hora do pedido. vistos: último sinal de cada técnico. Devolve se algo mudou.
export function andar(s, agora, vistos) {
  const parou = agora - Math.max(s.agora, ...Object.values(vistos).filter(v => v < agora));
  // Ninguém na sala: o tempo não passou.
  if (parou > SALA.ausente) adiar(s, parou - 1000);
  const antes = `${s.fase} ${s.ate} ${s.leilao?.passo} ${s.viva?.ordens.length}`;
  s.agora = agora;
  for (let i = 0; i < 400 && passo(s, vistos); i++);
  return antes !== `${s.fase} ${s.ate} ${s.leilao?.passo} ${s.viva?.ordens.length}`;
}
function adiar(s, ms) { if (s.ate) s.ate += ms; if (s.viva) { s.viva.inicio += ms; for (const k in s.viva.prazos) s.viva.prazos[k] += ms; } if (s.leilao) { s.leilao.robo += ms; } }

function passo(s, vistos) {
  const venceu = s.agora >= s.ate;
  if (COM_PRAZO.has(s.fase)) {
    // Só páginas esquecidas abertas: a liga para, em vez de andar sozinha a noite toda, e quem voltar ganha tempo para se achar.
    if (s.parada) { if (!presentes(s, vistos).length) return false; s.parada = false; s.ate = s.agora + SALA.janela; return true; }
    if (venceu) {
      for (const t of s.tecnicos) if (!t.tocou && !t.pronto && presente(s, t, vistos)) t.longe = true;
      if (s.tecnicos.some(t => t.longe) && !presentes(s, vistos).length) { s.parada = true; s.ate = 0; return true; }
    }
  }
  if (s.fase === 'escolha') {
    if (!venceu && s.tecnicos.some(t => t.passo === 'escolha' && !t.longe)) return false;
    for (const t of s.tecnicos) if (t.passo === 'escolha') assumir(s, t, t.tres[0]);
    fase(s, 'janela', SALA.inicial); return true;
  }
  if (s.fase === 'janela') {
    if (!venceu && !todosProntos(s, vistos)) return false;
    for (const t of s.tecnicos) resolver(s, t);
    if (s.leilaoVem) { s.leilaoVem = false; abrirLeilao(s, C.poolMeio(s.m, vistas(s)), false); } else iniciarRodada(s, vistos);
    return true;
  }
  if (s.fase === 'jogo') {
    const v = s.viva, meia = SALA.meia / s.veloz;
    // Todos os que jogam prontos no intervalo: o segundo tempo começa antes.
    if (s.agora >= v.inicio + meia && s.agora < v.inicio + meia + v.intervalo && segundoTempo(s, vistos)) { v.intervalo = s.agora - v.inicio - meia; s.ate = v.inicio + 2 * meia + v.intervalo + SALA.fim; s.tecnicos.forEach(t => { t.pronto = false; }); return true; }
    if (!venceu) { reservas(s); return false; }
    // Pênalti no fim: a rodada espera a escolha.
    const ultimo = Math.max(0, ...perguntas(s, 90).filter(x => x.aberta && x.l.tipo === 'penalti').map(x => x.prazo));
    if (ultimo) { s.ate = ultimo + 2000; return true; }
    fecharRodada(s); return true;
  }
  if (s.fase === 'virada') {
    if (!venceu && !todosProntos(s, vistos)) return false;
    for (const t of s.tecnicos) resolver(s, t);
    abrirLeilao(s, C.poolFim(s.m, vistas(s)), true); return true;
  }
  if (s.fase === 'marcar') {
    if (!venceu && !todosProntos(s, vistos)) return false;
    baterLeilao(s); return true;
  }
  if (s.fase === 'leilao') return tiqueLeilao(s);
  return false;
}

// O que a pessoa deixou sem responder até o prazo.
function resolver(s, t) {
  const v = ver(s, t);
  if (t.passo === 'escolha') assumir(s, t, t.tres[0]);
  if (t.resumo?.acaso) { C.resolverAcaso(v, t.resumo.acaso, t.resumo.acaso.opcoes.length - 1); t.resumo.acaso = null; }
  if (t.resumo?.oferta) t.resumo.oferta = null; // sem resposta, o jogador fica
  if (t.fimAno?.proposta?.ofertas.length) t.proposta = t.fimAno.proposta;
  if (t.proposta) { if (t.proposta.tipo === 'demitido') { ofertasLivres(s, t); aceitar(s, t, t.proposta.ofertas[0]); } else t.proposta = null; }
  t.resumo = null; t.fimAno = null; t.avisos = []; t.passo = 'escritorio';
}
// Dois demitidos podem receber o mesmo clube: quem já tem técnico sai da lista e entra outro da mesma divisão.
function ofertasLivres(s, t) {
  const P = t.proposta; if (!P) return;
  P.div ||= clubeDe(s.m, P.ofertas[0])?.div || 4;
  const n = P.ofertas.length, livre = id => { const c = clubeDe(s.m, id); return c && !c.humano; };
  P.ofertas = P.ofertas.filter(livre);
  if (P.tipo !== 'demitido') { if (!P.ofertas.length) t.proposta = null; return; }
  for (const c of divisao(s.m, P.div).filter(c => !c.humano && !P.ofertas.includes(c.id)).sort((a, b) => nivel(a) - nivel(b))) if (P.ofertas.length < Math.max(1, n)) P.ofertas.push(c.id);
}
function aceitar(s, t, id) {
  if (!t.proposta?.ofertas.includes(id)) return 'Esse convite não vale mais';
  if (clubeDe(s.m, id).humano) { ofertasLivres(s, t); return 'Outro técnico assumiu esse time antes'; }
  C.assumir(ver(s, t), id); t.proposta = null; t.avisos = [];
  return null;
}
// Entra em campo sempre com o mínimo por posição, mesmo que a pessoa tenha sumido.
function socorrer(s, t) {
  const v = ver(s, t), c = clube(s, t); C.arrumarTatica(c);
  for (let i = 0; i < 12 && C.conferirTime(c).trava; i++) {
    const pos = Object.keys(MINIMO).find(p => c.elenco.filter(j => j.pos === p).length < MINIMO[p]);
    const op = s.m.leilao.filter(j => (!pos || j.pos === pos) && !C.motivoCompra(v, j, null)).sort((a, b) => b.forca - a.forca)[0];
    if (!op || c.elenco.length >= ELENCO.max) { completar(s.m, c); break; } // elenco cheio: completar troca alguém da posição que mais sobra
    C.comprar(v, op.id);
  }
  C.arrumarTatica(c);
}

/* ---------- rodada ---------- */
function iniciarRodada(s, vistos) {
  const m = s.m;
  for (const t of comClube(s)) socorrer(s, t);
  s.viva = { inicio: s.agora, intervalo: SALA.intervalo, semente: m.sorte.inteiro(1, 2 ** 31), ordens: [], robos: s.tecnicos.filter(t => !presente(s, t, vistos)).map(t => t.humano) };
  fase(s, 'jogo', 2 * SALA.meia / s.veloz + SALA.intervalo + SALA.fim);
}
export function minutoDe(s, agora = s.agora) {
  const v = s.viva, meia = SALA.meia / s.veloz, x = agora - v.inicio;
  return x < meia + v.intervalo ? Math.min(45, Math.floor(x / meia * 45)) : Math.min(90, 45 + Math.floor((x - meia - v.intervalo) / meia * 45));
}
// Troca a velocidade, também com a bola rolando: o minuto fica onde está e só o que falta muda de ritmo. O intervalo dura o mesmo.
function acelerar(s, veloz) {
  const antes = SALA.meia / s.veloz, meia = SALA.meia / veloz, v = s.viva, velha = s.veloz; s.veloz = veloz;
  if (s.fase !== 'jogo') return;
  s.veloz = velha; for (const q of perguntas(s, minutoDe(s))) (v.prazos ||= {})[q.chave] = q.prazo; s.veloz = veloz; // quem já está escolhendo não perde nem ganha tempo
  const x = s.agora - v.inicio, y = x - antes - v.intervalo;
  const passou = x < antes ? x * meia / antes : y < 0 ? x - antes + meia : y < antes ? meia + v.intervalo + y * meia / antes : 2 * meia + v.intervalo + y - antes;
  v.inicio = s.agora - Math.ceil(passou); s.ate = v.inicio + 2 * meia + v.intervalo + SALA.fim;
}
// A rodada não fica guardada: ela é refeita da semente e das ordens, sempre igual.
export function jogos(s, ate, so = null) {
  const m = s.m, data = proximaData(m), v = s.viva;
  const feitos = data.jogos.map((g, i) => {
    if (so && !so.has(g.a) && !so.has(g.b)) return null;
    const p = criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), data.copa, criarSorte(v.semente + i * 7919)), ordens = v.ordens.filter(o => o.clube === g.a || o.clube === g.b);
    p.lados.forEach((l, k) => { if (v.robos.includes(k ? g.b : g.a)) l.robo = true; l.escolhas = Object.fromEntries(ordens.filter(o => o.tipo === 'penalti' && o.clube === (k ? g.b : g.a)).map(o => [o.k, o.id])); });
    p.refeita = true;
    for (let n = 0; ; n++) {
      for (const o of ordens) if (o.min === n) ordem(p, o.clube === g.a ? 0 : 1, o);
      if (n >= ate) break;
      minuto(p);
    }
    return { ...g, p };
  }).filter(Boolean);
  return { data, feitos };
}
// penalti e fica não mexem no time: a primeira já entrou em escolhas, a segunda só diz que a pessoa respondeu.
function ordem(p, lado, o) { if (o.tipo === 'penalti' || o.tipo === 'fica') return null; p.lados[lado].robo = false; return o.tipo === 'postura' ? (mudarPostura(p, lado, o.v), null) : o.tipo === 'trocas' ? trocarVarias(p, lado, o.l) : trocar(p, lado, o.sai, o.entra); }

function mandar(s, t, o) {
  const min = minutoDe(s); if (min >= 90) return 'O jogo acabou';
  const { feitos } = jogos(s, min, new Set([t.humano])), g = feitos.find(g => g.a === t.humano || g.b === t.humano); if (!g) return 'Seu time não joga agora';
  const e = ordem(g.p, g.a === t.humano ? 0 : 1, o); if (e) return e;
  s.viva.ordens.push({ ...o, min, clube: t.humano });
  return null;
}

/* ---------- as janelas do meio do jogo: quem bate o pênalti e quem entra no lugar do machucado ---------- */
// A hora em que o minuto k aparece na tela.
const hora = (s, k) => { const v = s.viva, meia = SALA.meia / s.veloz; return v.inicio + meia * k / 45 + (k > 45 ? v.intervalo : 0); };
const saiu = (o, id) => (o.tipo === 'troca' || o.tipo === 'fica' ? o.sai === id : o.tipo === 'trocas' && o.l.some(x => x[0] === id));
// Uma pergunta para cada pênalti a favor e cada lesão nos times de pessoas. aberta: ainda dá para responder.
function perguntasDe(s, g) {
  return g.p.lances.flatMap(l => {
    const lado = g.p.lados[l.lado], clube = l.lado ? g.b : g.a, k = l.minuto; if (lado.robo || !(l.tipo === 'lesao' || l.podem)) return [];
    const chave = `${clube} ${l.tipo} ${k} ${l.id}`, prazo = s.viva.prazos?.[chave] ?? hora(s, k) + SALA.escolher[s.veloz];
    const feita = s.viva.ordens.some(o => o.clube === clube && (l.tipo === 'penalti' ? o.tipo === 'penalti' && o.k === k : saiu(o, l.id) && o.min >= k));
    return [{ l, g, lado, clube, chave, prazo, feita, aberta: !feita && prazo > s.agora }];
  });
}
const perguntas = (s, ate) => { const so = new Set(comClube(s).map(t => t.humano)); return so.size ? jogos(s, ate, so).feitos.flatMap(g => perguntasDe(s, g)) : []; };
// Acabou o tempo de escolher: entra o melhor reserva da posição. Sem reserva, troca ou parada, o machucado fica.
function reservas(s) {
  const min = minutoDe(s); if (min >= 90) return;
  for (const { l, lado, clube, feita, aberta } of perguntas(s, min)) if (l.tipo === 'lesao' && !feita && !aberta) {
    const c = lado.campo.find(c => c.j.id === l.id), r = c && lado.banco.filter(j => j.pos === c.j.pos && !j.lesao).sort((a, b) => b.forca - a.forca)[0];
    if (!r || mandar(s, { humano: clube }, { tipo: 'troca', sai: l.id, entra: r.id })) s.viva.ordens.push({ tipo: 'fica', sai: l.id, min, clube });
  }
}

function fecharRodada(s) {
  const m = s.m, { data, feitos } = jogos(s, 90), cs = comClube(s), jogou = t => feitos.find(g => g.a === t.humano || g.b === t.humano);
  const reviu = fecharData(m, data, feitos);
  for (const t of cs) {
    const v = ver(s, t), g = jogou(t), c = clube(s, t); if (data.copa && !g) continue;
    const caixa = C.fecharCaixa(v, data, g); C.prepararTime(c);
    const R = { a: g.a, b: g.b, gols: g.p.lados.map(l => l.gols), penaltis: g.p.penaltis || null, cobrancas: g.p.cobrancas, copa: data.copa, ...caixa, notas: notasDoJogo(g.p), pos: classificar(divisao(m, c.div)).indexOf(c) + 1 };
    if (data.copa) { R.passou = g.passou === c.id; R.titulo = R.passou && m.copas[g.copa].vivos.length === 1; if (R.titulo) pontuar(t, PONTOS.copa[g.copa], g.copa ? 'Copa das Divisões 3 e 4' : 'Copa das Divisões 1 e 2', m.ano); }
    else {
      if (reviu) R.mudou = c.elenco.filter(j => j.mudou).map(j => ({ nome: j.nome, d: j.mudou, forca: j.forca })).sort((a, b) => b.d - a.d);
      R.acaso = proximaData(m) ? C.acaso(v) : null; t.proposta = C.avaliar(v); if (!R.acaso && !t.proposta && proximaData(m)) R.oferta = C.proposta(v);
    }
    // A virada pode vir logo a seguir e fechar um dos dois clubes: a tela do resultado ainda precisa do nome e das cores.
    R.times = [g.a, g.b].map(id => { const { nome, cores, pais } = clubeDe(m, id); return { id, nome, cores, pais }; });
    t.resumo = R; t.passo = 'resumo';
  }
  s.placar = { copa: data.copa, rodada: data.rodada, jogos: feitos.map(g => [g.a, g.b, ...g.p.lados.map(l => l.gols), g.p.penaltis || 0]) };
  s.viva = null; proxima(s);
}
// Decide o que vem depois de uma data: outra data, o leilão do meio ou a virada do ano.
function proxima(s) {
  const m = s.m;
  for (let d; (d = proximaData(m)) && d.copa && !d.jogos.some(g => clubeDe(m, g.a).humano || clubeDe(m, g.b).humano);) fecharData(m, d, d.jogos.map(g => { const p = criarJogo(m, clubeDe(m, g.a), clubeDe(m, g.b), true); while (minuto(p)); return { ...g, p }; }));
  if (m.rodada === MEIO && m.meio !== m.ano) { m.meio = m.ano; s.leilaoVem = true; }
  if (proximaData(m)) fase(s, 'janela', SALA.janela); else virada(s);
}
function virada(s) {
  const m = s.m, cs = comClube(s), fins = C.encerrarAnos(m, vistas(s));
  cs.forEach((t, i) => {
    const F = fins[i]; t.fimAno = F; t.proposta = null; if (t.passo !== 'resumo' || !clube(s, t)) { t.passo = 'fim'; t.resumo = null; }
    if (F.pos === 1) pontuar(t, PONTOS.campeao[F.div], `Campeão da Divisão ${F.div}`, F.ano); else if (F.subiu) pontuar(t, PONTOS.acesso, `Acesso à Divisão ${F.div - 1}`, F.ano);
    for (const a of F.artilheiros) if (a.meu) pontuar(t, PONTOS.artilheiro, `Artilheiro da ${C.NOME_DISPUTA[a.k]}`, F.ano);
  });
  fase(s, 'virada', SALA.janela);
}

/* ---------- leilão ao vivo ---------- */
function abrirLeilao(s, pool, fim) {
  s.m.pool = pool; s.m.fimPool = fim; s.leilao = { fim, passo: 0, marcas: {}, fila: [], lote: null, robo: 0 };
  fase(s, 'marcar', SALA.marcar);
}
function baterLeilao(s) {
  const L = s.leilao, votos = new Map(); for (const l of Object.values(L.marcas)) for (const id of l) votos.set(id, (votos.get(id) || 0) + 1);
  L.fila = s.m.pool.filter(j => votos.has(j.id)).sort((a, b) => votos.get(b.id) - votos.get(a.id) || b.forca - a.forca).slice(0, SALA.lotes).map(j => j.id);
  if (!L.fila.length) for (const t of s.tecnicos) t.avisos.push('Ninguém marcou jogador, então o leilão passou direto.');
  fase(s, 'leilao', 0); proximoLote(s);
}
function proximoLote(s) {
  const L = s.leilao, m = s.m, id = L.fila.shift(); L.passo++;
  if (id === undefined) return fecharLeilao(s);
  const j = m.pool.find(j => j.id === id); m.pool = m.pool.filter(x => x !== j);
  const l = C.abrirLote(m, j); L.lote = { ...l, vendido: false }; s.ate += SALA.lote; L.robo = s.ate - SALA.lote + m.sorte.inteiro(900, 2500);
}
// Os prazos contam a partir do prazo anterior, e não da hora do pedido: assim o leilão é igual com um ou com cem pedidos.
function tiqueLeilao(s) {
  const L = s.leilao, l = L.lote, m = s.m;
  if (l.vendido) { if (s.agora < s.ate) return false; proximoLote(s); return true; }
  if (L.robo < s.ate && s.agora >= L.robo) {
    const hora = L.robo; L.robo += m.sorte.inteiro(700, 2700); L.passo++;
    if (C.lanceRobo(m, l)) s.ate = Math.max(s.ate, hora + SALA.lance); else L.robo = Infinity;
    return true;
  }
  if (s.agora < s.ate) return false;
  C.baterMartelo(m, l); l.vendido = true; s.ate += SALA.martelo; L.passo++;
  return true;
}
function lance(s, t, id, valor) {
  const L = s.leilao, l = L?.lote; if (s.fase !== 'leilao' || !l || l.vendido || l.j.id !== id) return 'Esse lote já fechou';
  if (valor !== C.proximoLance(l)) return 'Alguém deu lance antes';
  const e = C.meuLance(ver(s, t), l); if (e) return e;
  L.passo++; s.ate = Math.max(s.ate, s.agora + SALA.lance); L.robo = s.agora + s.m.sorte.inteiro(700, 2700);
  return null;
}
function fecharLeilao(s) {
  const m = s.m, { fim } = s.leilao;
  C.fecharLeilao(m, m.pool, fim); m.pool = null; m.fimPool = false; s.leilao = null; s.ate = 0;
  if (fim) C.comecarAno(m);
  fase(s, 'janela', fim ? SALA.inicial : SALA.janela);
}

/* ---------- pedidos ---------- */
const inteiro = v => (Number.isSafeInteger(v) ? v : NaN);
// Jogador tem número; os do Hangover têm um código em texto (hangover.js).
const idJogador = v => (typeof v === 'string' && /^(hangover-.{1,40}|f-\d{1,3}-\d{1,2})$/.test(v) ? v : inteiro(v));
const meu = (s, t, id) => clube(s, t)?.elenco.find(j => j.id === id);
const doClube = f => (s, t, ...a) => { const c = clube(s, t); return c ? f(s, t, c, ...a) : 'Você está sem time'; };
const mercado = f => doClube((s, t, c, ...a) => { if (s.fase !== 'janela') return 'O mercado está fechado agora'; const antes = c.elenco.map(j => j.id).join(), e = f(s, t, c, ...a); if (antes !== c.elenco.map(j => j.id).join()) C.prepararTime(c); else C.arrumarTatica(c); return e; });
const tatica = f => doClube((s, t, c, ...a) => (s.fase === 'jogo' ? 'A bola está rolando' : f(s, t, c, ...a)));
const jogador = (s, id) => { for (const c of s.m.clubes) { const j = c.elenco.find(j => j.id === id); if (j) return j; } return [...s.m.leilao, ...(s.m.pool || [])].find(j => j.id === id) || C.deLonge(s.m).find(j => j.id === id); };

const TROCA = new Set(['escolha', 'janela', 'virada']); // fora daí a bola ou o leilão está em andamento, e o clube não troca de mão
const PEDIDOS = {
  pronto(s, t, sim) {
    if (sim && t.passo === 'escolha') return 'Escolha um time primeiro';
    if (sim && (t.resumo?.acaso || (t.resumo?.oferta && !t.resumo.oferta.fim) || [t.proposta, t.fimAno?.proposta].some(p => p?.tipo === 'demitido'))) return 'Falta responder uma coisa antes';
    t.pronto = !!sim; return null;
  },
  assumir: (s, t, id) => (t.passo !== 'escolha' ? 'Você já tem um time' : TROCA.has(s.fase) ? assumir(s, t, inteiro(id)) : 'Espere a rodada acabar'),
  comprar: mercado((s, t, c, id) => C.comprar(ver(s, t), idJogador(id))),
  vender: mercado((s, t, c, id, entra) => (meu(s, t, id) ? C.vender(ver(s, t), id, entra == null ? undefined : idJogador(entra)) : 'Jogador indisponível')),
  emprestar: mercado((s, t, c, v) => (v > 0 && Number.isFinite(v) ? C.emprestar(c, v) : 'Valor errado')),
  quitar: mercado((s, t, c, v) => (v > 0 && Number.isFinite(v) ? C.quitar(c, v) : 'Valor errado')),
  ampliar: mercado((s, t, c) => C.ampliar(c)),
  patrocinar: mercado((s, t, c, k) => C.patrocinar(ver(s, t), String(k))),
  ares: mercado((s, t) => { if (t.passo !== 'escritorio') return 'Termine o que está na tela antes'; const e = C.procurarAres(ver(s, t)); if (!e) t.pronto = false; return e; }),
  multa: mercado((s, t) => C.aceitarMulta(ver(s, t))),
  melhorar: mercado((s, t, c, k) => C.melhorar(c, String(k))),
  olheiro: mercado((s, t, c, id) => { const j = jogador(s, idJogador(id)); return j ? C.olheiro(ver(s, t), j) : 'Jogador indisponível'; }),
  aVenda: mercado((s, t, c, id) => { const j = meu(s, t, id); if (!j) return 'Jogador indisponível'; if (!j.aVenda) { const e = C.motivoVenda(c, j) || C.avisoVenda(s.m, j) || C.avisoLeilao(j); if (e) return e; } j.aVenda = !j.aVenda; return null; }),
  renovar: doClube((s, t, c, id, n) => {
    if (s.fase !== 'janela' && s.fase !== 'virada') return 'Agora não dá para renovar';
    const j = meu(s, t, id); if (!j) return 'Jogador indisponível';
    if (![1, 2, 3].includes(n) || j.contrato + n > 5) return 'O contrato pode ter até 5 anos';
    return C.renovar(ver(s, t), id, n);
  }),
  convencer: doClube((s, t, c, id) => {
    if (s.fase !== 'janela' && s.fase !== 'virada') return 'Agora não dá para conversar com ele';
    const j = meu(s, t, id); return j ? C.convencer(j, s.m) : 'Jogador indisponível';
  }),
  melhores: tatica((s, t, c) => { const x = C.escalarMelhores(c); return x && { aviso: x }; }),
  auto: tatica((s, t, c, sim) => { c.tatica.auto = !!sim; C.prepararTime(c); return null; }),
  formacao: tatica((s, t, c, f) => (FORMACOES.includes(f) ? C.mudarFormacao(c, f) : 'Formação errada')),
  papel: tatica((s, t, c, k, id) => { if (!['capitao', 'falta', 'penalti'].includes(k) || !c.tatica.titulares.includes(id)) return 'Escolha um titular'; c.tatica[k] = id; return null; }),
  titular: tatica((s, t, c, sai, entra) => (c.tatica.titulares.includes(sai) && !c.tatica.titulares.includes(entra) && meu(s, t, entra) ? C.trocarTitular(c, sai, entra) : 'Troca errada')),
  postura: doClube((s, t, c, v) => { if (!['defensiva', 'normal', 'ofensiva'].includes(v)) return 'Postura errada'; if (s.fase === 'jogo') return mandar(s, t, { tipo: 'postura', v }); c.tatica.postura = v; return null; }),
  trocar: doClube((s, t, c, sai, entra) => (s.fase === 'jogo' ? mandar(s, t, { tipo: 'troca', sai: idJogador(sai), entra: idJogador(entra) }) : 'O jogo não está rolando')),
  // Mudar a formação no meio do jogo: várias trocas numa parada só.
  trocas: doClube((s, t, c, l) => {
    if (s.fase !== 'jogo') return 'O jogo não está rolando';
    if (!Array.isArray(l) || l.length > TROCAS.total || l.some(x => !Array.isArray(x) || x.length !== 2)) return 'Troca errada';
    return mandar(s, t, { tipo: 'trocas', l: l.map(x => x.map(idJogador)) });
  }),
  penalti: doClube((s, t, c, k, id) => {
    const x = s.fase === 'jogo' && perguntas(s, minutoDe(s)).find(x => x.clube === t.humano && x.l.tipo === 'penalti' && x.l.minuto === k);
    if (!x?.aberta) return 'A cobrança já foi'; if (!x.l.podem.includes(id)) return 'Esse jogador não estava em campo';
    s.viva.ordens.push({ tipo: 'penalti', k, id, min: minutoDe(s), clube: t.humano }); return null;
  }),
  fica: doClube((s, t, c, id) => {
    const x = s.fase === 'jogo' && perguntas(s, minutoDe(s)).find(x => x.clube === t.humano && x.l.tipo === 'lesao' && x.l.id === id && !x.feita); if (!x) return 'Isso já passou';
    s.viva.ordens.push({ tipo: 'fica', sai: id, min: minutoDe(s), clube: t.humano }); return null;
  }),
  acaso: doClube((s, t, c, i) => { const a = t.resumo?.acaso; if (!a?.opcoes[i]) return 'Isso já passou'; C.resolverAcaso(ver(s, t), a, i); t.resumo.acaso = null; return null; }),
  oferta: mercado((s, t, c, r) => {
    const P = t.resumo?.oferta; if (!P || P.fim) return 'Isso já passou'; if (!['aceitar', 'recusar', 'pedir'].includes(r)) return 'Resposta errada';
    t.resumo.oferta = C.responderProposta(ver(s, t), P, r); return null;
  }),
  seguir(s, t) {
    if (t.passo === 'resumo') { if (t.resumo?.acaso || (t.resumo?.oferta && !t.resumo.oferta.fim)) return 'Falta responder'; t.resumo = null; if (t.fimAno) { t.passo = 'fim'; return null; } t.passo = t.proposta ? 'proposta' : 'escritorio'; ofertasLivres(s, t); if (!t.proposta && t.passo === 'proposta') t.passo = 'escritorio'; }
    else if (t.passo === 'fim') { t.proposta = t.fimAno?.proposta?.ofertas.length ? t.fimAno.proposta : null; t.fimAno && (t.fimAno.proposta = null); ofertasLivres(s, t); t.passo = t.proposta ? 'proposta' : 'contratos'; }
    return null;
  },
  aceitar(s, t, id) { if (!TROCA.has(s.fase)) return 'Espere a rodada acabar'; const e = aceitar(s, t, inteiro(id)); if (!e) t.passo = s.fase === 'virada' ? 'contratos' : 'escritorio'; return e; },
  recusar(s, t) { if (!t.proposta || t.proposta.tipo === 'demitido') return 'Escolha um dos times'; t.proposta = null; t.passo = s.fase === 'virada' ? 'contratos' : 'escritorio'; return null; },
  aqui: () => null, // só o toque, contado em pedir
  limparAvisos(s, t) { t.avisos = []; return null; },
  marcar(s, t, id) {
    if (s.fase !== 'marcar') return 'A escolha dos jogadores já fechou';
    if (!s.m.pool.some(j => j.id === id)) return 'Jogador indisponível';
    const l = (s.leilao.marcas[t.id] ||= []), i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else if (l.length >= SALA.marcados) return `Dá para marcar até ${SALA.marcados}`; else l.push(id);
    return null;
  },
  lance: (s, t, id, valor) => lance(s, t, id, valor),
};
// Entre amigos, qualquer um marca qualquer um. `volta`: api/fut.mjs devolve a pessoa à lista de presença, mesmo que ela tenha sido tirada no banco.
const DE_TODOS = {
  ausente(s, x) { x.longe = true; return null; },
  presente(s, x, vistos) { x.longe = false; x.tocou = true; vistos[x.id] = s.agora; return { volta: x.id }; },
};
const DO_DONO = {
  naoEsperar(s, id, eu) {
    const x = s.tecnicos.find(x => x.id === id); if (!x || id === eu) return 'Escolha outra pessoa';
    if (!s.m) return 'A liga ainda não começou'; x.longe = true; return null;
  },
  veloz(s, v) { if (![1, 2, 4].includes(v)) return 'Velocidade errada'; acelerar(s, v); return null; },
  paises(s, l) { if (s.fase !== 'espera') return 'A liga já começou'; if (!Array.isArray(l) || l.some(p => !C.PAISES.includes(p))) return 'País errado'; s.paises = [...new Set(l)]; return null; },
  voltas(s, v) { if (s.fase !== 'espera') return 'A liga já começou'; if (![1, 2].includes(v)) return 'Duração errada'; s.voltas = v; return null; },
  reais(s) { if (s.fase !== 'espera') return 'A liga já começou'; s.real = true; return null; }, // o código já foi conferido em api/fut.mjs
  comecar(s) { if (s.fase !== 'espera') return 'A liga já começou'; comecar(s); return null; },
};
// Devolve { erro } ou { aviso } quando há o que dizer.
export function pedir(s, idTecnico, acao, args, vistos) {
  const t = s.tecnicos.find(t => t.id === idTecnico); if (!t) return { erro: 'Você não está nesta sala' };
  if (!Array.isArray(args)) args = [];
  let r; t.longe = false; t.tocou = true;
  if (Object.hasOwn(DO_DONO, acao)) r = donoDe(s, vistos) === t.id ? DO_DONO[acao](s, args[0], t.id) : 'Só quem abriu a sala muda isso';
  else if (Object.hasOwn(DE_TODOS, acao)) { const x = s.tecnicos.find(x => x.id === args[0]); r = !s.m ? 'A liga ainda não começou' : x ? DE_TODOS[acao](s, x, vistos) : 'Essa pessoa não está na sala'; }
  else if (!Object.hasOwn(PEDIDOS, acao)) r = 'Pedido desconhecido';
  else if (!s.m) r = 'A liga ainda não começou';
  else r = PEDIDOS[acao](s, t, ...args);
  andar(s, s.agora, vistos);
  return typeof r === 'string' ? { erro: r } : r || {};
}

/* ---------- o que cada um vê ---------- */
// O limite do jogador só o olheiro diz, e só em faixa.
const semSegredo = o => JSON.parse(JSON.stringify(o, function (k, v) { return (k === 'teto' || k === 'tipo' || k === 'pico') && this.pos && this.forca ? undefined : v; }));
// Os jogadores fora das divisões, uma vez por temporada para cada navegador (ação `longe` em api/fut.mjs). Os times vão à parte, para a lista ficar leve.
export function empacotarLonge(m) {
  const { chave, l } = C.listaLonge(m), times = [...new Set(l.map(j => j.longe))];
  return { chave, times, l: l.map(j => [times.indexOf(j.longe), +j.id.split('-')[2], ...C.CAMPOS_LONGE.map(k => j[k] ?? 0)]) };
}
export function verPara(s, idTecnico, vistos) {
  const t = s.tecnicos.find(t => t.id === idTecnico), dono = donoDe(s, vistos), m = s.m;
  const saida = {
    codigo: s.codigo, fase: s.fase, ate: s.ate, agora: s.agora, veloz: s.veloz, real: !!s.real, paises: s.paises, voltas: s.voltas || 1, eu: idTecnico, dono, placar: s.placar, leilaoVem: !!s.leilaoVem, tocou: !!t.tocou,
    tecnicos: s.tecnicos.map(x => ({ id: x.id, nome: x.tecnico, clube: x.humano || null, pronto: x.pronto, presente: presente(s, x, vistos), longe: !!x.longe, pontos: x.pontos, feitos: x.feitos })),
  };
  if (!m) return saida;
  const { senha, pronto, pontos, feitos, id, longe, tocou, ...pessoal } = t;
  saida.m = semSegredo({ ...m, ...pessoal, sorte: 0, usados: [], placares: [], pararam: [], fora: undefined });
  if (m.longe) saida.m.longe = C.longeParaVer(m); // sem a semente, que diria até onde cada um pode chegar
  for (const c of saida.m.clubes) if (c.humano && c.id !== t.humano) { delete c.tatica; delete c.fin; delete c.hall; for (const j of c.elenco) { delete j.pago; delete j.sal; delete j.salAntes; } }
  if (s.fase === 'jogo') saida.jogo = verJogo(s, t);
  if (s.leilao) { const { marcas, fila, lote, fim, passo } = s.leilao; saida.leilao = { fim, passo, marcas: marcas[t.id] || [], falta: fila.length, lote: lote && { j: semSegredo(lote.j), atual: lote.atual, minimo: lote.minimo, dono: lote.dono, vendido: lote.vendido } }; }
  return saida;
}
// Pênalti com a escolha aberta: ninguém recebe o resultado antes. Os outros só ficam sabendo que há um pênalti.
function lancesPara(s, g, clube, meu) {
  const abertas = new Map(perguntasDe(s, g).filter(x => x.aberta).map(x => [x.l, x])), some = l => l.de === 'penalti' && [...abertas.keys()].some(a => a.tipo === 'penalti' && a.minuto === l.minuto && a.lado === l.lado);
  // No intervalo, a troca de um amigo só aparece para o adversário quando a bola volta a rolar.
  const segredo = l => l.tipo === 'troca' && l.minuto === 45 && (l.lado ? g.b : g.a) !== clube && !g.p.lados[l.lado].robo && s.agora < hora(s, 45) + s.viva.intervalo;
  return g.p.lances.filter(l => !some(l) && !segredo(l) && (meu || l.tipo === 'gol' || (l.tipo === 'penalti' && abertas.has(l)))).map(l => {
    const { podem, ...r } = l, x = abertas.get(l); if (!x || (l.tipo === 'lesao' && x.clube !== clube)) return r;
    return { ...r, prazo: x.prazo, ...(x.clube === clube && podem && { podem }) };
  });
}
// Só um pedaço adiantado: ninguém descobre o fim do jogo olhando a rede.
// Os 11 que começaram e o capitão: com os lances, a tela remonta o campo do adversário.
const comecou = l => ({ ids: [...l.campo, ...l.sairam].filter(c => c.entrou === 0).map(c => c.j.id), capitao: l.capitao });
export function verJogo(s, t) {
  const min = minutoDe(s), meia = SALA.meia / s.veloz, ate = min < 45 || s.agora < s.viva.inicio + meia + s.viva.intervalo ? Math.min(45, min + SALA.frente) : Math.min(90, min + SALA.frente);
  const { data, feitos } = jogos(s, ate);
  return {
    inicio: s.viva.inicio, meia, intervalo: s.viva.intervalo, ate, copa: data.copa, rodada: data.rodada,
    jogos: feitos.map(g => { const meu = g.a === t.humano || g.b === t.humano, lances = lancesPara(s, g, t.humano, meu); return { a: g.a, b: g.b, div: g.div, copa: g.copa, meu, lances, posturas: meu ? g.p.lados.map((l, k) => ((k ? g.b : g.a) === t.humano ? l.postura : null)) : undefined, rival: meu ? comecou(g.p.lados[g.a === t.humano ? 1 : 0]) : undefined, nota: meu ? { esperado: g.p.esperado, dia: g.p.dia } : undefined }; }),
  };
}
