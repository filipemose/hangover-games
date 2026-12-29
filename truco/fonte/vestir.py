# Transforma um modelo do Tripo (.glb) num personagem que se mexe: tira as pernas, dá ossos à cabeça, à boca,
# à testa e aos braços, fecha a mão, conserta a textura e grava bichos/NOME.bin e NOME.webp, com a ficha em bichos.json.
# Uso: python3 truco/fonte/vestir.py NOME modelo.glb   (pede numpy, scipy, pillow, node e o pacote meshoptimizer; veja MESHOPT)
import json, os, struct, subprocess, sys, tempfile
import numpy as np, scipy.sparse as sp
from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt
from scipy.spatial import cKDTree
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); v = lambda *a: np.array(a, float); nz = lambda a: a / np.linalg.norm(a)
OSSOS = 11      # 0 corpo, 1 cabeça, 2 queixo, 3-5 braço esquerdo (braço, antebraço, mão), 6-8 direito, 9 e 10 testa
TRIS = 34000

# Medidas de cada um, no espaço do modelo: em pé, frente em +z, a esquerda dele em +x.
FICHA = {
 'caramelo': dict(nome='Caramelo', escala=1.33, pescoco=v(0, .735, -.025), S=v(.14, .655, -.045), E=v(.226, .532, -.041), W=v(.306, .44, .025), F=v(.392, .355, .035),
    corta=lambda c: ((c[..., 1] < .33).all(1) & (np.abs(c[..., 0]) < .2).all(1)) | ((c[..., 2] < -.108).all(1) & (c[..., 1] < .47).all(1)) | ((c[..., 0] > .1) & (c[..., 1] < .42) & (c[..., 2] < -.05) & (c[..., 0] < .23)).all(1),
    cabeca=lambda x, y, z: y > .732, braco=lambda ax, y, z: (((y >= .58) & (ax > .128)) | ((y < .58) & (ax > .142))) & (y > .33),
    labio=lambda x, z: np.interp(z, [.05, .07, .16, .2], [.789, .785, .768, .768]) + 1.6 * x ** 2, boca_z=.05, queixo=.725, dobra=(.045, .045),
    olho=(.0585, .893, .031, .0315), olho_z=.03, testa=(.062, .944, .03, .019), dedos=dict(k=.074, z=.012, giro=1.5),
    palp='#b9713f', eixo=[.066, .075], ling=[0, .053, .19], ombro=[-.02, -.041, -.017], sobe=1.05),
 'capivara': dict(nome='Capivara', escala=1.28, pescoco=v(0, .67, -.04), S=v(.19, .585, -.06), E=v(.275, .47, -.05), W=v(.348, .385, .01), F=v(.405, .29, .05),
    corta=lambda c: ((c[..., 1] < .262) & (np.abs(c[..., 0]) < .24)).all(1),
    cabeca=lambda x, y, z: y > np.interp(z, [-.15, -.05, 0, .05, .1, .2], [.70, .685, .668, .645, .625, .60]), braco=lambda ax, y, z: (ax > np.interp(y, [.37, .38, .46, .47], [.23, .212, .208, .185])) & (y > .25),
    labio=lambda x, z: np.where((np.abs(x) < .024) & (z > .185), .670, .688), boca_z=.06, queixo=.61, dobra=(.06, .07),
    olho=(.0835, .829, .02, .0145), olho_z=.03, testa=(.085, .858, .028, .014), dedos=dict(k=.074, z=.012, giro=1.5),
    palp='#a56c3c', eixo=[.026, .102], ling=[0, .003, .25], ombro=[.038, -.044, -.016], sobe=.85, queda=.6),
 'onca': dict(nome='Onça', escala=1.42, pescoco=v(0, .775, .15), S=v(.155, .70, .13), E=v(.265, .565, .16), W=v(.35, .45, .21), F=v(.395, .36, .22),
    corta=lambda c: ((c[..., 1] < .372) & (np.abs(c[..., 0]) < .25)).all(1),
    cabeca=lambda x, y, z: y > np.interp(z, [.09, .1, .15, .2, .23, .26], [.82, .812, .79, .768, .758, .74]), braco=lambda ax, y, z: (ax > np.interp(y, [.5, .56, .7], [.165, .155, .135])) & (y > .29),
    labio=lambda x, z: .821 + 6 * x ** 2, boca_z=.19, queixo=.762, dobra=(.2, .07),
    olho=(.054, .928, .027, .0205), olho_z=.2, testa=(.055, .957, .028, .013), dedos=dict(k=.074, z=.012, giro=1.5),
    palp='#cf9a5c', eixo=[.085, .071], ling=[0, .067, .2], ombro=[.015, -.041, -.018], sobe=.9),
}

def ler(arq):
    b = open(arq, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bi = b[28 + n:]; p = j['meshes'][0]['primitives'][0]
    def ac(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
        return np.frombuffer(bi, t, a['count'] * k, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).copy()
    a = p['attributes']; m = j['materials'][p.get('material', 0)]['pbrMetallicRoughness']['baseColorTexture']['index']; bv = j['bufferViews'][j['images'][j['textures'][m].get('source', 0)]['bufferView']]; o = bv.get('byteOffset', 0)
    tmp = tempfile.NamedTemporaryFile(delete=False); tmp.write(bi[o:o + bv['byteLength']]); tmp.close()
    return ac(a['POSITION']).astype(float), ac(a['NORMAL']).astype(float), ac(a['TEXCOORD_0']), ac(p['indices']).reshape(-1, 3).astype(int), Image.open(tmp.name).convert('RGB')

def posicoes(P, U, I, S):                 # que ponto do modelo cada texel cobre
    pos = np.full((S, S, 3), np.nan); uv = U * S - .5
    for t in I:
        a = uv[t]; lo = np.maximum(np.floor(a.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(a.max(0)).astype(int) + 2, S)
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); v0 = a[1] - a[0]; v1 = a[2] - a[0]; den = v0[0] * v1[1] - v0[1] * v1[0]
        if abs(den) < 1e-9 or X.size == 0: continue
        qx = X - a[0, 0]; qy = Y - a[0, 1]; l1 = (qx * v1[1] - qy * v1[0]) / den; l2 = (v0[0] * qy - v0[1] * qx) / den; k = (l1 > -.35) & (l2 > -.35) & (l1 + l2 < 1.35)
        p = P[t]; pos[Y[k], X[k]] = p[0] + l1[k][:, None] * (p[1] - p[0]) + l2[k][:, None] * (p[2] - p[0])
    return pos

def conserta_caramelo(f, im, pos):        # cinza, azul e amarelo que vazaram para a cabeça e os braços
    S = len(im); ok = ~np.isnan(pos[:, :, 0]); q = pos[ok]; c = im[ok]; mx = c.max(1); sat = (mx - c.min(1)) / np.maximum(mx, .01); X, Y, Z = q.T; aX = np.abs(X)
    cabeca = (Y > .735) | ((Y > .712) & (Z > .05)); braco = (aX > .17) & (Y < .56) & (Y > .33) | ((aX > .25) & (Y > .33) & (Y < .6))
    olho = ((aX - .061) / .034) ** 2 + ((Y - .893) / .032) ** 2 < 1; nariz = (Z > .165) & (Y > .80) & (Y < .86) & (aX < .045) & (mx < .36)
    azul = c[:, 2] > c[:, 0] + .03; amar = (c[:, 1] > .62 * c[:, 0]) & (c[:, 2] < .35 * c[:, 0]) & (c[:, 0] > .4) & (sat > .7); cinza = (sat < .3) & (mx > .2); verde = c[:, 1] > c[:, 0]
    m = np.zeros((S, S), bool); m[ok] = (cabeca & ~(olho & (Z > .03)) & ~nariz | braco) & (azul | amar | cinza | verde)
    ruim = binary_dilation(m, iterations=5)[ok] & (cabeca | braco) & ~(olho & (Z > .03)) & ~nariz
    bom = (cabeca | braco) & ~ruim & ~(olho & (Z > .02)) & (mx > np.where(cabeca, .55, .33)) & (Y < .93); b = np.flatnonzero(bom)[::7]; _, ix = cKDTree(q[b]).query(q[ruim], k=24)
    n = c.copy(); n[ruim] = np.median(c[b][ix], 1); li = f['labio'](X, Z); n[ruim & (np.abs(Y - li) < .014) & (Z > .05) & (Z < .165) & cabeca] = [.36, .12, .12]
    boca = cabeca & (np.abs(Y - li) < .022) & (Z > .05) & (Z < .158) & (aX < .075) & ((mx < .5) | (sat < .33) | ruim); n[boca & (Y >= li)] = [.33, .1, .1]; n[boca & (Y < li)] = [.72, .3, .34]
    for l in (1, -1): n[(np.hypot(X - (.0545 * l + .005), Y - .9005) < .0042) & (Z > .03)] = [1, 1, 1]; n[(np.hypot(X - (.0545 * l - .005), Y - .886) < .0019) & (Z > .03)] = [.8, .75, .7]
    im[ok] = n; return im
def conserta_capivara(f, im, pos):       # cinza das sombras, vermelho no focinho e laranja fora da laranja
    S = len(im); ok = ~np.isnan(pos[:, :, 0]); q = pos[ok]; c = im[ok]; n = c.copy(); mx = c.max(1); sat = (mx - c.min(1)) / np.maximum(mx, .01); X, Y, Z = q.T; aX = np.abs(X)
    cab = f['cabeca'](X, Y, Z); braco = (aX > .25) & (Y < np.interp(aX, [.25, .315], [.42, .5])); pele = cab | braco; olho = ((aX - .0835) / .024) ** 2 + ((Y - .829) / .017) ** 2 < 1
    fruta = (Y > .901) & (np.hypot(X, Z - .012) < .058); boca = cab & (aX < .07) & (Z > .13) & (Y > .652) & (Y < .702); dente = boca & (aX < .024) & (mx > .5) & (sat > .1) & (Y > .684)
    larga = lambda m, i: (lambda M: binary_dilation(M, iterations=i)[ok])(_mapa(m, ok, S)); verm = c[:, 0] > 1.75 * c[:, 1]; lar = (c[:, 0] > .75) & (sat > .62); cinza = sat < .24
    def troca(ruim, bom): b = np.flatnonzero(bom & ~ruim)[::7]; _, ix = cKDTree(q[b]).query(q[ruim], k=24); n[ruim] = np.median(c[b][ix], 1)
    nariz = cab & (Z > .1) & (Y > .74) & (aX < .06); r = larga(pele & ~fruta & ~olho & ~boca & ((cinza & ~(nariz & (mx < .5))) | verm | lar), 5) & pele & ~fruta & ~olho & ~boca; troca(r, pele & ~fruta & ~olho & ~boca & (sat > .3) & ~verm & ~lar)
    r = larga(nariz & (Y > .785) & (c[:, 0] > 1.25 * c[:, 1]) & (c[:, 2] > .9 * c[:, 1]), 6) & nariz & (Y > .78) & (Y < .84); troca(r, nariz & (sat > .12) & (c[:, 2] < .88 * c[:, 1]))
    r = fruta & ~(lar | (c[:, 1] > c[:, 0])); r &= Y > .9; troca(r, fruta & lar) if r.any() else None
    li = f['labio'](X, Z); d = boca & ~dente & (cinza | verm | (mx < .35)); n[d & (Y >= li)] = [.3, .1, .1]; n[d & (Y < li)] = [.62, .27, .3]
    camisa = ~pele & (Y > .27); M = _mapa(camisa & cinza & (mx > .3), ok, S); r = binary_dilation(binary_opening(M, iterations=6), iterations=9)[ok] & camisa; troca(r, camisa & (sat > .5)) if r.any() else None
    im[ok] = n; return im
def conserta_onca(f, im, pos):           # cinza das sombras na cabeça, nas mãos e na manga; azul no pescoço
    S = len(im); ok = ~np.isnan(pos[:, :, 0]); q = pos[ok]; c = im[ok]; n = c.copy(); mx = c.max(1); sat = (mx - c.min(1)) / np.maximum(mx, .01); X, Y, Z = q.T; aX = np.abs(X)
    pele = (Y > np.interp(Z, [.09, .1, .15, .2, .23, .24], [.82, .812, .785, .757, .735, .72])) & (aX < .14) | (aX > .31) & (Y < .5) & ~((c[:, 2] > c[:, 0] + .02) & (Y > .42)); rosto = (Z > .25) & (Y > .80) & (Y < .95) & (aX < .08)
    def troca(ruim, bom): b = np.flatnonzero(bom & ~ruim)[::7]; _, ix = cKDTree(q[b]).query(q[ruim], k=24); n[ruim] = np.median(c[b][ix], 1)
    cinza = (sat < .16) & (mx > .3) & (mx < .7); azul = c[:, 2] > c[:, 0] + .01; larga = lambda m, a, d: binary_dilation(binary_opening(_mapa(m, ok, S), iterations=a), iterations=d)[ok]
    r = larga(pele & ~rosto & (cinza | azul), 3, 8) & pele & ~rosto; troca(r, pele & ~rosto & (sat > .2) & (mx > .45) & ~azul)
    jeans = ~pele & (Y > .38) & ((aX > .07) | (Z < .15)); r = larga(jeans & cinza, 5, 8) & jeans; troca(r, jeans & (sat > .35) & azul); im[ok] = n; return im
def _mapa(m, ok, S): M = np.zeros((S, S), bool); M[ok] = m; return M
CONSERTA = {'caramelo': conserta_caramelo, 'capivara': conserta_capivara, 'onca': conserta_onca}

def vestir(nome, arq, saida=f'{AQUI}/../bichos'):
    f = FICHA[nome]; P, N, U, I, img = ler(arq); s = f['escala']; R = lambda p: (np.asarray(p, float) - f['pescoco']) * s + [0, 1.1, 0]
    I = I[~f['corta'](P[I])]; u, inv = np.unique(np.round(P, 6), axis=0, return_inverse=True); inv = inv.ravel(); x, y, z = u.T; ax = np.abs(x); nu = len(u)
    ny = np.zeros(nu); np.add.at(ny, inv, N[:, 1]); T = inv[I]; e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (nu, nu)).tocsr(); A.data[:] = 1
    g = np.asarray(A.sum(1)).ravel(); D = sp.diags(1 / np.maximum(g, 1)) @ A; so = g == 0
    def suaviza(w, n):
        for _ in range(n): w2 = .5 * w + .5 * (D @ w); w2[so] = w[so]; w = w2
        return w
    # ---- pesos: cada ponto segue um osso, com a passagem suavizada
    S, E, W, F = (f[k] for k in 'SEWF'); cab = f['cabeca'](x, y, z); arm = ~cab & f['braco'](ax, y, z); lab = np.zeros((nu, OSSOS)); lab[:, 0] = 1
    for k, l in ((3, 1), (6, -1)):
        m = v(l, 1, 1); a = arm & (x * l > 0); eb = (u - E * m) @ nz(nz((E - S) * m) + nz((W - E) * m)); wb = (u - W * m) @ nz(nz((W - E) * m) + nz((F - W) * m))
        lab[a] = 0; lab[a & (eb < 0), k] = 1; lab[a & (eb >= 0) & (wb < 0), k + 1] = 1; lab[a & (eb >= 0) & (wb >= 0), k + 2] = 1
    lab[cab] = 0; lab[cab, 1] = 1; w = suaviza(lab, 26)
    li = f['labio'](x, z); baixo = np.where(np.abs(y - li) < .007, ny > 0, y < li) & (z > f['boca_z']) & (y > f['queixo']) & cab; z0, dz = f['dobra']   # na fresta da boca, quem olha para cima é o queixo
    j = suaviza(baixo * np.clip((z - z0) / dz, 0, 1), 8) * (y > f['queixo'] - .01); w[:, 2] = w[:, 1] * j; w[:, 1] -= w[:, 2]
    tx, ty, rx, ry = f['testa']
    for b, l in ((9, 1), (10, -1)): q = np.exp(-((x - l * tx) / rx) ** 2 - ((y - ty) / ry) ** 2) * (z > .02); w[:, b] = w[:, 1] * q; w[:, 1] -= w[:, b]
    # ---- mão fechada: o que passa de k (logo depois da ponta do polegar) enrola para a palma
    Pn = R(u); d = f['dedos']
    def base(dd, p): ey = -nz(dd); ez = nz(p - (p @ ey) * ey); return np.stack([np.cross(ey, ez), ey, ez], 1)
    for l in (1, -1):
        m = v(l, 1, 1); M = base((F - W) * m, v(-.7, -.7, 0) * m); a = w[:, 5 if l > 0 else 8] > .3; h = (Pn[a] - R(W * m)) @ M; K = d['k']; q = np.clip(-h[:, 1] - K, 0, None); r = .075 / d['giro']; an = np.minimum(q / r, 1.1 * d['giro']); alem = q - an * r; zz = h[:, 2] - d['z']
        print('mão', h.min(0).round(3), h.max(0).round(3)); c = q > 0; y1 = -K - r * np.sin(an) + zz * np.sin(an) - alem * np.cos(an); z1 = d['z'] + r * (1 - np.cos(an)) + zz * np.cos(an) + alem * np.sin(an); h[c, 1] = y1[c]; h[c, 2] = z1[c]; Pn[a] = h @ M.T + R(W * m)
    fn = np.cross(Pn[T[:, 1]] - Pn[T[:, 0]], Pn[T[:, 2]] - Pn[T[:, 0]]); Nn = np.zeros((nu, 3))
    for k in range(3): np.add.at(Nn, T[:, k], fn)
    Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12
    # ---- pálpebras: cópia da pele em volta do olho, um fio para fora
    cx, cy, rx, ry = f['olho']; Pl, Nl, El = [], [], []
    for l in (1, -1): ex = (x * l - cx) / rx; ey = (y - cy) / ry; t = T[((ex ** 2 + ey ** 2 < 2) & (z > f['olho_z']))[T].all(1)].ravel(); Pl.append(Pn[t] + Nn[t] * .0016); Nl.append(Nn[t]); El.append(np.stack([ex[t], ey[t], np.full(len(t), l)], 1))
    Pl, Nl, El = map(np.concatenate, (Pl, Nl, El)); trava = ((ax - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 2.2
    # ---- textura
    if nome in CONSERTA:
        im = np.asarray(img.resize((2048, 2048), Image.LANCZOS)).astype(float) / 255; pos = posicoes(P, U, I, 2048); im = CONSERTA[nome](f, im, pos); _, (iy, ix) = distance_transform_edt(np.isnan(pos[:, :, 0]), return_indices=True); img = Image.fromarray((im[iy, ix] * 255).clip(0, 255).astype('u1'))
    img.resize((2048, 2048), Image.LANCZOS).save(f'{saida}/{nome}.webp', quality=84, method=6)
    # ---- menos triângulos e gravação: posição e uv em 16 bits, o resto em 8
    top = np.argsort(-w, 1)[:, :4]; wt = np.take_along_axis(w, top, 1); wt /= wt.sum(1, keepdims=True); at = np.c_[Nn[inv], U, w[inv]].astype('f4')
    with tempfile.TemporaryDirectory() as t:
        Pn[inv].astype('f4').tofile(t + '/p'); at.tofile(t + '/a'); I.astype('u4').tofile(t + '/i'); trava[inv].astype('u1').tofile(t + '/t'); subprocess.run(['node', f'{AQUI}/simplificar.mjs', t, str(at.shape[1]), str(TRIS)], check=True); I2 = np.fromfile(t + '/s', 'u4')
    us, I2 = np.unique(I2, return_inverse=True); P2, N2, U2, J2, W2 = Pn[inv][us], Nn[inv][us], U[us], top[inv][us], np.round(wt[inv][us] * 255).astype(int); W2[:, 0] += 255 - W2.sum(1); assert len(us) < 65536
    todos = np.r_[P2, Pl]; mn = todos.min(0); esc = float((todos.max(0) - mn).max()); q16 = lambda a: np.round((a - mn) / esc * 65535).astype('<u2'); n8 = lambda a: np.c_[np.round(a * 127), np.zeros(len(a))].astype('i1'); bin_ = b''
    for a in (q16(P2), np.round(np.clip(U2, 0, 1) * 65535).astype('<u2'), n8(N2), J2.astype('u1'), W2.astype('u1'), I2.astype('<u2'), q16(Pl), np.round(El[:, :2] * 16000).astype('<i2'), n8(np.c_[Nl])): bin_ += a.tobytes(); bin_ += b'\0' * (-len(bin_) & 3)
    open(f'{saida}/{nome}.bin', 'wb').write(bin_); arq = f'{saida}/bichos.json'; m = json.load(open(arq))
    m[nome] = dict(nome=f['nome'], pele=[len(P2), len(I2), len(Pl), *mn.round(5).tolist(), round(esc, 6)], juntas=[R(k).round(4).tolist() for k in (S, E, W, F)], palp=f['palp'], eixo=f['eixo'], ling=f['ling'], ombro=f['ombro'], sobe=f['sobe'], queda=f.get('queda', 1)); json.dump(m, open(arq, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(nome, len(I), '->', len(I2) // 3, 'triângulos,', len(P2), 'pontos,', len(bin_) // 1024, 'KB; juntas', [R(k).round(3).tolist() for k in (S, E, W, F)])
if __name__ == '__main__': vestir(*sys.argv[1:4])
