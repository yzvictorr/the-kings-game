"""Gera os dois arquivos do jogo a partir de src/:
  dist/kings-leilao-claude.html  -> versão para o artefato do claude.ai
  docs/index.html                -> versão site (GitHub Pages / Netlify) com Firebase
Uso: python3 build.py
"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
from temhas import troca
src = lambda f: open(os.path.join(D, 'src', f), encoding='utf-8').read()
def veste(h):  # visual novo (src/pele.css e src/pele.js) por cima do estilo de base
    cedo = '<script>{const h=document.documentElement;h.classList.toggle("nova",!h.classList.contains("light"))}</script>'
    h = h.replace('</head>', cedo + '<style id="pele">' + src('pele.css') + '</style></head>', 1)
    i = h.rindex('</body>')
    return h[:i] + '<script>' + src('pele.js') + '</script>' + h[i:]
players = json.loads(src('players.json'))
fotos = json.loads(src('fotos.json'))
# outras ligas da Kings (gerado por src/ligas.py): jogadores, técnicos, presidentes, fotos e cores dos times
ligas = json.loads(src('ligas.json')) if os.path.exists(os.path.join(D, 'src', 'ligas.json')) else dict(players=[], staff=[], fotos={}, cores={}, ligas={})
players = players + ligas['players']
# presidentes que a liga só fotografou em dupla ou trio: vale a foto do grupo
presid = json.loads(src('fotos_presidentes.json'))
fotos['f'] = dict(presid, **dict(ligas['fotos'], **fotos['f']))
# enquadramento de presidentes e técnicos (src/recortes.py)
rec = json.loads(src('recortes.json'))
fotos['f'] = {k: (rec['pessoas'].get(k) or rec['fotos'].get(v.split('|')[0]) or v) if k[0] == 's' else v for k, v in fotos['f'].items()}
LIGAS_JS = 'const STAFF_LIGAS = ' + json.dumps(ligas['staff'], ensure_ascii=False) + ';\n'
eng = src('engine.js').replace('if (typeof module !== "undefined")', 'if (false)')
# desenho dos clubes (mascotes, escudos e camisas) entra no meio do app.js, depois das tabelas que ele usa
app = src('app.js').replace('/*@CLUBE@*/', src('mascotes.js') + src('simbolos.js') + src('clube.js')).replace('/*@EDITOR@*/', src('editor.js'))
body = f'''<style>{src('style.css')}</style></head><body>
<div id="app"></div><div id="live" class="live" role="dialog" aria-label="Partida ao vivo"></div><div id="viewer" class="viewer" role="dialog" aria-label="Lances"></div><div id="toast" class="toast" role="status"></div>
<script>
let PLAYERS = {json.dumps(players, ensure_ascii=False)};
let PLAYER_BY_ID = {{}}; PLAYERS.forEach(p => PLAYER_BY_ID[p.id] = p);
const FOTOS_BASE = {json.dumps(fotos['base'])}, FOTOS_SIL = {json.dumps(fotos['sil'])}, FOTOS_PADRAO = {json.dumps(fotos['f'], ensure_ascii=False)};
const TEAM_CORES = {json.dumps(ligas['cores'], ensure_ascii=False)}, LIGAS_INFO = {json.dumps(ligas['ligas'], ensure_ascii=False)};
{LIGAS_JS}{eng}
const NOVIDADES = {src('novidades.json').strip()};
{src('guia-texto.js')}
{src('guia.js')}
{src('conta.js')}
{src('espera.js')}
{src('segredos-lista.js')}
{src('segredo.js')}
{app}
{src('live.js')}
{src('momento.js')}
{src('volta.js')}
</script></body></html>'''
head = src('head.html')
site_boot = '''<script>
window.KL_SITE = true; window.KL_POLL_MS = 15000; window.KL_LIVE_MS = 900; window.KL_STATE_MS = 400;
window.__klFb = new Promise(r => { window.__klFbResolve = r; setTimeout(() => r(null), 10000); });
window.claude = { use: async n => { const db = await window.__klFb; return n === "db" ? db : null; } };
</script>
<script src="firebase-config.js"></script>
<script type="module" src="kl-firebase.js"></script>
'''
os.makedirs(os.path.join(D, 'dist'), exist_ok=True)
open(os.path.join(D, 'dist', 'kings-leilao-claude.html'), 'w', encoding='utf-8').write(troca(veste(head + body)))
open(os.path.join(D, 'docs', 'index.html'), 'w', encoding='utf-8').write(troca(veste(head + site_boot + body)))
# servidor das salas (Cloudflare Workers + Durable Objects): mesmo engine do jogo, rodando na nuvem
os.makedirs(os.path.join(D, 'server'), exist_ok=True)
open(os.path.join(D, 'server', 'worker.js'), 'w', encoding='utf-8').write(
    '// GERADO pelo build.py a partir de src/ (players.json + engine.js + server.js). Não edite aqui.\n'
    f'let PLAYERS = {json.dumps(players, ensure_ascii=False)};\n'
    'let PLAYER_BY_ID = {}; PLAYERS.forEach(p => PLAYER_BY_ID[p.id] = p);\n'
    + LIGAS_JS + eng + '\n' + src('placar.js') + '\n' + src('conta-sala.js') + '\n' + src('server.js'))
open(os.path.join(D, 'docs', 'novidades.json'), 'w', encoding='utf-8').write(src('novidades.json'))  # a Central da Resenha lê este arquivo
print('ok: dist/kings-leilao-claude.html, docs/index.html e server/worker.js')
