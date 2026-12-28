const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 10000;

const PANEL_USER = String(process.env.PANEL_USER || 'Mafia').trim();
const PANEL_PASS = String(process.env.PANEL_PASS || '0111').trim();
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'postulaciones.json');
const CFG_FILE = path.join(DATA_DIR, 'config.json');
const LOGS_FILE = path.join(DATA_DIR, 'logs.json');

const BASE_PATH = '/thecity';
const ALLOWED_STATUS = new Set(['Pendiente', 'Aceptada', 'Rechazada']);
const ALLOWED_TYPES = new Set(['staff', 'whitelist']);
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12;

app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

app.use((req, res, next) => {
  const cleanUrl = decodeURIComponent(req.path || '').toLowerCase();
  if (
    cleanUrl.endsWith('.json') ||
    cleanUrl.endsWith('.js') ||
    cleanUrl.endsWith('.env') ||
    cleanUrl.includes('/data/') ||
    /(^|\/)\./.test(cleanUrl)
  ) {
    return res.status(403).json({ error: 'Acceso denegado' });
  }
  next();
});

const loginAttempts = new Map();
function checkRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = loginAttempts.get(ip) || { count: 0, resetAt: now + 60_000 };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60_000;
  }
  entry.count += 1;
  loginAttempts.set(ip, entry);
  if (entry.count > 40) {
    return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' });
  }
  next();
}

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function getBearerToken(req) {
  const auth = String(req.headers['authorization'] || '');
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function nowRD() {
  return new Date().toLocaleString('es-DO', {
    timeZone: 'America/Santo_Domingo',
    hour12: true
  });
}

function safeReadJsonArray(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(filePath, data) {
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(tmpPath, payload, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    try {
      fs.writeFileSync(filePath, payload, 'utf8');
    } catch (err2) {
      console.error('Error escribiendo ' + path.basename(filePath) + ':', err2.message);
    } finally {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {}
    }
  }
}

function migrateLegacyData() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const pairs = [
    ['postulaciones.json', DB_FILE],
    ['config.json', CFG_FILE],
    ['logs.json', LOGS_FILE]
  ];
  for (const [oldName, newPath] of pairs) {
    const oldPath = path.join(__dirname, oldName);
    if (fs.existsSync(oldPath) && !fs.existsSync(newPath)) {
      try {
        fs.copyFileSync(oldPath, newPath);
      } catch {}
    }
  }
}

function readDB() {
  return safeReadJsonArray(DB_FILE, []).map(item => ({
    ...item,
    type: ALLOWED_TYPES.has(String(item.type || '').toLowerCase())
      ? String(item.type).toLowerCase()
      : 'staff'
  }));
}

function writeDB(d) {
  safeWriteJson(DB_FILE, d);
}

function readConfig() {
  const fallback = { staffOpen: true, whitelistOpen: false, nextNumber: 1 };
  try {
    if (!fs.existsSync(CFG_FILE)) return fallback;
    const c = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
    const nextNumber =
      Number.isInteger(c.nextNumber) && c.nextNumber >= 1 ? c.nextNumber : 1;
    return {
      staffOpen: c.staffOpen !== false,
      whitelistOpen: false,
      nextNumber
    };
  } catch {
    return fallback;
  }
}

function writeConfig(c) {
  const current = readConfig();
  const merged = {
    staffOpen: c.staffOpen !== undefined ? Boolean(c.staffOpen) : current.staffOpen,
    whitelistOpen: false,
    nextNumber:
      Number.isInteger(c.nextNumber) && c.nextNumber >= 1
        ? c.nextNumber
        : current.nextNumber
  };
  safeWriteJson(CFG_FILE, merged);
  return merged;
}

function readLogs() {
  return safeReadJsonArray(LOGS_FILE, []);
}

function pushLog(actor, action, targetId) {
  const logs = readLogs();
  logs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actor,
    action,
    targetId,
    createdAt: nowRD()
  });
  safeWriteJson(LOGS_FILE, logs.slice(0, 500));
}

function authPanel(req, res, next) {
  const data = verifyToken(getBearerToken(req));
  if (!data || data.role !== 'mafia') {
    return res.status(401).json({ error: 'Acceso denegado' });
  }
  req.panelActor = { username: PANEL_USER };
  next();
}

if (fs.existsSync(PUBLIC_DIR)) {
  app.use(
    express.static(PUBLIC_DIR, {
      index: false,
      etag: false,
      maxAge: 0,
      setHeaders(res, filePath) {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      }
    })
  );
}

function sendPage(res, name) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const p2 = path.join(__dirname, name);
  const p1 = path.join(PUBLIC_DIR, name);
  if (fs.existsSync(p2)) return res.type('html').sendFile(p2);
  if (fs.existsSync(p1)) return res.type('html').sendFile(p1);
  res.status(404).send('Falta ' + name);
}

migrateLegacyData();

app.get('/health', (req, res) => res.json({ ok: true, service: 'thecity' }));
app.get('/', (req, res) => res.redirect(BASE_PATH));
app.get(BASE_PATH, (req, res) => sendPage(res, 'index.html'));
app.get(`${BASE_PATH}/postular`, (req, res) => sendPage(res, 'postular.html'));
app.get(`${BASE_PATH}/whitelist`, (req, res) => sendPage(res, 'whitelist.html'));
app.get(`${BASE_PATH}/normativa`, (req, res) => sendPage(res, 'normativa.html'));
app.get(`${BASE_PATH}/equipo`, (req, res) => sendPage(res, 'equipo.html'));
app.get(`${BASE_PATH}/admin`, (req, res) => res.redirect(`${BASE_PATH}/tcc`));
app.get(`${BASE_PATH}/tcc`, (req, res) => sendPage(res, 'tcc.html'));

function handleLogin(req, res) {
  const user = String(req.body?.username || '').trim();
  const pass = String(req.body?.password || '').trim();

  if (
    user.toLowerCase() !== PANEL_USER.toLowerCase() ||
    !safeEqual(pass, PANEL_PASS)
  ) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const token = signToken({ role: 'mafia', exp: Date.now() + TOKEN_TTL_MS });
  res.json({ ok: true, token, username: PANEL_USER });
}

app.post('/api/auth/login', checkRateLimit, handleLogin);
app.post('/api/tcc/login', checkRateLimit, handleLogin);

app.get('/api/logs', authPanel, (req, res) => res.json(readLogs()));
app.get('/api/tcc/logs', authPanel, (req, res) => res.json(readLogs()));

function clearLogsHandler(req, res) {
  const prevCount = readLogs().length;
  const fresh = [{
    id: `${Date.now()}-clear`,
    actor: req.panelActor.username,
    action: `Limpió logs (${prevCount} previos)`,
    targetId: 'logs.json',
    createdAt: nowRD()
  }];
  safeWriteJson(LOGS_FILE, fresh);
  res.json({ ok: true, cleared: prevCount });
}

app.delete('/api/logs', authPanel, clearLogsHandler);
app.delete('/api/tcc/logs', authPanel, clearLogsHandler);

app.get('/api/config', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const cfg = readConfig();
  res.json({ staffOpen: cfg.staffOpen, whitelistOpen: false });
});

app.put('/api/config', authPanel, (req, res) => {
  const current = readConfig();
  const staffOpen = req.body?.staffOpen !== undefined ? Boolean(req.body.staffOpen) : current.staffOpen;
  const updated = writeConfig({ staffOpen, whitelistOpen: false });
  if (req.body?.staffOpen !== undefined && staffOpen !== current.staffOpen) {
    pushLog(req.panelActor.username, staffOpen ? 'Abrió Staff' : 'Cerró Staff', 'config');
  }
  res.json({ ok: true, staffOpen: updated.staffOpen, whitelistOpen: false });
});

app.post('/api/postulaciones', (req, res) => {
  const cfg = readConfig();
  const b = req.body || {};
  const rawType = String(b.type || 'staff').toLowerCase();
  const type = ALLOWED_TYPES.has(rawType) ? rawType : 'staff';
  if (type === 'whitelist') return res.status(403).json({ error: 'La Whitelist está en Coming Soon.' });
  if (!cfg.staffOpen) return res.status(403).json({ error: 'Las postulaciones de Staff están cerradas.' });
  if (!b.q1 || !b.q2) return res.status(400).json({ error: 'Completa correo y edad.' });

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
    type,
    status: 'Pendiente',
    createdAt: nowRD(),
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
  res.json({ ok: true, id, type });
});

function listPostulaciones(req, res) {
  const filterType = String(req.query?.type || '').toLowerCase();
  const rows = readDB();
  if (ALLOWED_TYPES.has(filterType)) return res.json(rows.filter(r => r.type === filterType));
  res.json(rows);
}

function patchPostulacion(req, res) {
  const nextStatus = String(req.body?.status || '').trim();
  if (!ALLOWED_STATUS.has(nextStatus)) return res.status(400).json({ error: 'Estado no válido' });
  const targetId = decodeURIComponent(req.params.id);
  const db = readDB();
  const item = db.find(x => x.id === targetId);
  if (!item) return res.status(404).json({ error: 'No encontrada' });
  item.status = nextStatus;
  writeDB(db);
  pushLog(req.panelActor.username, `Marcó ${nextStatus} (${item.type})`, item.id);
  res.json({ ok: true, id: item.id, status: item.status, type: item.type });
}

function deletePostulacion(req, res) {
  const targetId = decodeURIComponent(req.params.id);
  const db = readDB();
  const found = db.find(x => x.id === targetId);
  const filtered = db.filter(x => x.id !== targetId);
  if (filtered.length === db.length) return res.status(404).json({ error: 'No encontrada' });
  writeDB(filtered);
  pushLog(req.panelActor.username, `Eliminó (${found?.type || 'staff'})`, targetId);
  res.json({ ok: true });
}

app.get('/api/postulaciones', authPanel, listPostulaciones);
app.patch('/api/postulaciones/:id', authPanel, patchPostulacion);
app.delete('/api/postulaciones/:id', authPanel, deletePostulacion);

app.get('/api/tcc/postulaciones', authPanel, listPostulaciones);
app.patch('/api/tcc/postulaciones/:id', authPanel, patchPostulacion);
app.delete('/api/tcc/postulaciones/:id', authPanel, deletePostulacion);

process.on('uncaughtException', err => console.error('uncaughtException:', err));
process.on('unhandledRejection', err => console.error('unhandledRejection:', err));

const server = app.listen(PORT, '0.0.0.0', () => console.log('thecity corriendo en puerto ' + PORT));
server.on('error', err => {
  console.error('Error al iniciar servidor:', err);
  process.exit(1);
});
