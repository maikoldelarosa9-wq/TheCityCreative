const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 10000;
const ADMIN_PASS = process.env.ADMIN_PASS || 'TCC';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(__dirname, 'postulaciones.json');

app.use(express.json());
if (fs.existsSync(PUBLIC_DIR)) {
  app.use(express.static(PUBLIC_DIR));
}

function readDB() {
  if (!fs.existsSync(DB_FILE)) return [];
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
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

const INDEX_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The City Creatives | Postulación Soporte</title>
<style>
:root{color-scheme:dark;--gold:#ffd27b;--cyan:#28d8f7;--pink:#f72bb6;--ok:#22c55e;--bad:#ef4444}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% 0,#173e36 0,#0b1920 32%,#0b0918 70%);color:#f6f5fa;font:16px system-ui,sans-serif;min-height:100vh}
main{max-width:780px;margin:auto;padding:28px 16px 70px}
.card{border:1px solid #ffffff20;border-radius:20px;background:#101724e8;box-shadow:0 14px 35px #0004;padding:24px;margin-bottom:16px}
.hero{border-color:#ffd27b55;text-align:center}
.banner{width:100%;max-height:220px;object-fit:cover;border-radius:14px;margin-bottom:14px;border:1px solid #ffffff22}
h1{margin:0 0 6px;color:var(--gold);font-size:clamp(24px,4vw,32px)}
.muted{color:#b9bfd1;font-size:14px}
.progress-wrap{margin-top:14px}
.progress-top{display:flex;justify-content:space-between;font-size:13px;color:#d1d4e0;margin-bottom:6px}
.bar{height:10px;background:#0b101b;border-radius:999px;overflow:hidden;border:1px solid #ffffff1a}
.fill{height:100%;width:0%;background:linear-gradient(90deg,var(--cyan),var(--pink));transition:width .2s}
.question h2{margin:0 0 10px;font-size:16px;color:#fff}
input,textarea{width:100%;background:#0b101b;border:1px solid #ffffff2a;border-radius:10px;padding:12px;color:#fff;font:inherit;outline:none}
input:focus,textarea:focus{border-color:var(--cyan)}
textarea{min-height:92px;resize:vertical}
.radios{display:flex;gap:14px;flex-wrap:wrap}
.radio-opt{display:inline-flex;align-items:center;gap:8px;background:#0b101b;border:1px solid #ffffff24;border-radius:10px;padding:10px 14px;cursor:pointer}
.radio-opt input{width:auto;margin:0}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
button{border:0;border-radius:10px;background:linear-gradient(100deg,#24cde9,#b83edc);color:#fff;padding:12px 20px;font-weight:700;cursor:pointer;font-size:14px}
.btn-sec{background:#ffffff16}
#status{margin-top:14px;font-weight:600;min-height:22px}
footer{text-align:center;color:#9699ad;font-size:12px;margin-top:20px}
</style>
</head>
<body>
<main>
  <div class="card hero">
    <img class="banner" src="https://media.discordapp.net/attachments/1366100160928677890/1567745614345801759/gg.png?ex=6aed4c61&is=6aebfae1&hm=12cb5697d04f34fb56b90f3780d5ab4d2ec375d79faa47106b57f764afa1a2ed&=&format=webp&quality=lossless&width=1280&height=960" alt="The City Creatives Banner">
    <h1>THE CITY CREATIVES</h1>
    <div class="muted">Formulario de Postulación — Soporte MTA:SA (12 preguntas)</div>
    <div class="progress-wrap">
      <div class="progress-top"><span>Progreso</span><strong id="pct">0%</strong></div>
      <div class="bar"><div class="fill" id="fill"></div></div>
    </div>
  </div>
  <form id="form">
    <div class="card question"><h2>1. Correo electrónico de contacto</h2><input name="q1" type="email" required placeholder="tu@correo.com"></div>
    <div class="card question"><h2>2. Edad</h2><input name="q2" type="text" required placeholder="Ej: 17 años"></div>
    <div class="card question"><h2>3. ¿Cuántas horas al día puedes dedicar al servidor?</h2><input name="q3" type="text" required placeholder="Ej: 3 a 5 horas"></div>
    <div class="card question"><h2>4. ¿Por qué quieres formar parte del Staff de Soporte?</h2><textarea name="q4" required></textarea></div>
    <div class="card question"><h2>5. ¿Has sido Staff en otro servidor de MTA:SA?</h2><textarea name="q5" required></textarea></div>
    <div class="card question"><h2>6. Describe tu experiencia previa como Staff</h2><textarea name="q6" required></textarea></div>
    <div class="card question"><h2>7. ¿Cómo manejas varios reportes o tickets al mismo tiempo?</h2><textarea name="q7" required></textarea></div>
    <div class="card question"><h2>8. ¿Qué haces si desconoces una regla o respuesta?</h2><textarea name="q8"></textarea></div>
    <div class="card question"><h2>9. ¿Por qué deberíamos seleccionarte?</h2><textarea name="q9" required></textarea></div>
    <div class="card question"><h2>10. ¿Cuánto tiempo llevas jugando en el servidor?</h2><input name="q10" type="text" required></div>
    <div class="card question"><h2>11. Algo extra que quieras añadir sobre tu postulación</h2><textarea name="q11"></textarea></div>
    <div class="card question">
      <h2>12. ¿Estás dispuesto a mantenerte activo y cumplir normativas?</h2>
      <div class="radios">
        <label class="radio-opt"><input type="radio" name="q12" value="Sí" required> Sí</label>
        <label class="radio-opt"><input type="radio" name="q12" value="No"> No</label>
      </div>
    </div>
    <div class="actions">
      <button type="submit">Enviar postulación</button>
      <button type="button" class="btn-sec" id="save">Descargar TXT</button>
    </div>
    <div id="status"></div>
  </form>
  <footer>THE CITY CREATIVES · STAFF SYSTEM</footer>
</main>
<script>
const f = document.getElementById('form');
const statusEl = document.getElementById('status');
function update() {
  const qs = [...f.querySelectorAll('.question')];
  const done = qs.filter(s => [...s.querySelectorAll('input,textarea')].some(x => x.type === 'radio' ? x.checked : x.value.trim())).length;
  const p = Math.round((done / qs.length) * 100);
  document.getElementById('pct').textContent = p + '%';
  document.getElementById('fill').style.width = p + '%';
}
f.addEventListener('input', update);
function buildTxt() {
  return 'THE CITY CREATIVES — POSTULACIÓN SOPORTE\\n\\n' +
    [...f.querySelectorAll('.question')].map(s => {
      const title = s.querySelector('h2').innerText;
      const checked = s.querySelector('input[type="radio"]:checked');
      const field = s.querySelector('input:not([type="radio"]),textarea');
      const val = checked ? checked.value : (field ? field.value.trim() : '');
      return title + '\\n' + (val || 'Sin responder');
    }).join('\\n\\n');
}
document.getElementById('save').onclick = () => {
  const blob = new Blob([buildTxt()], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'postulacion-TCC.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  statusEl.textContent = 'TXT descargado.';
};
f.onsubmit = async e => {
  e.preventDefault();
  statusEl.style.color = '#d1d4e0';
  statusEl.textContent = 'Enviando postulación...';
  try {
    const res = await fetch('/api/postulaciones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(f).entries()))
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      statusEl.style.color = 'var(--bad)';
      statusEl.textContent = data.error || 'No se pudo enviar.';
      return;
    }
    statusEl.style.color = 'var(--ok)';
    statusEl.textContent = 'Postulación enviada. Código: ' + data.id;
    f.reset();
    update();
  } catch {
    statusEl.style.color = 'var(--bad)';
    statusEl.textContent = 'Error de conexión.';
  }
};
</script>
</body>
</html>`;

const ADMIN_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The City Creatives | Panel Admin</title>
<style>
:root{color-scheme:dark;--gold:#ffd27b;--cyan:#28d8f7;--ok:#22c55e;--bad:#ef4444;--pend:#eab308}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% 0,#173e36 0,#0b1920 32%,#0b0918 70%);color:#f6f5fa;font:16px system-ui,sans-serif;min-height:100vh}
main{max-width:860px;margin:auto;padding:28px 16px 70px}
.card{border:1px solid #ffffff20;border-radius:20px;background:#101724e8;padding:22px;margin-bottom:16px}
.hero{border-color:#ffd27b55;text-align:center}
h1{margin:0 0 6px;color:var(--gold);font-size:clamp(24px,4vw,32px)}
h2{margin:0 0 12px;font-size:18px}
.muted{color:#b9bfd1;font-size:14px}
input{width:100%;background:#0b101b;border:1px solid #ffffff2a;border-radius:10px;padding:12px;color:#fff;font:inherit;outline:none;margin-bottom:12px}
button{border:0;border-radius:10px;background:linear-gradient(100deg,#24cde9,#b83edc);color:#fff;padding:10px 16px;font-weight:700;cursor:pointer;font-size:13px}
.btn-sec{background:#ffffff16}
.btn-ok{background:rgba(34,197,94,.2);color:var(--ok);border:1px solid rgba(34,197,94,.4)}
.btn-bad{background:rgba(239,68,68,.2);color:var(--bad);border:1px solid rgba(239,68,68,.4)}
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
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.hidden{display:none}
</style>
</head>
<body>
<main>
  <div class="card hero">
    <h1>PANEL ADMIN · THE CITY CREATIVES</h1>
    <div class="muted">Gestión de postulaciones para Soporte MTA:SA</div>
  </div>
  <div class="card" id="loginCard">
    <h2>Acceso Administrativo</h2>
    <input type="password" id="passInput" placeholder="Contraseña (TCC)">
    <button type="button" onclick="login()">Entrar</button>
    <p id="err" style="color:var(--bad);margin-top:10px"></p>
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
        <div style="display:flex;gap:8px">
          <button type="button" class="btn-sec" onclick="loadData()">Actualizar</button>
          <button type="button" class="btn-sec" onclick="logout()">Salir</button>
        </div>
      </div>
      <div id="list"></div>
    </div>
  </div>
</main>
<script>
let pass = localStorage.getItem('tcc_admin_pass') || '';
if (pass) {
  document.getElementById('passInput').value = pass;
  login();
}
function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
async function login() {
  pass = document.getElementById('passInput').value.trim();
  const res = await fetch('/api/postulaciones', { headers: { 'x-admin-pass': pass } });
  if (!res.ok) {
    document.getElementById('err').textContent = 'Contraseña incorrecta';
    return;
  }
  localStorage.setItem('tcc_admin_pass', pass);
  document.getElementById('loginCard').classList.add('hidden');
  document.getElementById('panel').classList.remove('hidden');
  render(await res.json());
}
function logout() {
  localStorage.removeItem('tcc_admin_pass');
  location.reload();
}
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
  if (!items.length) {
    list.innerHTML = '<p class="muted">Todavía no han llegado postulaciones.</p>';
    return;
  }
  list.innerHTML = items.map(a => \`
    <div class="item">
      <div class="head">
        <div><strong style="color:var(--gold)">\${esc(a.id)}</strong> · \${esc(a.q1)} <span class="muted">(\${esc(a.createdAt)})</span></div>
        <span class="badge \${esc(a.status)}">\${esc(a.status)}</span>
      </div>
      <div class="ans"><strong>1. Correo:</strong> \${esc(a.q1)}
<strong>2. Edad:</strong> \${esc(a.q2)} | <strong>3. Horas/día:</strong> \${esc(a.q3)} | <strong>10. Tiempo:</strong> \${esc(a.q10)} | <strong>12. Activo:</strong> \${esc(a.q12)}
<strong>4. Motivo:</strong> \${esc(a.q4)}
<strong>5. MTA:SA:</strong> \${esc(a.q5)}
<strong>6. Experiencia:</strong> \${esc(a.q6)}
<strong>7. Reportes:</strong> \${esc(a.q7)}
<strong>8. Reglas:</strong> \${esc(a.q8 || 'Sin responder')}
<strong>9. Selección:</strong> \${esc(a.q9)}
<strong>11. Extra:</strong> \${esc(a.q11 || 'Sin responder')}</div>
      <div class="actions">
        <button class="btn-ok" type="button" onclick="setStatus('\${a.id}','Aceptada')">Aceptar</button>
        <button class="btn-bad" type="button" onclick="setStatus('\${a.id}','Rechazada')">Rechazar</button>
        <button class="btn-sec" type="button" onclick="setStatus('\${a.id}','Pendiente')">Pendiente</button>
        <button class="btn-sec" type="button" onclick="removeItem('\${a.id}')">Eliminar</button>
      </div>
    </div>
  \`).join('');
}
</script>
</body>
</html>`;

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, service: 'TCC Staff Web' });
});

app.get('/', (req, res) => {
  const file = path.join(PUBLIC_DIR, 'index.html');
  if (fs.existsSync(file)) return res.sendFile(file);
  res.type('html').send(INDEX_HTML);
});

app.get('/admin.html', (req, res) => {
  const file = path.join(PUBLIC_DIR, 'admin.html');
  if (fs.existsSync(file)) return res.sendFile(file);
  res.type('html').send(ADMIN_HTML);
});

app.post('/api/postulaciones', (req, res) => {
  const b = req.body || {};
  if (!b.q1 || !b.q2) {
    return res.status(400).json({ error: 'Completa al menos correo y edad.' });
  }
  const db = readDB();
  const id = '#TCC-' + String(db.length + 1).padStart(4, '0');
  const nueva = {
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
  };
  db.unshift(nueva);
  writeDB(db);
  res.json({ ok: true, id });
});

app.get('/api/postulaciones', authAdmin, (req, res) => {
  res.json(readDB());
});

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

app.listen(PORT, () => {
  console.log('TCC listo en puerto ' + PORT);
});
