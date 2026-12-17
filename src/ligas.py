"""Outras ligas da Kings League (Espanha, México, Itália, Alemanha, França e MENA).
Segue o mesmo cálculo de overall do Brasil (ratings3.py + klscout.py), cada liga na própria escala.

Entradas (tiradas dos sites em 17/12/2026):
  data/kings_oficial_ligas.json  -> kingsleague.pro: elenco atual de cada liga (draft + wild cards), nota oficial ("Média"),
                                    atributos, nascimento, altura, foto, times (cores) e staff (técnicos e presidentes)
  data/klscout_ligas.json        -> Kings League Scout: estatísticas por competição (jogos, gols, assistências, MVPs,
                                    finalizações, dribles, defesas, gols sofridos, pênaltis) e o over do site
Saída: ligas.json (jogadores, técnicos, presidentes, fotos e cores dos times) -> o build.py junta com o Brasil.
Uso: cd src && python3 ligas.py
"""
import json, math, os, unicodedata, bisect
D = os.path.dirname(os.path.abspath(__file__))
J = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))
OF, KS = J('data/kings_oficial_ligas.json'), J('data/klscout_ligas.json')
BR = J('players.json')
norm = lambda s: unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower().replace("'", "").strip()
clamp = lambda x, a, b: max(a, min(b, x))
mean = lambda xs: sum(xs) / len(xs) if xs else 0

LIGAS = {"es": ("es", "Espanha"), "mx": ("mx", "México"), "it": ("it", "Itália"), "de": ("de", "Alemanha"), "fr": ("fr", "França"), "mena": ("mena", "MENA")}
LIGA_KS = {"es": "Kings League Spain", "mx": "Kings League Americas/Mexico", "it": "Kings League Italy", "de": "Kings League Germany", "fr": "Kings League France", "mena": "Kings League MENA"}
ROLE = {"goalkeeper": "GOL", "defender": "DEF", "midfielder": "MEI", "forward": "ATA"}
MPOS = {"PT": "GOL", "DF": "DEF", "MC": "MEI", "DL": "ATA"}
FOOT = {"DER": "destro", "IZQ": "canhoto", "AMB": "ambidestro", "right": "destro", "left": "canhoto", "both": "ambidestro", "RIGHT": "destro", "LEFT": "canhoto"}
PT = {"Spain": "Espanha", "Mexico": "México", "Italy": "Itália", "Germany": "Alemanha", "France": "França", "Brazil": "Brasil", "Argentina": "Argentina",
      "Colombia": "Colômbia", "Venezuela": "Venezuela", "Morocco": "Marrocos", "Saudi Arabia": "Arábia Saudita", "Egypt": "Egito", "Netherlands": "Holanda",
      "Croatia": "Croácia", "Paraguay": "Paraguai", "Albania": "Albânia", "Côte d'Ivoire": "Costa do Marfim", "Senegal": "Senegal", "United States": "Estados Unidos",
      "Portugal": "Portugal", "Uruguay": "Uruguai", "Chile": "Chile", "Peru": "Peru", "Turkey": "Turquia", "Tunisia": "Tunísia", "Algeria": "Argélia",
      "United Arab Emirates": "Emirados Árabes", "Qatar": "Catar", "Kuwait": "Kuwait", "Jordan": "Jordânia", "Lebanon": "Líbano", "Iraq": "Iraque",
      "Belgium": "Bélgica", "Switzerland": "Suíça", "Austria": "Áustria", "Poland": "Polônia", "Nigeria": "Nigéria", "Cameroon": "Camarões", "Ghana": "Gana",
      "Ecuador": "Equador", "Cuba": "Cuba", "Honduras": "Honduras", "Guatemala": "Guatemala", "Costa Rica": "Costa Rica", "Dominican Republic": "Rep. Dominicana",
      "England": "Inglaterra", "Ireland": "Irlanda", "Kosovo": "Kosovo", "Serbia": "Sérvia", "Bosnia and Herzegovina": "Bósnia", "Greece": "Grécia", "Romania": "Romênia"}
CN = {c['id']: PT.get(c['name'], c['name']) for c in OF['_countries']}

# ---------- estatísticas por competição (Kings League Scout) ----------
C = KS['cols']; ci = C.index
SEAS = {s[0]: s for s in KS['seasons']}
GC = {}
for r in KS['gk']: GC[(r[0], r[1])] = GC.get((r[0], r[1]), 0) + r[3]
HIST = {}
for r in KS['ps']:
    pid, sid = r[0], r[1]
    h = HIST.setdefault(pid, {})
    a = h.setdefault(sid, [0] * 12)
    for k, col in enumerate(["gp", "GOL", "ASS", "MVP", "TIR", "DRB", "PRT"]): a[k] += r[ci(col)] or 0
    a[8] += r[ci("AMA")] or 0; a[9] += r[ci("VER")] or 0; a[10] += r[ci("RIG")] or 0; a[11] += r[ci("RIGF")] or 0
for (pid, sid), g in GC.items():
    if pid in HIST and sid in HIST[pid]: HIST[pid][sid][7] = g
NAMES = {28: "Nations 2025", 49: "Nations 2026", 37: "Mundial 2025", 64: "Mundial 2026", 13: "Mundial 2024"}
def W(sid):  # mesmo espírito do Brasil: competição mais recente e mais forte pesa mais
    w = 1.0 if sid >= 54 else 0.85 if sid >= 37 else 0.7 if sid >= 13 else 0.6
    return w * (1.1 if sid in (13, 37, 64, 28, 49) else 1)

def career(h, P):
    if not h: return None, 0, {}
    tot = {"pg": 0, "g": 0, "a": 0, "mvp": 0}; num = den = 0.0; svs = svc = 0.0
    for sid, v in h.items():
        pg, g, a, mvp, tir, drb, prt, gs = v[:8]
        w = W(int(sid)); tot["pg"] += pg; tot["g"] += g; tot["a"] += a; tot["mvp"] += mvp
        if P == "GOL":
            svs += w * prt; svc += w * gs
            num += w * (g + 0.7 * a + 1.5 * mvp); den += w * pg
        else:
            num += w * ((g * (1.4 if P == "DEF" else 1)) + 0.7 * a + 1.5 * mvp + 0.08 * drb + 0.03 * tir); den += w * pg
    if den <= 0: return None, 0, tot
    if P == "GOL":
        sv = svs / max(1, svs + svc)
        perf = 58 + (sv - 0.5) * 110 + 4 * min(1, num / den)
    else:
        c = num / den
        perf = 60 + 35 * (1 - math.exp(-c / 2.2))
    k = 5.0
    perf = (perf * den + 68 * k) / (den + k)
    return perf, den, tot

# nota oficial que falta: estimada pelo over do Kings League Scout (reta ajustada em quem tem as duas)
OV = KS['ov']
pairs = [(OV[str(p['id'])][1], int(p['m']['average'])) for lg in LIGAS for p in OF[lg]['players'] if p['m'] and p['m'].get('average') and str(p['id']) in OV]
mx_, my_ = mean([x for x, _ in pairs]), mean([y for _, y in pairs])
b1 = sum((x - mx_) * (y - my_) for x, y in pairs) / max(1, sum((x - mx_) ** 2 for x, _ in pairs)); b0 = my_ - b1 * mx_
med_from_site = lambda v: clamp(b0 + b1 * v, 55, 92)

def age_of(bd):
    if not bd or bd.startswith('0000'): return None
    y, m_, d_ = map(int, bd[:10].split('-')); return 2026 - y - (1 if (m_, d_) > (11, 14) else 0)

def rate(name, P, med, attrs, h, bd, est):
    fis, due, chu, dfe, pas, hab = attrs
    perf, games, tot = career(h, P)
    parts = []
    if med: parts.append((med, (0.45 if med >= 85 else 0.5) * (0.7 if est else 1)))
    if perf: parts.append((perf, 0.4 if med else 0.7))
    if not parts: parts = [(66, 1)]
    o = sum(v * w for v, w in parts) / sum(w for _, w in parts)
    o = 72 + (o - 72) * 1.25
    imp = min(1.0, games / 40)
    if o < 88:
        o += (88 - o) * 0.2 + 2.5 * imp + (3 if P == "DEF" else 1 if P == "GOL" else 0)
        o = min(o, 89)
    o = clamp(o, 62, 94)
    seed = sum(ord(ch) for ch in name) % 3
    age = age_of(bd)
    if age is None: gap = 4 + round(5 * math.exp(-games / 18))
    else: gap = 13 if age <= 21 else 11 if age <= 23 else 9 if age <= 25 else 7 if age <= 27 else 5 if age <= 29 else 4 if age <= 32 else 2
    gap += round(2 * math.exp(-games / 18)) + seed
    if med and None not in attrs and not est:
        at = round(0.5 * chu + 0.3 * hab + 0.2 * fis) - med; df = round(0.6 * dfe + 0.4 * due) - med  # diferença para o over (somada depois)
    else:
        at, df = {"ATA": (3, -14), "MEI": (0, -7), "DEF": (-10, 3), "GOL": (None, 0)}[P]
    p2 = None
    if P != "GOL":
        if med and None not in attrs and not est:
            if P == "ATA" and pas >= chu - 2: p2 = "MEI"
            elif P == "MEI" and chu >= pas + 3: p2 = "ATA"
            elif P == "MEI" and dfe >= max(chu, pas): p2 = "DEF"
            elif P == "DEF" and (pas >= dfe - 3 or chu >= 78): p2 = "MEI"
        if not p2 and tot.get("pg"):
            gpg = tot["g"] / tot["pg"]
            if P == "MEI" and gpg >= 0.7: p2 = "ATA"
            elif P == "DEF" and (tot["g"] + tot["a"]) / tot["pg"] >= 0.45: p2 = "MEI"
            elif P == "ATA" and tot["a"] > tot["g"]: p2 = "MEI"
    return dict(o=o, gap=gap, at=at, df=df, p2=p2, age=age, games=games, tot=tot)

BRO = sorted(p['o'] for p in BR)  # escala do Brasil: cada liga é encaixada nela pela posição no ranking
def to_br(rank_frac): return BRO[min(len(BRO) - 1, int(rank_frac * (len(BRO) - 1) + 0.5))]

OUT_P, OUT_S, FOTOS, CORES, LG_INFO = [], [], {}, {}, {}
OFS = {"es": 100000, "mx": 200000, "it": 300000, "de": 400000, "fr": 500000, "mena": 600000}  # ids por liga (o mesmo jogador pode estar em duas ligas)
COACH_FORMS = ["2-3-1", "2-2-2", "3-1-2", "1-3-2", "2-1-3", "3-2-1"]
STYLES = ["posse", "pressao", "contra", "longa", "retranca"]
for lg, (code, nome) in LIGAS.items():
    L = OF[lg]; ks_seasons = {s[0] for s in KS['seasons'] if s[1] == LIGA_KS[lg]}
    teams = {t['id']: t for t in L['teams']}
    for t in L['teams']: CORES[t['n']] = [t['c1'], t['c2']]
    rows = []
    seen = set()
    for p in L['players']:
        if p['id'] in seen or not p['t'] or p['t'] not in teams: continue
        seen.add(p['id'])
        m = p['m'] or {}; ov = OV.get(str(p['id'])); kp = KS['players'].get(str(p['id']))
        P = ROLE.get(p['role']) or MPOS.get(m.get('position')) or (ov[0] if ov else None) or "MEI"
        I = lambda k: int(m[k]) if m.get(k) not in (None, "") else None
        med = I('average'); est = False
        if not med and ov: med, est = med_from_site(ov[1]), True
        attrs = (I('physical'), I('duels'), I('shooting'), I('defence'), I('passing'), I('skills'))
        h = HIST.get(p['id'], {})
        r = rate(p['n'], P, med, attrs, h, p['bd'] or (kp and kp[3] + "-01-01" if kp and kp[3] and kp[3] != "0000" else None), est)
        r['est'] = est
        rows.append((p, P, r, ov, kp, h))
    # klscout: sobe um pouco quem o site avalia acima (só com jogos suficientes) e ajusta ataque/defesa pelo perfil
    site = [ov[1] for _, _, _, ov, _, _ in rows if ov]
    ms = mean(site); ss = math.sqrt(mean([(x - ms) ** 2 for x in site])) or 1; mo = mean([r['o'] for _, _, r, _, _, _ in rows])
    pos_rate = {}
    for pos in ['ATA', 'MEI', 'DEF', 'GOL']:
        g = sum(sum(v[1] - v[10] for v in h.values()) for _, P, _, _, _, h in rows if P == pos); j = sum(sum(v[0] for v in h.values()) for _, P, _, _, _, h in rows if P == pos)
        pos_rate[pos] = g / max(1, j)
    def prof(P, a):
        ovm = mean(a)
        if P == "GOL": return (0.6 * a[0] + 0.4 * a[1]) - ovm, 0
        atk = 0.5 * a[0] + 0.25 * a[2] + 0.25 * a[1]
        dfn = (0.7 * a[3] + 0.3 * a[4]) - ovm if abs(a[3] - 58.5) > 2.5 else None
        return atk - ovm, dfn
    avg = {}
    for pos in ['ATA', 'MEI', 'DEF', 'GOL']:
        xs = [prof(P, ov[2]) for _, P, _, ov, _, _ in rows if P == pos and ov]
        avg[pos] = (mean([x[0] for x in xs]), mean([x[1] for x in xs if x[1] is not None] or [0]))
    for p, P, r, ov, kp, h in rows:
        r['up'] = 0; r['dat'] = r['ddf'] = 0
        if ov:
            games = sum(v[0] for v in h.values())
            if games >= 12:
                gap = mo + (ov[1] - ms) / ss * 6.5 - r['o']
                if gap > 1.2: r['up'] = int(clamp(round(gap * 0.4), 0, 3))
            w = clamp(games / 20, 0.25, 1); pa_, pd_ = prof(P, ov[2]); aa, ad = avg[P]
            if P == "GOL": r['ddf'] = clamp(round((pa_ - aa) * 0.2 * w), -4, 4)
            else:
                r['dat'] = clamp(round((pa_ - aa) * 0.3 * w), -6, 6)
                r['ddf'] = clamp(round((pd_ - ad) * 0.25 * w), -6, 6) if pd_ is not None else 0
        r['o'] = r['o'] + r['up']
    # cada liga na própria escala: encaixa pela posição no ranking da liga na distribuição de overs do Brasil
    order = sorted(range(len(rows)), key=lambda i: rows[i][2]['o'])
    for k, i in enumerate(order): rows[i][2]['o2'] = to_br(k / max(1, len(rows) - 1))
    for p, P, r, ov, kp, h in rows:
        o = int(r['o2'])
        at = (35 if P == "GOL" else o + r['at']) + r['up'] + r['dat']; df = o + r['df'] + r['ddf']
        pot = o + r['gap']
        if r['age'] is not None and r['age'] <= 25: pot = max(pot, 82)
        pot = int(min(97, o + 15, max(pot, o + 2)))
        tot = r['tot']; lgh = {s: v for s, v in h.items() if int(s) in ks_seasons}
        kb = [sum(v[0] for v in lgh.values()), sum(v[1] for v in lgh.values()), sum(v[2] for v in lgh.values()), sum(v[3] for v in lgh.values())]
        pa = sum(v[10] + v[11] for v in h.values()); pmiss = sum(v[11] for v in h.values())
        jall = sum(v[0] for v in h.values()); gop = sum(v[1] - v[10] for v in h.values())
        tags = [L['name'].split(" ")[-2] + " " + L['name'].split(" ")[-1] if "Split" in L['name'] else "Kings Cup " + L['name'].split(" ")[-1]]
        if p['cat'] == 'wildcard': tags.append("Wild card")
        tags += [NAMES[s] for s in (49, 64, 28, 37) if str(s) in {str(x) for x in h}][:1]
        if tot.get("mvp", 0) >= 5: tags.append(f"{tot['mvp']} MVPs na carreira")
        x = dict(id=OFS[code] + p['id'], oid=p['id'], n=' '.join(p['n'].split()), t=teams[p['t']]['n'], p=P, p2=r['p2'], o=o, at=int(clamp(at, 30, 95)), df=int(clamp(df, 30, 95)),
                 v=max(1, round(1.25 * math.exp((o - 64) * 0.13))), pot=pot, pm=tot.get("pg", 0), g=tot.get("g", 0), a=tot.get("a", 0), tags=tags[:4], age=r['age'],
                 bd=(p['bd'] or "")[:10] or None, dec=(ov[2][5] if ov else o), gr=round((gop + pos_rate[P] * 10) / (jall + 10), 3), lg=code)
        if pa: x['pk'] = int(clamp(round(75 + (((pa - pmiss) + 0.72 * 6) / (pa + 6) - 0.72) * 110), 55, 97))
        hh = p['h'] or (kp and kp[4]);
        if hh: x['h'] = hh
        ft = FOOT.get((p['m'] or {}).get('dominantFoot')) or (kp and FOOT.get(kp[5]))
        if ft: x['ft'] = ft
        nats = [CN[c] for c in ((kp and kp[9]) or ([p['c']] if p['c'] else [])) if c in CN]
        x['nat'] = nats or ([nome] if code != "mena" else [])
        x['kb'] = kb
        if r['est']: x['est'] = 1
        OUT_P.append(x)
        if p['img']: FOTOS['p' + str(x['id'])] = p['img']
    # técnicos e presidentes do time (presidentes em dupla/trio viram uma carta para cada)
    tstr = {}
    for p, P, r, *_ in rows: tstr.setdefault(teams[p['t']]['n'], []).append(int(r['o2']))
    rank = sorted(tstr, key=lambda t: -mean(sorted(tstr[t], reverse=True)[:7]))
    for t in L['teams']:
        rk = rank.index(t['n']) / max(1, len(rank) - 1) if t['n'] in rank else 0.5
        for st in t['staff']:
            if st['role'] == 'coach':
                h_ = sum(ord(c) for c in st['n'])
                rr = 5 if rk <= 0.15 else 4 if rk <= 0.4 else 3 if rk <= 0.75 else 2
                OUT_S.append(dict(id=f"c{code}{st['id']}", k="tec", n=st['n'].strip(), club=t['n'], form=COACH_FORMS[h_ % 6], style=STYLES[(h_ >> 3) % 5], r=rr, v={5: 9, 4: 6, 3: 4, 2: 2}[rr], lg=code))
                if st['img']: FOTOS[f"sc{code}{st['id']}"] = st['img']
            elif st['role'] == 'president':
                names = [s.strip() for s in st['n'].replace(" e ", " + ").replace("&", "+").split("+") if s.strip()]
                for k, nm in enumerate(names):
                    sid = f"p{code}{st['id']}" + (f"_{k}" if len(names) > 1 else "")
                    OUT_S.append(dict(id=sid, k="pres", n=nm, club=t['n'], ph=[0, 0], lg=code))
                    if len(names) == 1 and st['img']: FOTOS["s" + sid] = st['img']
    LG_INFO[code] = dict(n=nome, comp=L['name'], times=len(L['teams']), jog=sum(1 for x in OUT_P if x['lg'] == code))

json.dump(dict(players=OUT_P, staff=OUT_S, fotos=FOTOS, cores=CORES, ligas=LG_INFO), open(os.path.join(D, 'ligas.json'), 'w', encoding='utf-8'), ensure_ascii=False)
if __name__ == '__main__':
    from collections import defaultdict
    by = defaultdict(list)
    for x in OUT_P: by[x['lg']].append(x)
    for lg, L_ in by.items():
        L_.sort(key=lambda x: -x['o'])
        print(lg, len(L_), 'top:', [(x['n'], x['t'], x['o']) for x in L_[:5]], 'média', round(mean([x['o'] for x in L_]), 1), 'estimados', sum(1 for x in L_ if x.get('est')))
    print('staff', len(OUT_S), 'fotos', len(FOTOS), 'reta média=', round(b0, 2), '+', round(b1, 3), '* over do site')
    print('Brasil: média', round(mean(BRO), 1), 'top', BRO[-5:])
