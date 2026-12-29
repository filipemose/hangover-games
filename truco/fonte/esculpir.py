# Esculpe os bichos com funções de distância e grava bichos.bin + bichos.json.
# pip install numpy scikit-image fast-simplification · python3 fonte/esculpir.py [nome ...]
import sys, json, os, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
AQUI = os.path.dirname(os.path.abspath(__file__))
v = lambda *a: np.array(a, float)
def cor(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
n = lambda p: np.linalg.norm(p, axis=-1)
def rot(p, ax=0, ay=0, az=0):          # gira o objeto (graus), devolve pontos no espaço dele
    for a, i, j in ((ax, 1, 2), (ay, 2, 0), (az, 0, 1)):
        if a: t = np.radians(a); c, s = np.cos(t), np.sin(t); q = p.copy(); q[:, i] = c * p[:, i] + s * p[:, j]; q[:, j] = -s * p[:, i] + c * p[:, j]; p = q
    return p
def elip(p, c, r, g=(0, 0, 0)):
    q = rot(p - v(*c), *g); r = v(*r); a = n(q / r); return a * (a - 1) / np.maximum(n(q / r**2), 1e-9)
def caps(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a, b = v(*a), v(*b); d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); return n(p - a - t[:, None] * d) - (ra + (rb - ra) * t)
def caixa(p, c, b, r, g=(0, 0, 0)):
    q = np.abs(rot(p - v(*c), *g)) - v(*b) + r; return n(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r
def toro(p, c, R, r, g=(0, 0, 0), ach=1):
    q = rot(p - v(*c), *g); return np.hypot(np.hypot(q[:, 0], q[:, 2]) - R, q[:, 1] / ach) - r
def cone(p, c, r0, r1, h, a, g=(0, 0, 0)):      # tronco de cone em y, arredondado
    q = rot(p - v(*c), *g); t = np.clip(q[:, 1] / h * .5 + .5, 0, 1); w = np.stack([np.hypot(q[:, 0], q[:, 2]) - (r0 + (r1 - r0) * t) + a, np.abs(q[:, 1]) - h + a], 1); return n(np.maximum(w, 0)) + np.minimum(w.max(1), 0) - a
def mir(p): q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return q
class Forma:
    def __init__(s, p): s.p, s.m, s.D, s.C = p, mir(p), np.full(len(p), 9.), np.zeros((len(p), 3))
    def cor(s, c): return cor(c) if isinstance(c, str) else c
    def add(s, d, c, k=.02):
        h = np.clip(.5 + .5 * (s.D - d) / k, 0, 1); s.D = s.D + (d - s.D) * h - k * h * (1 - h); hc = suave(.25, .75, h)[:, None]; s.C = s.C + (s.cor(c) - s.C) * hc; return s
    def sub(s, d, k=.01, c=None):
        h = np.clip(.5 - .5 * (s.D + d) / k, 0, 1); s.D = s.D + (-d - s.D) * h + k * h * (1 - h)
        if c is not None: s.C = s.C + (s.cor(c) - s.C) * suave(.1, .6, h)[:, None]
        return s
    def pinta(s, m, c): s.C = s.C + (s.cor(c) - s.C) * np.clip(m, 0, 1)[:, None]; return s
    def mancha(s, c, r, tinta, borda=.012): return s.pinta(suave(borda, -borda, elip(s.m, c, r)), tinta)
def ruido(p, f):                         # ruído de valor, para a pelagem não ficar chapada
    q = p * f; i = np.floor(q).astype(int); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for k in range(8):
        o = v(k & 1, k >> 1 & 1, k >> 2 & 1).astype(int); w = np.prod(np.where(o, u, 1 - u), 1); j = i + o; r = r + w * (np.sin(j @ v(127.1, 311.7, 74.7)) * 43758.5453 % 1)
    return r
# ---- os bichos. Olham para +z; y para cima. Cabeça com origem no pescoço; tronco com origem no quadril.
# O Caramelo segue a imagem do Filipe (fonte/caramelo.png): 1 pixel = .00145, centro em x 364, queixo em y 232.
PX = .00145
def rosto_caramelo(f):
    P, L, E, N = '#c17a3a', '#e3bd92', '#8d5128', '#2b1c18'
    f.add(elip(f.p, (0, .195, -.005), (.124, .142, .135)), P); f.add(elip(f.m, (.068, .15, .028), (.066, .078, .078)), P, .04); f.add(caps(f.p, (0, .07, -.03), (0, -.045, -.045), .08, .082), P, .05)
    f.add(elip(f.p, (0, .112, .1), (.076, .066, .1)), L, .04); f.add(elip(f.m, (.03, .118, .165), (.036, .034, .042)), L, .02); f.add(elip(f.p, (0, .175, .13), (.03, .045, .06)), L, .035); f.add(elip(f.p, (0, .063, .122), (.054, .03, .064)), L, .025)
    for x, g in ((.006, -8), (-.016, 22)): f.add(cone(f.p, (x, .338, .02), .02, .002, .017, .002, (28, 0, g)), P, .02)
    f.sub(elip(f.m, (.07, .212, .118), (.036, .036, .03)), .016)
    f.add(elip(f.p, (0, .14, .207), (.038, .029, .025)), N, .008); f.sub(elip(f.m, (.016, .136, .23), (.008, .006, .01)), .004)
    f.add(caps(f.m, (.088, .3, -.015), (.15, .322, .0), .028, .026), E, .03); f.add(elip(f.m, (.176, .255, .022), (.034, .078, .02), (4, 0, 14)), E, .028); f.sub(elip(f.m, (.118, .272, .02), (.02, .038, .012), (0, 0, -20)), .015, '#5d3020')
    f.pinta(.4 * ruido(rot(f.p, 0, 0, 0) * v(1, .3, 1), 130) * (f.p[:, 2] < .1), E)
def boca_y(x, a, b, x0): return a + (b - a) * suave(x0, .082, np.abs(x))
def cabeca_caramelo(f):
    rosto_caramelo(f); x, y, z = f.p.T; w = np.stack([y - boca_y(x, .086, .113, .042), .062 - z, np.abs(x) - .086, .02 - y], 1); f.sub(w.max(1) * .8, .005, '#5a1c1c')
def queixo_caramelo(f):
    rosto_caramelo(f); x, y, z = f.p.T; w = np.stack([y - boca_y(x, .068, .109, .024), .062 - z, np.abs(x) - .085, .0 - y], 1).max(1) * .8; f.D = np.maximum(f.D, w); f.pinta(suave(-.0065, -.002, w), '#3f1512'); f.sub(elip(f.p, (0, .084, .112), (.044, .024, .058)), .006, '#5a1c1c'); f.pinta(suave(.003, -.003, elip(f.p, (0, .086, .112), (.047, .027, .061))), '#5a1c1c')
def cabeca_capivara(f):
    P, L, E = '#8f5f3a', '#a97a50', '#4a2f20'
    f.add(caixa(f.p, (0, .17, .0), (.105, .115, .13), .075), P); f.add(caixa(f.p, (0, .125, .135), (.082, .075, .1), .058), P, .06); f.add(elip(f.m, (.04, .1, .2), (.045, .045, .035)), L, .03)
    f.add(caps(f.p, (0, .05, -.03), (0, -.06, -.03), .1, .112), P, .06); f.pinta(suave(.17, .235, f.p[:, 2]) * suave(.11, .16, f.p[:, 1]), E)
    f.sub(elip(f.m, (.03, .165, .236), (.011, .009, .014), (0, 0, 25)), .008, '#1c1210'); f.sub(elip(f.m, (.084, .2, .105), (.03, .026, .028)), .02)
    f.add(elip(f.m, (.082, .285, -.05), (.032, .036, .018), (0, 25, -25)), E, .014); f.sub(elip(f.m, (.086, .287, -.034), (.018, .022, .012), (0, 25, -25)), .01, '#2c1a14')
    f.add(caixa(f.m, (.0125, .062, .213), (.0115, .024, .007), .005), '#f3e7c8', .003)
    f.pinta(.35 * ruido(f.p * v(1, .35, .6), 90), E)
    f.add(elip(f.p, (0, .328, .0), (.05, .046, .05)), '#f08a1d', .004); f.pinta(suave(.012, .004, n(f.p - v(0, .374, 0))), '#3f6d2a'); f.add(elip(f.p, (.026, .378, 0), (.024, .005, .011), (0, 0, 20)), '#4f8f33', .004)
def queixo_capivara(f): f.add(caixa(f.p, (0, .055, .115), (.062, .024, .088), .022), '#a97a50'); f.pinta(suave(.07, .078, f.p[:, 1]), '#5a1c1c')
def cabeca_tucano(f):
    P, B, A = '#1b1c26', '#fbf3dc', '#f58a12'
    f.add(elip(f.p, (0, .18, -.01), (.118, .125, .125)), P); f.add(caps(f.p, (0, .1, -.02), (0, -.06, -.03), .088, .11), P, .05); f.pinta(suave(.185, .15, f.p[:, 1] + .35 * np.abs(f.p[:, 0])) * suave(-.02, .04, f.p[:, 2]), B); f.pinta(suave(.02, -.005, f.p[:, 1]) * suave(-.02, .04, f.p[:, 2]), '#d8352b')
    z = f.p[:, 2]; q = f.p.copy(); q[:, 1] += np.clip(z - .1, 0, 1) ** 2 * .95
    bico = elip(q, (0, .178, .16), (.043, .068, .235)); bico = np.maximum(bico, -(q[:, 1] - .138)); bico = np.maximum(bico, .085 - z)
    c = np.outer(suave(.31, .335, z), cor('#17171c')); base = cor(A) + np.outer(suave(.19, .235, q[:, 1]), cor('#ffd21f') - cor(A)); base = base + np.outer(suave(.11, .095, z), cor('#17171c') - cor('#ffd21f')); f.add(bico, np.clip(base * (1 - suave(.31, .335, z))[:, None] + c, 0, 1), .006)
    f.add(elip(f.m, (.078, .21, .058), (.044, .046, .036), (0, 42, 0)), '#2f8fe0', .012); f.sub(elip(f.m, (.09, .212, .085), (.026, .026, .022)), .01)
    for i, (y, zz) in enumerate(((.3, -.05), (.29, -.085), (.265, -.115))): f.add(caps(f.p, (0, y - .02, zz + .02), (0, y + .03, zz - .035), .016, .005), P, .012)
def queixo_tucano(f):
    z = f.p[:, 2]; q = f.p.copy(); q[:, 1] += np.clip(z - .1, 0, 1) ** 2 * .95
    d = elip(q, (0, .14, .15), (.036, .04, .2)); d = np.maximum(d, q[:, 1] - .134); d = np.maximum(d, .085 - z); f.add(d, '#e8710c'); f.pinta(suave(.28, .3, z), '#17171c'); f.pinta(suave(.128, .132, q[:, 1]) * .8, '#7a1f14')
def cabeca_jacare(f):
    P, L, E = '#4f8f3a', '#c9d58a', '#2f5f2a'
    f.add(elip(f.p, (0, .15, -.02), (.12, .1, .13)), P); f.add(caixa(f.p, (0, .125, .15), (.072, .036, .17), .034), P, .06); f.add(elip(f.p, (0, .135, .29), (.062, .036, .048)), P, .03); f.add(caps(f.p, (0, .08, -.04), (0, -.06, -.04), .1, .112), P, .05)
    f.pinta(suave(.1, .06, f.p[:, 1]) * suave(-.03, .05, f.p[:, 2]), L); f.pinta(suave(.112, .098, f.p[:, 1]) * suave(.05, .09, f.p[:, 2]), L)
    f.add(elip(f.m, (.06, .232, .03), (.045, .046, .046)), P, .03); f.sub(elip(f.m, (.063, .237, .062), (.03, .029, .028)), .012); f.add(elip(f.m, (.03, .168, .305), (.019, .014, .019)), P, .012); f.sub(elip(f.m, (.033, .178, .312), (.008, .008, .007)), .005, '#16240f')
    for z in np.arange(.06, .34, .034): f.add(cone(f.m, (.064 - max(0, z - .27) * .5, .083, z), .001, .0085, .014, .001), '#fffbe8', .002)
    f.pinta(.55 * suave(.6, .75, ruido(f.p, 48)) * suave(.12, .15, f.p[:, 1]), E)
    for z, y in ((-.05, .245), (-.09, .235), (-.125, .205), (-.145, .165), (-.15, .12)): f.add(cone(f.m, (.03, y, z), .02, .003, .02, .003, (-25, 0, -12)), E, .012)
    # boné virado para trás
    c = np.maximum(elip(f.p, (0, .185, -.045), (.118, .105, .118)), -(f.p[:, 1] - .222 + .25 * (f.p[:, 2] + .04))); c = np.maximum(c, f.p[:, 2] - .01); f.add(c, '#d92f2f', .004); f.add(caixa(f.p, (0, .215, -.17), (.07, .007, .055), .006, (18, 0, 0)), '#b32222', .012)
def queixo_jacare(f):
    f.add(caixa(f.p, (0, .062, .14), (.064, .02, .165), .018), '#c9d58a'); f.pinta(suave(.072, .08, f.p[:, 1]), '#7a2a2a')
    for z in np.arange(.08, .3, .034): f.add(cone(f.m, (.05, .088, z), .007, .001, .011, .001), '#fffbe8', .002)
def cabeca_onca(f):
    P, L, N = '#e9a53a', '#fff0d2', '#2b1a14'
    f.add(elip(f.p, (0, .17, 0), (.143, .13, .135)), P); f.add(elip(f.m, (.078, .115, .035), (.068, .062, .07)), P, .04); f.add(elip(f.p, (0, .135, .1), (.064, .052, .068)), P, .04); f.add(elip(f.m, (.031, .108, .139), (.042, .036, .038)), L, .018); f.add(caps(f.p, (0, .06, -.02), (0, -.06, -.02), .092, .108), P, .05)
    f.mancha((.05, .235, .115), (.026, .018, .04), L); f.mancha((.1, .1, .07), (.03, .035, .05), L, .02); f.sub(elip(f.m, (.06, .185, .112), (.034, .032, .03)), .018)
    # rosetas: anéis em pontos espalhados pela cabeça
    g = np.random.default_rng(4); k = 0; pts = []
    while len(pts) < 34 and k < 4000:
        k += 1; q = g.normal(size=3); q = q / np.linalg.norm(q) * v(.143, .13, .135) + v(0, .17, 0); q[0] = abs(q[0])
        if q[2] > .085 and q[1] < .235 or q[1] < .07 or q[0] < .014 or any(np.linalg.norm(q - o) < .05 for o in pts): continue
        pts.append(q)
    for q in pts:
        r = n(f.m - q); a = np.arctan2(f.m[:, 1] - q[1], f.m[:, 0] - q[0] + f.m[:, 2] - q[2]); f.pinta(suave(.0055, .002, np.abs(r - .0145)) * suave(-.75, -.4, np.sin(3 * a + q[1] * 90)), N); f.pinta(.5 * suave(.013, .008, r), '#b06a1f')
    for x, y, z in ((.05, .1, .17), (.058, .113, .162), (.045, .118, .172)): f.pinta(suave(.0045, .002, n(f.m - v(x, y, z))), N)
    f.add(elip(f.p, (0, .148, .168), (.024, .016, .015)), '#d9707a', .008); f.sub(caps(f.p, (0, .135, .185), (0, .09, .18), .0025), .007, N)
    f.add(elip(f.m, (.108, .282, -.02), (.042, .043, .02), (0, 15, -25)), N, .016); f.sub(elip(f.m, (.108, .284, -.002), (.026, .028, .014), (0, 15, -25)), .012, '#f3cfa8')
def queixo_onca(f): f.add(caps(f.p, (0, .078, .03), (0, .07, .122), .046, .031), '#fff0d2'); f.sub(caixa(f.p, (0, .125, .1), (.1, .042, .14), .005), .008, '#5a1c1c')
def cabeca_boto(f):
    P, L = '#f08aa2', '#ffc2cc'
    f.add(elip(f.p, (0, .165, -.01), (.132, .12, .135)), P); f.add(elip(f.p, (0, .195, .062), (.1, .07, .085)), P, .05); f.add(elip(f.m, (.075, .115, .03), (.06, .055, .07)), P, .04); f.add(caps(f.p, (0, .06, -.02), (0, -.06, -.02), .1, .112), P, .05); z = f.p[:, 2]
    f.add(elip(f.p, (0, .13, .19), (.05, .027, .13)), P, .035); f.pinta(suave(.128, .1, f.p[:, 1]), L); f.sub(elip(f.m, (.092, .172, .086), (.026, .025, .026)), .014); f.pinta(.25 * suave(.45, .7, ruido(f.p, 22)), '#d96a88'); f.mancha((.1, .118, .08), (.022, .015, .03), '#ff6f8c', .015)
    B = '#f6f1e4'; q = f.p.copy(); q[:, 1] -= .9 * np.abs(q[:, 0]) ** 2 - .35 * np.clip(q[:, 2], 0, 1) ** 2
    f.add(elip(q, (0, .258, -.012), (.205, .013, .2), (-5, 0, 0)), B, .003); c = cone(f.p, (0, .305, -.02), .128, .106, .056, .025, (-5, 0, 0)); f.add(c, B, .004); f.sub(elip(f.p, (0, .382, -.02), (.03, .03, .085)), .03)
    f.add(cone(f.p, (0, .285, -.018), .1335, .13, .017, .004, (-5, 0, 0)), '#c62b3c', .001)
def queixo_boto(f): f.add(elip(f.p, (0, .104, .165), (.044, .021, .125)), '#ffc2cc'); f.pinta(suave(.108, .114, f.p[:, 1]), '#7a2a35')

def base_tronco(f, c, larg=1, barriga=0, k=.05):
    f.add(elip(f.p, (0, .36, -.01), (.2 * larg, .16, .125)), c); f.add(elip(f.p, (0, .15, .0), (.175 * larg + barriga * .4, .2, .13 + barriga)), c, .1); f.add(elip(f.m, (.185 * larg, .425, -.01), (.075, .065, .075)), c, .06); f.add(caps(f.p, (0, .42, -.02), (0, .5, -.02), .1, .088), c, .05)
def gola(f, c, aberto=.05):     # camisa com gola, aberta no peito
    a = toro(f.p, (0, .485, -.015), .104, .017, (14, 0, 0), 1.9); a = np.maximum(a, (.0 + aberto) - np.abs(f.p[:, 0]) - .9 * np.clip(.1 - f.p[:, 2], 0, 1)); f.add(a, c, .006)
def botoes(f, c, y0=.1):
    f.pinta(suave(.0035, .0015, np.abs(f.p[:, 0] - .012)) * (f.p[:, 2] > 0) * (f.p[:, 1] < .4) * .6, '#000000')
    for y in (.1, .19, .28, .36): f.pinta(suave(.0085, .006, np.hypot(f.p[:, 0], f.p[:, 1] - y)) * (f.p[:, 2] > 0), c)
def peito(f, c, y=.33, l=.075): f.pinta(suave(-.004, .004, (f.p[:, 1] - y) * l / .15 - np.abs(f.p[:, 0])) * (f.p[:, 2] > 0) + (f.p[:, 1] > .5), c)
def corrente(f, y=.40, c='#f2bc2b'):
    pass
def tronco_caramelo(f):                  # camisa amarela com gola e recortes verdes
    base_tronco(f, '#eab404', .84); x, y, z = np.abs(f.p[:, 0]), f.p[:, 1], f.p[:, 2]; f.pinta(suave(.006, .003, np.abs(y - .415 - .3 * (x - .1)) - .012 * suave(.17, .08, x) * suave(.055, .085, x)) * (x > .058) * (z > 0), '#1c8a44'); f.pinta((y > .52) * 1., '#c17a3a'); f.add(toro(f.p, (0, .503, -.018), .097, .014, (13, 0, 0), 1.5), '#1c8a44', .005)
def tronco_capivara(f):                  # camisa xadrez
    base_tronco(f, '#b8322c', 1.08, .035); a = suave(-.25, .25, np.sin(f.p[:, 0] * 62)); b = suave(-.25, .25, np.sin(f.p[:, 1] * 62)); f.pinta(.62 * a, '#2a1518'); f.pinta(.62 * b, '#2a1518'); peito(f, '#a97a50', .36); botoes(f, cor('#f6e7c3')); gola(f, '#8f2622')
def tronco_tucano(f):                    # camisa havaiana
    base_tronco(f, '#0f9c93', .95); g = np.random.default_rng(3)
    for i in range(75):
        q = g.uniform((-.27, -.02, -.15), (.27, .47, .17)); a = np.arctan2(f.p[:, 1] - q[1], f.p[:, 0] - q[0]); r = np.hypot(f.p[:, 0] - q[0], f.p[:, 1] - q[1]); m = suave(.0, -.005, r - (.019 + .009 * np.cos(5 * a + i))) * ((f.p[:, 2] > 0) == (q[2] > 0)); f.pinta(m, ('#ffd43a', '#ff6f59', '#fff4dd')[i % 3]); f.pinta(m * suave(.007, .004, r), '#e8412f')
    peito(f, '#d8352b', .32); botoes(f, '#fff4dd'); gola(f, '#0c857d')
def tronco_jacare(f):                    # regata branca e corrente
    base_tronco(f, '#4f8f3a', 1.1, .02); y, x = f.p[:, 1], np.abs(f.p[:, 0]); reg = suave(.0, -.006, np.maximum(y - .46 + 0 * x, x - .125 - 1.9 * np.clip(.36 - y, 0, .1))); cava = suave(0, .006, y - .335 - 3.2 * np.clip(x - .035, 0, 1) ** 1.15) * (f.p[:, 2] > 0); f.pinta(.7 * suave(.3, .24, x) * (f.p[:, 2] > 0), '#c9d58a'); m = reg * (1 - cava); f.pinta(m, '#f7f4ea'); f.D = f.D - .005 * m
    r = np.abs(n(f.p * v(1, .95, 0) - v(0, .455, 0)) - .108); f.D = np.where((y < .47) & (f.p[:, 2] > 0), f.D - .008 * suave(.009, .003, r), f.D); f.pinta(suave(.0085, .006, r) * (y < .47) * (f.p[:, 2] > 0), '#ffc42e')
def tronco_onca(f):                      # jaqueta jeans, camiseta preta
    base_tronco(f, '#2f5a93', 1.05); x = np.abs(f.p[:, 0]); y = f.p[:, 1]; fr = f.p[:, 2] > 0; m = suave(.006, -.0, x - .055 - .06 * y) * fr; f.pinta(m, '#20202a'); f.D = f.D + .012 * m; peito(f, '#fff0d2', .43, .1)
    f.pinta(.8 * suave(.0028, .001, np.abs(x - .075 - .06 * y)) * fr, '#e8a33a'); f.pinta(.8 * suave(.0028, .001, np.abs(y - .33)) * (x > .08 + .06 * y) * fr, '#e8a33a'); f.pinta(.3 * ruido(f.p, 60) * (1 - m), '#6f9bd0'); gola(f, '#274c7d', .07)
    for s in (.12,): f.pinta(suave(.009, .006, np.hypot(x - s - .015, y - .345)) * fr, '#f0d9a0')
def tronco_boto(f):                      # terno branco, camisa vermelha, cravo
    base_tronco(f, '#f3eee0', 1.0); x = np.abs(f.p[:, 0]); y = f.p[:, 1]; fr = f.p[:, 2] > 0; m = suave(.004, -.002, x - .42 * np.clip(y - .2, 0, 1)) * fr; f.pinta(m, '#b81f33'); f.D = f.D + .008 * m
    la = suave(.004, -.002, np.abs(x - .42 * np.clip(y - .2, 0, 1) - .024) - .022) * fr * suave(.2, .22, y) * suave(.47, .44, y); f.D = f.D - .009 * la; f.pinta(.12 * la, '#8d8266'); peito(f, '#ffc2cc', .42, .09); gola(f, '#a51a2c', .03); f.add(elip(f.p, (-.118, .36, .118), (.022, .022, .014)), '#d3203a', .003)
    for yy in (.08, .16): f.pinta(suave(.009, .007, np.hypot(f.p[:, 0], y - yy)) * fr, '#5a4a33')

def braco(c, manga=None, padrao=None):
    def faz(f):
        f.add(caps(f.p, (0, 0, 0), (0, -.25, 0), .06, .045), c)
        if manga: f.add(caps(f.p, (0, .0, 0), (0, -.13, 0), .067, .064), manga, .006)
        if padrao: padrao(f)
    return faz
def antebraco(c, manga=None, pun=None, padrao=None):
    def faz(f):
        f.add(caps(f.p, (0, 0, 0), (0, -.23, 0), .046, .034), c)
        if manga: f.add(caps(f.p, (0, 0, 0), (0, -.19, 0), .053, .046), manga, .006)
        if pun: f.add(np.maximum(caps(f.p, (0, -.16, 0), (0, -.215, 0), .05, .05), -.215 - f.p[:, 1]), pun, .004)
        if padrao: padrao(f)
    return faz
# Mão direita segurando algo entre o polegar e os dedos. Origem no pulso, dedos para -y, palma para +z, polegar em +x.
def mao(c, unha=None, palma=None, k=.012, dedo=.0145):
    def faz(f):
        f.add(caixa(f.p, (0, -.05, 0), (.04, .042, .02), .019), c, .01); f.add(caps(f.p, (0, .01, 0), (0, -.03, 0), .032, .03), c, .02)
        for i, x in enumerate((.03, .01, -.011, -.031)):
            l = (.036, .042, .039, .03)[i]; a, b, d = (x, -.085, .002), (x * 1.05, -.085 - l * .8, .016), (x * 1.05, -.085 - l * 1.05, .042)
            f.add(caps(f.p, a, b, dedo, dedo * .95), c, .006 if i else .01); f.add(caps(f.p, b, d, dedo * .95, dedo * .85), c, k)
            if unha: f.add(caps(f.p, d, (d[0], d[1] + .002, d[2] + .017), .008, .0025), unha, .004)
        f.add(caps(f.p, (.034, -.03, .008), (.058, -.062, .03), .018, .016), c, .014); f.add(caps(f.p, (.058, -.062, .03), (.05, -.095, .046), .016, .0135), c, .008)
        if unha: f.add(caps(f.p, (.05, -.095, .046), (.046, -.11, .052), .008, .0025), unha, .004)
        if palma: f.pinta(suave(.008, .016, f.p[:, 2]) * suave(-.15, -.1, f.p[:, 1]) * (np.abs(f.p[:, 0]) < .04), palma)
    return faz
def pinta_onca(f):
    g = np.random.default_rng(8)
    for q in g.uniform((-.06, -.26, -.06), (.06, .0, .06), (60, 3)): f.pinta(suave(.012, .009, n(f.p - q)), '#2b1a14')
def listra(f): f.pinta(suave(-.2, .2, np.sin(np.arctan2(f.p[:, 0], f.p[:, 2]) * 5)) * (f.p[:, 1] > -.135) * (np.hypot(f.p[:, 0], f.p[:, 2]) > .055), '#f4f1e6')
def punho(f): f.pinta(suave(.003, -.001, f.p[:, 1] + .108) * (f.p[:, 1] > -.135) * (np.hypot(f.p[:, 0], f.p[:, 2]) > .055), '#1c8a44')
def pelagem(f): f.pinta(.45 * ruido(f.p * v(1, .3, 1), 130), '#8d5128')
def xadrez(f): f.pinta(.62 * suave(-.25, .25, np.sin(np.arctan2(f.p[:, 0], f.p[:, 2]) * 4)), '#2a1518'); f.pinta(.62 * suave(-.25, .25, np.sin(f.p[:, 1] * 62)), '#2a1518')
def flores(f):
    g = np.random.default_rng(5)
    for i, q in enumerate(g.uniform((-.065, -.14, -.065), (.065, .05, .065), (22, 3))): f.pinta(suave(.018, .013, n(f.p - q)) * (f.p[:, 1] > -.14), ('#ffd43a', '#ff6f59', '#fff4dd')[i % 3])
# olho: [x, y, z, raio, íris, pálpebra] · sob: sobrancelha [x, y, z, meia largura, cor, giro] · ling: língua · boch: bochecha [x,y,z,r,cor] · eixo: dobradiça do queixo
BICHOS = {
 'caramelo': dict(nome='Caramelo', partes=(cabeca_caramelo, queixo_caramelo, tronco_caramelo, braco('#c17a3a', '#eab404', punho), antebraco('#c17a3a', None, None, pelagem), mao('#c98848', None, '#a8683a')), olho=[.07, .212, .1, .0335, '#5a3018', '#a5683a'], sob=[.074, .273, .108, .025, '#6b3d1f', -8], ling=[0, .062, .17], boch=[.066, .104, .092, .04, '#cf9a66'], eixo=[.1, .04], esc=1.12, frente=[-.2378, .0089, .4756, .3625]),
 'capivara': dict(nome='Capivara', partes=(cabeca_capivara, queixo_capivara, tronco_capivara, braco('#b8322c', '#b8322c', xadrez), antebraco('#8f5f3a', '#b8322c', '#8f2622', xadrez), mao('#7a4f30', '#2c1a14', '#5e3a25')), olho=[.083, .203, .098, .026, '#3a2215', '#7d5231'], sob=[.082, .247, .11, .02, '#4a2f20', 8], ling=[0, .074, .19], boch=[.074, .1, .165, .034, '#9c6c44'], eixo=[.07, .02]),
 'tucano': dict(nome='Tucano', partes=(cabeca_tucano, queixo_tucano, tronco_tucano, braco('#1b1c26', '#0f9c93', flores), antebraco('#1b1c26'), mao('#262835', None, '#3a3d4e')), olho=[.087, .213, .073, .026, '#20140c', '#2f8fe0'], sob=[.083, .265, .08, .018, '#0d0e14', 14], ling=[0, .128, .2], boch=[.075, .14, .06, .036, '#fbf3dc'], eixo=[.13, .06]),
 'jacare': dict(nome='Jacaré', partes=(cabeca_jacare, queixo_jacare, tronco_jacare, braco('#4f8f3a'), antebraco('#4f8f3a'), mao('#5d9c45', '#f3efd8', '#c9d58a')), olho=[.062, .24, .05, .03, '#e0a51b', '#3f7a30'], sob=[.062, .278, .062, .021, '#2f5f2a', 14], ling=[0, .084, .25], boch=[.066, .098, .045, .045, '#a9c070'], eixo=[.07, -.01]),
 'onca': dict(nome='Onça', partes=(cabeca_onca, queixo_onca, tronco_onca, braco('#2f5a93', '#2f5a93'), antebraco('#e9a53a', '#2f5a93', '#274c7d', None), mao('#e9a53a', '#f3efd8', '#d9707a')), olho=[.06, .19, .1, .031, '#5d9a2c', '#d8942f'], sob=[.06, .243, .103, .021, '#2b1a14', 14], ling=[0, .083, .135], boch=[.08, .105, .085, .036, '#f6cf8b'], eixo=[.08, .02]),
 'boto': dict(nome='Boto', partes=(cabeca_boto, queixo_boto, tronco_boto, braco('#f3eee0', '#f3eee0'), antebraco('#f3eee0', '#f3eee0', '#b81f33'), mao('#f08aa2', None, '#ffc2cc')), olho=[.09, .176, .081, .027, '#3c5f9a', '#dd7690'], sob=[.088, .22, .094, .017, '#b84a68', 12], ling=[0, .104, .24], boch=[.082, .125, .07, .034, '#ff9cb0'], eixo=[.1, .04]),
}
CAIXAS = [((-.24, -.12, -.25), (.24, .44, .4)), ((-.12, -.0, -.03), (.12, .16, .36)), ((-.32, -.07, -.2), (.32, .56, .24)), ((-.08, -.31, -.08), (.08, .08, .08)), ((-.07, -.28, -.07), (.07, .07, .07)), ((-.065, -.16, -.05), (.09, .05, .085))]
PASSO = [.0040, .0036, .0055, .0045, .0045, .0032]; ALVO = [8000, 1200, 3200, 700, 700, 1700]; NOMES = ['cabeca', 'queixo', 'tronco', 'braco', 'antebraco', 'mao']
def malha(faz, cx, passo, alvo):
    if faz is cabeca_onca: alvo, passo = 15000, .0036
    if faz is cabeca_caramelo: alvo, passo = 16000, .0034
    if faz is queixo_caramelo: alvo, passo = 3000, .003
    if faz is cabeca_boto: alvo, passo = 11000, .0036
    a, b = v(*cx[0]), v(*cx[1]); N = np.ceil((b - a) / passo).astype(int) + 1; g = np.stack(np.meshgrid(*[a[i] + np.arange(N[i]) * passo for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    f = Forma(g); faz(f); V, F, _, _ = marching_cubes(f.D.reshape(N).astype(np.float32), 0, spacing=(passo,) * 3); V = V + a
    if len(F) > alvo: V, F = fs.simplify(V.astype(np.float32), F.astype(np.uint32), target_count=alvo, agg=4)
    V = V.astype(float)
    def D(q): h = Forma(q); faz(h); return h
    e = .0012; G = lambda q: np.stack([D(q + d).D - D(q - d).D for d in np.eye(3) * e], 1)
    for _ in range(2): g = G(V); V = V - np.clip(D(V).D, -passo, passo)[:, None] * g / np.maximum(n(g), 1e-9)[:, None]
    g = G(V); nn = g / np.maximum(n(g), 1e-9)[:, None]
    tri = V[F]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); virada = np.sum(fn * nn[F].mean(1), 1).sum() < 0
    if virada: F = F[:, ::-1]
    ao = np.zeros(len(V))
    for i, h in enumerate((.008, .02, .04, .07)): ao += np.clip(h - D(V + nn * h).D, 0, h) / h * (.4, .3, .2, .1)[i]
    return V, nn, D(V).C, np.clip(1 - 1.25 * ao, .12, 1), F
# Tronco e braços: a estampa vai numa imagem, enrolada em volta do eixo y.
ROLO = {2: (-.07, .56, 512, 320), 3: (-.31, .08, 128, 128), 4: (-.28, .07, 128, 128)}
def estampa(faz, i):
    from PIL import Image
    y0, y1, L, H = ROLO[i]; t = ((np.arange(L) + .5) / L - .5) * 2 * np.pi; y = y1 + (y0 - y1) * (np.arange(H) + .5) / H; t, y = [q.ravel() for q in np.meshgrid(t, y)]; r = np.full(len(t), .34 if i == 2 else .085)
    P = lambda: np.stack([r * np.sin(t), y, r * np.cos(t)], 1)
    for _ in range(16): f = Forma(P()); faz(f); r = np.maximum(r - f.D, .001)
    f = Forma(P()); faz(f); C = np.clip(f.C, 0, 1); C = np.where(C <= .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055); return Image.fromarray(np.round(C * 255).astype('u1').reshape(H, L, 3))
def gravar(nomes):
    from PIL import Image
    os.makedirs(f'{AQUI}/../bichos', exist_ok=True); meta = {}
    for nome in nomes:
        b = BICHOS[nome]; sai = bytearray(); ps = []
        for faz, cx, pa, al, np_ in zip(b['partes'], CAIXAS, PASSO, ALVO, NOMES):
            V, N, C, A, F = malha(faz, cx, pa, al); a = V.min(0); esc = (V.max(0) - a).max(); C = np.clip(C, 0, 1); C = np.where(C <= .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055)
            # ordem dos triângulos e dos vértices pela altura, para comprimir melhor
            o = np.lexsort((V[:, 0], np.round(V[:, 1], 2))); inv = np.argsort(o); V, N, C, A, F = V[o], N[o], C[o], A[o], inv[F]; F = F[np.argsort(F.min(1))]
            while len(sai) % 4: sai += b'\0'
            ini = len(sai); sai += np.round((V - a) / esc * 65535).astype('<u2').tobytes(); sai += b'\0' * (-len(sai) % 4); sai += np.round(np.c_[N, np.zeros(len(N))] * 127).astype('i1').tobytes(); sai += np.round(np.c_[C, A] * 255).astype('u1').tobytes(); sai += F.astype('<u2').tobytes(); ps.append([ini, len(V), len(F) * 3, *np.round(a, 5).tolist(), round(float(esc), 5)])
            print(nome, np_, len(V), len(F))
        im = Image.new('RGB', (640, 320)); im.paste(estampa(b['partes'][2], 2), (0, 0)); im.paste(estampa(b['partes'][3], 3), (512, 0)); im.paste(estampa(b['partes'][4], 4), (512, 128)); im.save(f'{AQUI}/../bichos/{nome}.webp', quality=88)
        open(f'{AQUI}/../bichos/{nome}.bin', 'wb').write(sai); meta[nome] = {k: b[k] for k in ('nome', 'olho', 'sob', 'ling', 'boch', 'eixo', 'frente', 'esc') if k in b} | {'partes': ps}
    return meta
# O rosto da imagem, sem olhos, sobrancelhas nem fundo, para projetar de frente na malha.
def rosto(nome):
    import cv2; from scipy import ndimage as nd
    im = cv2.imread(f'{AQUI}/{nome}.png', cv2.IMREAD_UNCHANGED); rgb = im[..., :3].copy(); fundo = rgb.min(2) > 236; lab, _ = nd.label(fundo); fundo = lab == lab[2, 2]; fundo = nd.binary_dilation(fundo, iterations=4)
    m = np.zeros(rgb.shape[:2], 'u1')
    for x, y, a, b, g in ((315, 109, 29, 28, 0), (411, 109, 29, 28, 0), (312, 71, 30, 12, -12), (411, 71, 30, 12, 12)): cv2.ellipse(m, (x, y), (a, b), g, 0, 360, 255, -1)
    m[fundo] = 0; rgb = cv2.inpaint(rgb, m, 5, cv2.INPAINT_TELEA); i = nd.distance_transform_edt(fundo, return_distances=False, return_indices=True); rgb = rgb[i[0], i[1]]
    r = rgb[0:250, 200:528]; cv2.imwrite(f'{AQUI}/../bichos/{nome}-rosto.webp', cv2.resize(r, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_WEBP_QUALITY, 88])
if __name__ == '__main__':
    arq = f'{AQUI}/../bichos/bichos.json'; q = sys.argv[1:] or [x for x in BICHOS if 'pele' not in json.load(open(arq))[x]];   # os de pele vêm de vestir.py
    os.makedirs(os.path.dirname(arq), exist_ok=True)
    m = json.load(open(arq)) if os.path.exists(arq) else {}
    for x in q: 'frente' in BICHOS[x] and rosto(x)
    from multiprocessing import Pool
    with Pool(4) as p:
        for r in p.imap_unordered(gravar, [[x] for x in q]): m.update(r)
    json.dump({k: m[k] for k in BICHOS if k in m}, open(arq, 'w'), ensure_ascii=False, separators=(',', ':'))
