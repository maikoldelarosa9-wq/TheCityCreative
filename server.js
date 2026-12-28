const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASS = (process.env.ADMIN_PASS || 'TCC').trim();

const CONFIG_PATH = path.join(__dirname, 'config.json');
const POSTULACIONES_PATH = path.join(__dirname, 'postulaciones.json');

app.use(express.json());
app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, 'public')));

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function sendPage(res, filename) {
  const rootFile = path.join(__dirname, filename);
  const publicFile = path.join(__dirname, 'public', filename);
  if (fs.existsSync(rootFile)) return res.sendFile(rootFile);
  if (fs.existsSync(publicFile)) return res.sendFile(publicFile);
  return res.status(404).send(`No se encontró ${filename}`);
}

function checkAdmin(req, res, next) {
  const pass = String(req.headers['x-admin-pass'] || '').trim();
  if (pass !== ADMIN_PASS) {
    return res.status(401).json({ error: 'Clave de administrador incorrecta' });
  }
  return next();
}

// Rutas limpias
app.get('/', (req, res) => res.redirect('/thecity'));
app.get('/thecity', (req, res) => sendPage(res, 'index.html'));
app.get('/thecity/postular', (req, res) => sendPage(res, 'postular.html'));
app.get('/thecity/admin', (req, res) => sendPage(res, 'admin.html'));

// API Config (soporta /api/config y /thecity/api/config)
function getConfigHandler(req, res) {
  const config = readJson(CONFIG_PATH, { staffOpen: true });
  res.json({ staffOpen: config.staffOpen !== false });
}

function setConfigHandler(req, res) {
  const current = readJson(CONFIG_PATH, { staffOpen: true });
  const nextOpen =
    typeof req.body?.staffOpen === 'boolean'
      ? req.body.staffOpen
      : !current.staffOpen;
  const updated = { ...current, staffOpen: nextOpen };
  writeJson(CONFIG_PATH, updated);
  res.json(updated);
}

app.get('/api/config', getConfigHandler);
app.get('/thecity/api/config', getConfigHandler);
app.post('/api/config', checkAdmin, setConfigHandler);
app.post('/thecity/api/config', checkAdmin, setConfigHandler);
app.put('/api/config', checkAdmin, setConfigHandler);
app.put('/thecity/api/config', checkAdmin, setConfigHandler);

// API Postulaciones
app.get('/api/postulaciones', checkAdmin, (req, res) => {
  res.json(readJson(POSTULACIONES_PATH, []));
});

app.post('/api/postulaciones', (req, res) => {
  const cfg = readJson(CONFIG_PATH, { staffOpen: true });
  if (cfg.staffOpen === false) {
    return res.status(403).json({ error: 'La convocatoria está cerrada' });
  }
  const list = readJson(POSTULACIONES_PATH, []);
  const entry = {
    id: list.length + 1,
    createdAt: new Date().toISOString(),
    ...req.body
  };
  list.push(entry);
  writeJson(POSTULACIONES_PATH, list);
  res.status(201).json(entry);
});

app.listen(PORT, () => {
  console.log(`TCC | WEB corriendo en puerto ${PORT}`);
});
