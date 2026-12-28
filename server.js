const ADMINS_FILE = path.join(__dirname, 'admins.json');
const LOGS_FILE = path.join(__dirname, 'logs.json');

function readAdmins() {
  if (!fs.existsSync(ADMINS_FILE)) return [];
  try {
    const d = JSON.parse(fs.readFileSync(ADMINS_FILE, 'utf8'));
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

function writeAdmins(d) {
  fs.writeFileSync(ADMINS_FILE, JSON.stringify(d, null, 2), 'utf8');
}

function readLogs() {
  if (!fs.existsSync(LOGS_FILE)) return [];
  try {
    const d = JSON.parse(fs.readFileSync(LOGS_FILE, 'utf8'));
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

function nowRD() {
  return new Date().toLocaleString('es-DO', {
    timeZone: 'America/Santo_Domingo',
    hour12: true
  });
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
  fs.writeFileSync(LOGS_FILE, JSON.stringify(logs.slice(0, 500), null, 2), 'utf8');
}

function resolveActor(req) {
  const user = String(req.headers['x-admin-user'] || '').trim();
  const pass = String(req.headers['x-admin-pass'] || '').trim();
  if (!pass) return null;

  if (!user && pass === ADMIN_PASS) {
    return { username: 'OWNER (TCC)', isOwner: true };
  }

  const found = readAdmins().find(
    a => a.username.toLowerCase() === user.toLowerCase() && a.password === pass
  );
  if (found) {
    return { username: found.username, isOwner: false };
  }

  if (user.toUpperCase() === 'OWNER' && pass === ADMIN_PASS) {
    return { username: 'OWNER (TCC)', isOwner: true };
  }
  return null;
}

function authAdmin(req, res, next) {
  const actor = resolveActor(req);
  if (!actor) return res.status(401).json({ error: 'Acceso denegado' });
  req.adminActor = actor;
  next();
}

function authOwnerOnly(req, res, next) {
  const actor = resolveActor(req);
  if (!actor || !actor.isOwner) {
    return res.status(403).json({ error: 'Solo el dueño puede crear cuentas' });
  }
  req.adminActor = actor;
  next();
}

app.post('/api/auth/login', (req, res) => {
  const user = String(req.body?.username || '').trim();
  const pass = String(req.body?.password || '').trim();
  if (!user && pass === ADMIN_PASS) {
    return res.json({ ok: true, username: 'OWNER (TCC)', isOwner: true });
  }
  const found = readAdmins().find(
    a => a.username.toLowerCase() === user.toLowerCase() && a.password === pass
  );
  if (!found) return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  res.json({ ok: true, username: found.username, isOwner: false });
});

app.get('/api/admins', authOwnerOnly, (req, res) => {
  res.json(readAdmins().map(a => ({ username: a.username, createdAt: a.createdAt })));
});

app.post('/api/admins', authOwnerOnly, (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '').trim();
  if (!username || !password) {
    return res.status(400).json({ error: 'Completa usuario y contraseña.' });
  }
  const admins = readAdmins();
  if (admins.some(a => a.username.toLowerCase() === username.toLowerCase())) {
    return res.status(409).json({ error: 'Ese usuario ya existe.' });
  }
  admins.push({ username, password, createdAt: nowRD() });
  writeAdmins(admins);
  pushLog(req.adminActor.username, 'Creó cuenta admin', username);
  res.status(201).json({ ok: true, username });
});

app.get('/api/logs', authAdmin, (req, res) => {
  res.json(readLogs());
});
