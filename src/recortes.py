"""Enquadramento das fotos de presidentes e técnicos: cada pessoa fica com a cabeça do mesmo tamanho, igual às fotos dos jogadores.
Grava src/recortes.json, lido pelo build.py e pelo Concentração. Medidas em frações da foto.
  uma pessoa:  foto|p|proporção|centro da cabeça|topo|altura da cabeça[|contorno que tira o vizinho]
  dupla/grupo: foto|g|proporção|esquerda|direita|topo     (a liga só publica a foto com todo mundo junto e não diz quem é quem)
Uso: python -X utf8 src/recortes.py <pasta com as fotos baixadas e m.json>
"""
import json, os, sys
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); F = sys.argv[1]
m = json.load(open(os.path.join(F, 'm.json'), encoding='utf-8')); ix = m['ix']; nome = {v: k for k, v in ix.items()}
# presidentes sozinhos na foto: [centro, topo, queixo]
SO = {3: (.50, .04, .42), 6: (.49, .06, .49), 14: (.50, .04, .47), 17: (.46, .05, .47), 19: (.535, .11, .50), 21: (.465, .05, .45), 23: (.48, .02, .47), 28: (.50, .04, .48),
      30: (.53, .03, .49), 37: (.475, .09, .48), 41: (.48, .04, .45), 43: (.50, .04, .53), 44: (.51, .04, .50), 46: (.49, .09, .47), 52: (.48, .05, .45), 60: (.495, .06, .49),
      62: (.475, .05, .49), 66: (.51, .05, .47), 69: (.50, .03, .47), 74: (.50, .08, .43), 80: (.48, .10, .47), 84: (.47, .05, .49), 85: (.465, .115, .46), 88: (.48, .10, .49),
      89: (.51, .04, .47), 95: (.49, .03, .43), 98: (.53, .09, .47), 103: (.44, .08, .46), 104: (.51, .03, .48), 106: (.52, .05, .45), 108: (.49, .04, .46), 109: (.49, .01, .45), 111: (.51, .05, .48)}
# grupos sem legenda: [esquerda, direita, topo]
GR = {1: (.25, .70, .03), 8: (.24, .70, .05), 10: (.27, .68, .07), 11: (.26, .72, .05), 12: (.27, .71, .05), 15: (.25, .85, .04), 18: (.30, .74, .02), 22: (.22, .80, .02), 24: (.12, .98, .04),
      29: (.26, .73, .03), 35: (.25, .73, .05), 36: (.24, .83, .07), 47: (.25, .72, .08), 50: (.26, .70, .06), 53: (.26, .71, .05), 63: (.32, .73, .07), 64: (.12, .91, .05), 67: (.29, .73, .09),
      70: (.24, .85, .02), 78: (.20, .78, .02), 79: (.29, .78, .09), 81: (.16, .80, .06), 82: (.27, .83, .03), 83: (.25, .70, .05), 86: (.20, .76, .07), 87: (.12, .82, .04), 97: (.12, .80, .04),
      100: (.23, .77, .06), 102: (.25, .80, .05), 112: (.22, .77, .08)}
# Brasil: quem é quem já estava marcado; o contorno segue o ombro de quem está na frente
def par(borda, esq): return [(0, 0), *borda, (0, 1)] if esq else [(1, 0), *borda, (1, 1)]
B58 = [(.43, 0), (.43, .42), (.47, .50), (.38, .60), (.33, .75), (.30, 1)]
B31 = [(.49, 0), (.49, .54), (.54, .62), (.57, .75), (.585, 1)]
B77 = [(.51, 0), (.50, .52), (.58, .61), (.63, .75), (.66, 1)]
B93 = [(.49, 0), (.47, .51), (.56, .58), (.60, .75), (.62, 1)]
B92 = [[(.25, 0), (.27, .50), (.18, .60), (.12, .90), (.12, 1)], [(.505, 0), (.505, .50), (.56, .58), (.58, 1)], [(.735, 0), (.73, .50), (.82, .60), (.86, 1)]]
B96 = [[(.40, 0), (.40, .40), (.345, .46), (.345, .55), (.32, .75), (.30, 1)], [(.68, 0), (.68, .42), (.71, .47), (.72, .55), (.755, .75), (.77, 1)]]
B99 = [[(.345, 0), (.33, .55), (.42, .63), (.46, .75), (.48, 1)], [(.60, 0), (.61, .50), (.55, .62), (.51, .75), (.50, 1)]]
meio = lambda a, b: [*a, *reversed(b)]
BR = {'Cris Guedes': (58, .30, .09, .49, par(B58, 1)), 'Neymar': (58, .555, .05, .48, par(B58, 0)), 'Allan Stag': (31, .33, .05, .50, par(B31, 1)), 'Lucas Tylty': (31, .655, .06, .50, par(B31, 0)),
      'Paulinho o Loko': (77, .37, .06, .47, par(B77, 1)), 'LuquEt4': (77, .63, .06, .47, par(B77, 0)), 'Coringa': (93, .36, .04, .45, par(B93, 1)), 'Brabox': (93, .63, .06, .45, par(B93, 0)),
      'P0': (92, .115, .06, .45, par(B92[0], 1)), 'P1': (92, .39, .07, .46, meio(B92[0], B92[1])), 'P2': (92, .615, .06, .47, meio(B92[1], B92[2])), 'P3': (92, .86, .085, .47, par(B92[2], 0)),
      'Q0': (96, .27, .12, .50, par(B96[0], 1)), 'Q1': (96, .535, .15, .53, meio(B96[0], B96[1])), 'Q2': (96, .795, .15, .53, par(B96[1], 0)),
      'R0': (99, .235, .12, .49, par(B99[0], 1)), 'R1': (99, .48, .02, .43, meio(B99[0], B99[1])), 'R2': (99, .70, .11, .49, par(B99[1], 0)),
      'F': (27, .64, .05, .45, [(.52, 0), (.52, .50), (.565, .60), (.60, .80), (.60, 1), (1, 1), (1, 0)])}
n = lambda v: f'{v:.3f}'.rstrip('0').rstrip('.')
def prop(i):
    w, h = Image.open(os.path.join(F, f'{i}.png')).size; return n(w / h)
def uma(i, cx, t, q, pol=None): return '|'.join([nome[i], 'p', prop(i), n(cx), n(t), n(q - t)] + ([' '.join(f'{n(x * 100)}% {n(y * 100)}%' for x, y in pol)] if pol else []))
def auto(i):  # técnico sozinho na foto: a cabeça sai do recorte transparente
    a = Image.open(os.path.join(F, f'{i}.png')).convert('RGBA').getchannel('A').point(lambda v: 255 if v > 90 else 0); w, h = a.size
    t = a.getbbox()[1]; alta = h > w; al = (.52 if i == 57 else .36 if alta else .42) * (h if not alta else w * 1.0)
    b = a.crop((0, t, w, int(t + al * .6))).getbbox(); return uma(i, (b[0] + b[2]) / 2 / w, t / h, (t + al) / h)
fotos, pessoas = {}, {}
for p, i in ix.items(): fotos[p] = uma(i, *SO[i]) if i in SO else '|'.join([p, 'g', prop(i), *map(n, GR[i])]) if i in GR else None
velho = {}
for k, v in m['S'].items():
    p, *c = v.split('|'); i = ix[p]; no = m['nomes'][k][0]
    if c: velho.setdefault(i, []).append((float(c[0]), k, no))
    elif fotos[p] is None: fotos[p] = auto(i)
for i, L in velho.items():
    for cx, k, no in L:
        r = min((v for v in BR.values() if v[0] == i), key=lambda v: abs(v[1] - cx)); assert abs(r[1] - cx) < .06, (no, cx, r[:2])
        pessoas[k] = uma(*r); print(no, cx, '->', r[1])
# só aparecem no Concentração (times antigos do México)
fotos['staff/9d9f8ef3-b7f2-4e96-a57b-758f1be62022/961334578.png'] = 'staff/9d9f8ef3-b7f2-4e96-a57b-758f1be62022/961334578.png|p|1.573|0.505|0.05|0.43'
fotos['staff/85671734-94d5-4c3e-8b18-c31c4abe22de/540418527.png'] = 'staff/85671734-94d5-4c3e-8b18-c31c4abe22de/540418527.png|p|1.573|0.47|0.03|0.46'
json.dump({'fotos': {k: v for k, v in fotos.items() if v}, 'pessoas': pessoas}, open(os.path.join(D, 'recortes.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
print(len(fotos), len(pessoas), [i for p, i in ix.items() if not fotos.get(p)])
