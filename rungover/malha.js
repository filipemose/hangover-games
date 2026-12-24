// Conexão direta entre os jogadores (WebRTC), para a posição dos carros chegar rápido
// e sem gastar a cota do servidor. A sala só serve para as duas pontas se acharem.
//
// Se dois jogadores não conseguem se ligar (algumas redes bloqueiam), um terceiro ligado
// aos dois repassa os pacotes. Quem não consegue se ligar a ninguém usa o canal de apoio,
// pelo servidor e mais devagar, falando com um único jogador que faz a ponte.
//
// Os pacotes podem se perder ou chegar fora de ordem; cada um leva { d: de quem, n: número }.
const SERVIDORES = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const ESPERA = 9000, TENTATIVAS = 4;

export class Malha {
  // ordem(id): ordem de chegada na sala; quem chegou depois é que chama
  constructor(sala, ordem, aoReceber) {
    Object.assign(this, { sala, ordem, aoReceber, pontas: new Map(), n: Date.now(), visto: new Map(), vizinhos: new Map(), fila: {}, ultimos: new Map() });
    this.semDireta = new URLSearchParams(location.search).get('direta') === 'nao';   // para testar o canal de apoio
    this.desde = Date.now();
    sala.aoRecado(m => this.recado(m));
    this.t = setInterval(() => this.cuidar(), 500);
  }
  get eu() { return this.sala.eu; }
  ligados() { return [...this.pontas].filter(([, p]) => p.canal?.readyState === 'open').map(([id]) => id); }

  // ---- abrir e manter as ligações
  cuidar() {
    const ids = this.sala.pessoas().filter(p => !p.eu && p.estado.j).map(p => p.id), agora = Date.now();
    for (const [id, p] of this.pontas) if (!ids.includes(id)) {
      p.sumiu ||= agora;
      if (agora - p.sumiu > 6000) { p.pc?.close(); this.pontas.delete(id); this.vizinhos.delete(id); this.visto.delete(id); this.ultimos.delete(id); }
    } else p.sumiu = 0;
    if (!this.semDireta) for (const id of ids) {
      const p = this.pontas.get(id);
      if (p?.canal?.readyState === 'open') continue;
      const chamo = this.ordem(this.eu) > this.ordem(id) || (this.ordem(this.eu) === this.ordem(id) && this.eu > id);
      if (chamo && (!p || (agora - p.em > ESPERA && p.vez < TENTATIVAS))) this.chamar(id, (p?.vez || 0) + 1);
    }
    this.apoiar(ids);
  }
  nova(id, vez) {
    this.pontas.get(id)?.pc?.close();
    const pc = new RTCPeerConnection({ iceServers: SERVIDORES }), p = { pc, vez, em: Date.now(), canal: null };
    this.pontas.set(id, p);
    p.canal = pc.createDataChannel('r', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 });
    p.canal.onmessage = e => { try { this.chegou(JSON.parse(e.data), id); } catch (x) { console.warn('pacote', x); } };
    p.canal.onopen = () => { p.vez = 0; };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { p.em = 0; p.canal.close(); } };
    return p;
  }
  // espera os endereços para mandar tudo em um recado só
  async descricao(pc) {
    if (pc.iceGatheringState !== 'complete') await new Promise(ok => {
      setTimeout(ok, 1500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok(); });
    });
    return pc.localDescription.sdp;
  }
  async chamar(id, vez) {
    const p = this.nova(id, vez);
    try { await p.pc.setLocalDescription(await p.pc.createOffer()); this.anotar(id, { o: await this.descricao(p.pc), em: p.em }); } catch (e) { console.warn('malha', e); }
  }
  // recados para várias pessoas saem juntos
  anotar(id, x) { this.fila[id] = x; this.tf ||= setTimeout(() => { this.tf = 0; this.sala.recado({ d: this.eu, para: this.fila }); this.fila = {}; }, 250); }
  async recado(m) {
    const x = m.para?.[this.eu], id = m.d; if (!x || typeof id !== 'string' || this.semDireta) return;
    try {
      if (x.o) {
        const p = this.nova(id, 0);
        await p.pc.setRemoteDescription({ type: 'offer', sdp: x.o });
        await p.pc.setLocalDescription(await p.pc.createAnswer());
        this.anotar(id, { r: await this.descricao(p.pc), em: x.em });
      } else if (x.r) {
        const p = this.pontas.get(id);
        if (p?.em === x.em && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription({ type: 'answer', sdp: x.r });
      }
    } catch (e) { console.warn('malha', e); }
  }

  // ---- canal de apoio
  apoiar(ids) {
    const lig = this.ligados(), agora = Date.now();
    if (lig.length || !ids.length) this.desde = agora;
    const so = agora - this.desde > (this.semDireta ? 1500 : 12000);
    if (so !== !!this.isolado) { this.isolado = so; this.sala.publicar({ iso: so || null }); }
    const gente = this.sala.pessoas().filter(p => p.estado.j), presos = gente.filter(p => p.estado.iso);
    const porOrdem = l => l.map(p => p.id).sort((a, b) => this.ordem(a) - this.ordem(b))[0];
    this.ponte = presos.length ? porOrdem(gente.filter(p => !p.estado.iso)) || porOrdem(gente) : null;
    this.presos = presos.map(p => p.id).filter(id => id !== this.ponte);
    const uso = this.ponte && (this.isolado || this.ponte === this.eu);
    if (uso && !this.lado) {
      this.lado = this.sala.apoio(m => { if (Array.isArray(m?.l) && m.de !== this.eu) for (const x of m.l) if (x.d !== this.eu) this.chegou(x, m.de); });
      // com mais gente no apoio, cada um fala menos, para não passar da cota
      const falar = () => {
        if (!this.lado) return;
        const l = [...this.ultimos.values()].filter(x => x.d === this.eu || this.ponte === this.eu);
        if (l.length) this.lado.enviar({ de: this.eu, l }); this.ultimos.clear();
        this.ta = setTimeout(falar, 180 * Math.max(1, this.presos.length));
      };
      falar();
    } else if (!uso && this.lado) { clearTimeout(this.ta); this.sala.apoio(null); this.lado = null; }
  }

  // ---- pacotes
  // Pelo apoio só passa o pacote mais novo de cada um; perguntas e respostas vão à parte.
  guardar(m) { if (this.lado) this.ultimos.set(m.para ? m.d + m.para + (m.q ? 'q' : 'r') : m.d, m); }
  mandar(id, texto) { const c = this.pontas.get(id)?.canal; if (c?.readyState === 'open' && c.bufferedAmount < 60000) c.send(texto); }
  enviar(x) {
    const m = { ...x, d: this.eu, n: ++this.n };
    if (this.n % 8 === 0) m.v = [...this.ligados(), ...(this.lado ? this.ponte === this.eu ? this.presos : [this.ponte] : [])];
    const t = JSON.stringify(m);
    for (const id of this.ligados()) this.mandar(id, t);
    this.guardar(m);
  }
  chegou(m, via) {
    if (typeof m?.d !== 'string' || !Number.isFinite(m.n) || m.d === this.eu) return;
    let v = this.visto.get(m.d); if (!v) this.visto.set(m.d, v = new Set());
    if (v.has(m.n)) return;
    v.add(m.n); if (v.size > 200) v.delete(v.values().next().value);
    if (Array.isArray(m.v)) this.vizinhos.set(m.d, m.v);
    if (!m.para || m.para === this.eu) this.aoReceber(m);
    if (via === m.d) this.repassar(m);
  }
  // Repassa a quem não tem ligação com o autor. Entre os que poderiam repassar, só um faz.
  repassar(m) {
    const dele = this.vizinhos.get(m.d); if (!dele) return;
    const meus = this.ligados(), t = JSON.stringify(m);
    for (const id of meus) if (id !== m.d && !dele.includes(id) && (!m.para || m.para === id)) {
      const seus = this.vizinhos.get(id); if (!seus || seus.includes(m.d)) continue;
      const pontes = seus.filter(c => c === this.eu || dele.includes(c));
      if (pontes.every(c => c >= this.eu)) this.mandar(id, t);
    }
    if (this.lado && this.ponte === this.eu) this.guardar(m);
  }
  fechar() { clearInterval(this.t); clearTimeout(this.ta); clearTimeout(this.tf); this.lado = null; for (const p of this.pontas.values()) p.pc?.close(); this.pontas.clear(); }
}
