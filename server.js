const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 10000;
const ADMIN_PASS = process.env.ADMIN_PASS || 'TCC';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(__dirname, 'postulaciones.json');

app.use(express.json());
app.use(express.static(__dirname));
if (fs.existsSync(PUBLIC_DIR)) app.use(express.static(PUBLIC_DIR));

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

function authAdmin(req, res, next) {
  if (req.headers['x-admin-pass'] !== ADMIN_PASS) {
    return res.status(401).json({ error: 'Contraseña incorrecta' });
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

app.get('/health', (req, res) => res.json({ ok: true }));
app.get('/', (req, res) => sendPage(res, 'index.html'));
app.get('/postular.html', (req, res) => sendPage(res, 'postular.html'));
app.get('/admin.html', (req, res) => sendPage(res, 'admin.html'));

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

app.listen(PORT, () => console.log('TCC en puerto ' + PORT));
