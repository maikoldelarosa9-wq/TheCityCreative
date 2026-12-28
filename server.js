const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 10000;
const ADMIN_PASS = process.env.ADMIN_PASS || 'TCC';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(__dirname, 'postulaciones.json');
const CFG_FILE = path.join(__dirname, 'config.json');

const BASE_PATH = '/thecity';
const ALLOWED_STATUS = new Set(['Pendiente', 'Aceptada', 'Rechazada']);

app.use(express.json());
app.use(express.static(__dirname, { index: false }));
if (fs.existsSync(PUBLIC_DIR)) {
  app.use(express.static(PUBLIC_DIR, { index: false }));
}

function readDB() {
  if (!fs.existsSync(DB_FILE)) return [];
  try {
    const d = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

function writeDB(d) {
  fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2), 'utf8');
}

function readConfig() {
  const fallback = { staffOpen: true, nextNumber: 1 };
  if (!fs.existsSync(CFG_FILE)) return fallback;
  try {
    const c = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
    const nextNumber =
      Number.isInteger(c.nextNumber) && c.nextNumber >= 1 ? c.nextNumber : 1;
    return { staffOpen: c.staffOpen !== false, nextNumber };
  } catch {
    return fallback;
  }
}

function writeConfig(c) {
  const current = readConfig();
  const merged = {
    staffOpen: c.staffOpen !== undefined ? Boolean(c.staffOpen) : current.staffOpen,
    nextNumber:
      Number.isInteger(c.nextNumber) && c.nextNumber >= 1
        ? c.nextNumber
        : current.nextNumber
  };
  fs.writeFileSync(CFG_FILE, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

function authAdmin(req, res, next) {
  if (req.headers['x-admin-pass'] !== ADMIN_PASS) {
    return res.status(401).json({ error: 'Acceso denegado' });
  }
  next();
}

function sendPage(res, name) {
  const p1 = path.join(PUBLIC_DIR, name);
  const p2 = path.join(__dirname, name);
  if (fs.existsSync(p1)) return res.sendFile(p1);
  if (fs.existsSync(p2)) return res.sendFile(p2);
  res.status(404).send('Falta ' + name);
}

app.get('/health', (req, res) => res.json({ ok: true, service: 'thecity' }));
app.get('/', (req, res) => res.redirect(BASE_PATH));
app.get(BASE_PATH, (req, res) => sendPage(res, 'index.html'));
app.get(`${BASE_PATH}/postular`, (req, res) => sendPage(res, 'postular.html'));
app.get(`${BASE_PATH}/admin`, (req, res) => sendPage(res, 'admin.html'));

app.get('/api/config', (req, res) => {
  const cfg = readConfig();
  res.json({ staffOpen: cfg.staffOpen });
});

app.put('/api/config', authAdmin, (req, res) => {
  const staffOpen = Boolean(req.body?.staffOpen);
  const updated = writeConfig({ staffOpen });
  res.json({ ok: true, staffOpen: updated.staffOpen });
});

app.post('/api/postulaciones', (req, res) => {
  const cfg = readConfig();
  if (!cfg.staffOpen) {
    return res.status(403).json({ error: 'Las postulaciones están cerradas.' });
  }
  const b = req.body || {};
  if (!b.q1 || !b.q2) {
    return res.status(400).json({ error: 'Completa correo y edad.' });
  }

  const db = readDB();
  const maxExisting = db.reduce((max, item) => {
    const match = String(item.id || '').match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);

  const num = Math.max(cfg.nextNumber, maxExisting + 1);
  const id = `POSTULACION ${num}`;
  writeConfig({ nextNumber: num + 1 });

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
  const nextStatus = String(req.body?.status || '').trim();
  if (!ALLOWED_STATUS.has(nextStatus)) {
    return res.status(400).json({ error: 'Estado no válido' });
  }
  const targetId = decodeURIComponent(req.params.id);
  const db = readDB();
  const item = db.find(x => x.id === targetId);
  if (!item) return res.status(404).json({ error: 'No encontrada' });

  item.status = nextStatus;
  writeDB(db);
  res.json({ ok: true, id: item.id, status: item.status });
});

app.delete('/api/postulaciones/:id', authAdmin, (req, res) => {
  const targetId = decodeURIComponent(req.params.id);
  const db = readDB();
  const filtered = db.filter(x => x.id !== targetId);
  if (filtered.length === db.length) {
    return res.status(404).json({ error: 'No encontrada' });
  }
  writeDB(filtered);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log('thecity corriendo en puerto ' + PORT));
