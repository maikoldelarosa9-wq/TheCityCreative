const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 10000;
const ADMIN_PASS = process.env.ADMIN_PASS || 'TCC';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(__dirname, 'postulaciones.json');

const LOGO_SRC = '/LOGO_GIRATORIO_GORRO.gif';
const BANNER_SRC = '/BANNER_PERFIL_NAVIDAD.gif';

app.use(express.json());
app.use(express.static(__dirname));
if (fs.existsSync(PUBLIC_DIR)) {
  app.use(express.static(PUBLIC_DIR));
}

function readDB() {
  if (!fs.existsSync(DB_FILE)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function authAdmin(req, res, next) {
  if (req.headers['x-admin-pass'] !== ADMIN_PASS) {
    return res.status(401).json({ error: 'Contraseña incorrecta' });
  }
  next();
}

function pageShell(title, subtitle, bodyHtml) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
:root{color-scheme:dark;--gold:#ffd27b;--cyan:#28d8f7;--pink:#f72bb6;--ok:#22c55e;--bad:#ef4444;--pend:#eab308}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% 0,#173e36 0,#0b1920 32%,#0b0918 70%);color:#f6f5fa;font:16px system-ui,sans-serif;min-height:100vh}
main{max-width:840px;margin:auto;padding:28px 16px 70px}
.card{border:1px solid #ffffff20;border-radius:20px;background:#101724e8;box-shadow:0 14px 35px #0004;padding:22px;margin-bottom:16px}
.hero{border-color:#ffd27b55;text-align:center}
.banner{width:100%;max-height:230px;object-fit:cover;border-radius:14px;margin-bottom:14px;border:1px solid #ffd27b44}
.brand-row{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:6px;flex-wrap:wrap}
.logo{width:56px;height:56px;object-fit:cover;border-radius:50%;border:2px solid var(--gold)}
h1{margin:0;color:var(--gold);font-size:clamp(24px,4vw,32px)}
h2{margin:0 0 10px;font-size:16px}
.muted{color:#b9bfd1;font-size:14px}
.bar{height:10px;background:#0b101b;border-radius:999px;overflow:hidden;border:1px solid #ffffff1a;margin-top:6px}
.fill{height:100%;width:0;background:linear-gradient(90deg,var(--cyan),var(--pink));transition:width .2s}
input,textarea{width:100%;background:#0b101b;border:1px solid #ffffff2a;border-radius:10px;padding:12px;color:#fff;font:inherit;outline:none}
textarea{min-height:90px;resize:vertical}
.radios{display:flex;gap:12px;flex-wrap:wrap}
.radio-opt{display:inline-flex;align-items:center;gap:8px;background:#0b101b;border:1px solid #ffffff24;border-radius:10px;padding:10px 14px;cursor:pointer}
.radio-opt input{width:auto;margin:0}
button{border:0;border-radius:10px;background:linear-gradient(100deg,#24cde9,#b83edc);color:#fff;padding:11px 18px;font-weight:700;cursor:pointer;font-size:14px}
.btn-sec{background:#ffffff16}
.btn-ok{background:rgba(34,197,94,.2);color:var(--ok);border:1px solid rgba(34,197,94,.4)}
.btn-bad{background:rgba(239,68,68,.2);color:var(--bad);border:1px solid rgba(239,68,68,.4)}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:16px}
.stat{background:#0b101b;border:1px solid #ffffff1a;border-radius:14px;padding:14px;text-align:center}
.stat b{display:block;font-size:24px;color:var(--gold)}
.item{background:#0b101b;border:1px solid #ffffff1c;border-radius:16px;padding:16px;margin-bottom:12px}
.head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.badge{padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700}
.Pendiente{background:rgba(234,179,8,.18);color:var(--pend)}
.Aceptada{background:rgba(34,197,94,.18);color:var(--ok)}
.Rechazada{background:rgba(239,68,68,.18);color:var(--bad)}
.ans{color:#d1d4e0;font-size:14px;line-height:1.55;white-space:pre-line}
.hidden{display:none}
footer{text-align:center;color:#9699ad;font-size:12px;margin-top:20px}
</style>
</head>
<body>
<main>
  <div class="card hero">
    <img class="banner" src="${BANNER_SRC}" alt="The City Creatives Banner">
    <div class="brand-row">
      <img class="logo" src="${LOGO_SRC}" alt="Logo TCC">
      <h1>${title}</h1>
    </div>
    <div class="muted">${subtitle}</div>
  </div>
  ${bodyHtml}
  <footer>THE CITY CREATIVES · STAFF SYSTEM</footer>
</main>
</body>
</html>`;
}

const INDEX_HTML = pageShell(
  'THE CITY CREATIVES',
  'Formulario de Postulación — Soporte MTA:SA (12 preguntas)',
  `<div class="card">
    <div class="head" style="margin:0"><span>Progreso</span><strong id="pct">0%</strong></div>
    <div class="bar"><div class="fill" id="fill"></div></div>
  </div>
  <form id="form">
    <div class="card question"><h2>1. Correo electrónico de contacto</h2><input name="q1" type="email" required></div>
    <div class="card question"><h2>2. Edad</h2><input name="q2" required></div>
    <div class="card question"><h2>3. ¿Cuántas horas al día puedes dedicar?</h2><input name="q3" required></div>
    <div class="card question"><h2>4. ¿Por qué quieres ser Staff de Soporte?</h2><textarea name="q4" required></textarea></div>
    <div class="card question"><h2>5. ¿Has sido Staff en otro MTA:SA?</h2><textarea name="q5" required></textarea></div>
    <div class="card question"><h2>6. Describe tu experiencia previa</h2><textarea name="q6" required></textarea></div>
    <div class="card question"><h2>7. ¿Cómo manejas varios tickets a la vez?</h2><textarea name="q7" required></textarea></div>
    <div class="card question"><h2>8. ¿Qué haces si desconoces una regla?</h2><textarea name="q8"></textarea></div>
    <div class="card question"><h2>9. ¿Por qué deberíamos seleccionarte?</h2><textarea name="q9" required></textarea></div>
    <div class="card question"><h2>10. Tiempo jugando en el servidor</h2><input name="q10" required></div>
    <div class="card question"><h2>11. Extra</h2><textarea name="q11"></textarea></div>
    <div class="card question">
      <h2>12. ¿Cumplirás normativas y actividad?</h2>
      <div class="radios">
        <label class="radio-opt"><input type="radio" name="q12" value="Sí" required> Sí</label>
        <label class="radio-opt"><input type="radio" name="q12" value="No"> No</label>
      </div>
    </div>
    <div class="actions">
      <button type="submit">Enviar postulación</button>
      <a href="/admin.html"><button type="button" class="btn-sec">Panel Admin</button></a>
    </div>
    <p id="status" style="font-weight:700"></p>
  </form>
  <script>
    const f = document.getElementById('form');
    const st = document.getElementById('status');
    function update() {
      const qs = [...f.querySelectorAll('.question')];
      const done = qs.filter(s => [...s.querySelectorAll('input,textarea')].some(x => x.type === 'radio' ? x.checked : x.value.trim())).length;
      const p = Math.round((done / qs.length) * 100);
      document.getElementById('pct').textContent = p + '%';
      document.getElementById('fill').style.width = p + '%';
    }
    f.addEventListener('input', update);
    f.onsubmit = async e => {
      e.preventDefault();
      st.style.color = '#ffd27b';
      st.textContent = 'Enviando...';
      const res = await fetch('/api/postulaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(f).entries()))
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { st.style.color = 'var(--bad)'; st.textContent = data.error || 'Error'; return; }
      st.style.color = 'var(--ok)';
      st.textContent = 'Enviada. Código: ' + data.id;
      f.reset();
      update();
    };
  </script>`
);

const ADMIN_HTML = pageShell(
  'PANEL ADMIN · TCC',
  'Gestión de postulaciones para Soporte MTA:SA',
  `<div class="card" id="loginCard">
    <h2>Acceso Administrativo</h2>
    <input type="password" id="passInput" placeholder="Contraseña (TCC)">
    <div class="actions"><button type="button" onclick="login()">Entrar</button></div>
    <p id="err" style="color:var(--bad)"></p>
  </div>
  <div id="panel" class="hidden">
    <div class="stats">
      <div class="stat"><b id="sTotal">0</b><span class="muted">Total</span></div>
      <div class="stat"><b id="sPend">0</b><span class="muted">Pendientes</span></div>
      <div class="stat"><b id="sOk">0</b><span class="muted">Aceptadas</span></div>
      <div class="stat"><b id="sBad">0</b><span class="muted">Rechazadas</span></div>
    </div>
    <div class="card">
      <div class="head">
        <h2 style="margin:0">Postulaciones recibidas</h2>
        <div class="actions" style="margin:0">
          <button type="button" class="btn-sec" onclick="loadData()">Actualizar</button>
          <button type="button" class="btn-sec" onclick="logout()">Salir</button>
        </div>
      </div>
      <div id="list"></div>
    </div>
  </div>
  <script>
    let pass = localStorage.getItem('tcc_admin_pass') || '';
    if (pass) { document.getElementById('passInput').value = pass; login(); }
    const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    async function login() {
      pass = document.getElementById('passInput').value.trim();
      const res = await fetch('/api/postulaciones', { headers: { 'x-admin-pass': pass } });
      if (!res.ok) { document.getElementById('err').textContent = 'Contraseña incorrecta'; return; }
      localStorage.setItem('tcc_admin_pass', pass);
      document.getElementById('loginCard').classList.add('hidden');
      document.getElementById('panel').classList.remove('hidden');
      render(await res.json());
    }
    function logout() { localStorage.removeItem('tcc_admin_pass'); location.reload(); }
    async function loadData() {
      const res = await fetch('/api/postulaciones', { headers: { 'x-admin-pass': pass } });
      if (res.ok) render(await res.json());
    }
    async function setStatus(id, status) {
      await fetch('/api/postulaciones/' + encodeURIComponent(id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-pass': pass },
        body: JSON.stringify({ status })
      });
      loadData();
    }
    async function removeItem(id) {
      if (!confirm('¿Eliminar ' + id + '?')) return;
      await fetch('/api/postulaciones/' + encodeURIComponent(id), {
        method: 'DELETE',
        headers: { 'x-admin-pass': pass }
      });
      loadData();
    }
    function render(items) {
      document.getElementById('sTotal').textContent = items.length;
      document.getElementById('sPend').textContent = items.filter(x => x.status === 'Pendiente').length;
      document.getElementById('sOk').textContent = items.filter(x => x.status === 'Aceptada').length;
      document.getElementById('sBad').textContent = items.filter(x => x.status === 'Rechazada').length;
      const list = document.getElementById('list');
      if (!items.length) { list.innerHTML = '<p class="muted">Sin postulaciones todavía.</p>'; return; }
      list.innerHTML = items.map(a =>
        '<div class="item">' +
          '<div class="head"><div><strong style="color:var(--gold)">' + esc(a.id) + '</strong> · ' + esc(a.q1) + ' <span class="muted">(' + esc(a.createdAt) + ')</span></div><span class="badge ' + esc(a.status) + '">' + esc(a.status) + '</span></div>' +
          '<div class="ans">Edad: ' + esc(a.q2) + ' | Horas: ' + esc(a.q3) + ' | Tiempo: ' + esc(a.q10) + ' | Activo: ' + esc(a.q12) +
          '\nMotivo: ' + esc(a.q4) + '\nMTA:SA: ' + esc(a.q5) + '\nExperiencia: ' + esc(a.q6) + '\nTickets: ' + esc(a.q7) +
          '\nReglas: ' + esc(a.q8 || '-') + '\nSelección: ' + esc(a.q9) + '\nExtra: ' + esc(a.q11 || '-') + '</div>' +
          '<div class="actions">' +
            '<button class="btn-ok" onclick="setStatus(\'' + a.id + '\',\'Aceptada\')">Aceptar</button>' +
            '<button class="btn-bad" onclick="setStatus(\'' + a.id + '\',\'Rechazada\')">Rechazar</button>' +
            '<button class="btn-sec" onclick="setStatus(\'' + a.id + '\',\'Pendiente\')">Pendiente</button>' +
            '<button class="btn-sec" onclick="removeItem(\'' + a.id + '\')">Eliminar</button>' +
          '</div>' +
        '</div>'
      ).join('');
    }
  </script>`
);

app.get('/health', (req, res) => res.json({ ok: true, service: 'TCC Staff Web' }));
app.get('/', (req, res) => res.type('html').send(INDEX_HTML));
app.get('/admin.html', (req, res) => res.type('html').send(ADMIN_HTML));

app.post('/api/postulaciones', (req, res) => {
  const b = req.body || {};
  if (!b.q1 || !b.q2) return res.status(400).json({ error: 'Completa correo y edad.' });
  const db = readDB();
  const id = '#TCC-' + String(db.length + 1).padStart(4, '0');
  db.unshift({
    id,
    status: 'Pendiente',
    createdAt: new Date().toLocaleString('es-DO'),
    q1: String(b.q1 || '').trim(),
    q2: String(b.q2 || '').trim(),
    q3: String(b.q3 || '').trim(),
    q4: String(b.q4 || '').trim(),
    q5: String(b.q5 || '').trim(),
    q6: String(b.q6 || '').trim(),
    q7: String(b.q7 || '').trim(),
    q8: String(b.q8 || '').trim(),
    q9: String(b.q9 || '').trim(),
    q10: String(b.q10 || '').trim(),
    q11: String(b.q11 || '').trim(),
    q12: String(b.q12 || '').trim()
  });
  writeDB(db);
  res.json({ ok: true, id });
});

app.get('/api/postulaciones', authAdmin, (req, res) => res.json(readDB()));

app.patch('/api/postulaciones/:id', authAdmin, (req, res) => {
  const db = readDB();
  const item = db.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'No encontrada' });
  item.status = req.body?.status || 'Pendiente';
  writeDB(db);
  res.json({ ok: true });
});

app.delete('/api/postulaciones/:id', authAdmin, (req, res) => {
  writeDB(readDB().filter(x => x.id !== req.params.id));
  res.json({ ok: true });
});

app.listen(PORT, () => console.log('TCC listo en puerto ' + PORT));
