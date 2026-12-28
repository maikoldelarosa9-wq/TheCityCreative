function resolveActor(req) {
  const user = String(req.headers['x-admin-user'] || '').trim();
  const pass = String(req.headers['x-admin-pass'] || '').trim();
  if (!pass) return null;

  if (!user && pass === ADMIN_PASS) {
    return { username: 'OWNER (TCC)', isOwner: true, canClearLogs: true };
  }

  const found = readAdmins().find(
    a => a.username.toLowerCase() === user.toLowerCase() && a.password === pass
  );
  if (found) {
    return {
      username: found.username,
      isOwner: false,
      canClearLogs: Boolean(found.canClearLogs)
    };
  }

  if (user.toUpperCase() === 'OWNER' && pass === ADMIN_PASS) {
    return { username: 'OWNER (TCC)', isOwner: true, canClearLogs: true };
  }
  return null;
}

app.get('/api/admins', authOwnerOnly, (req, res) => {
  res.json(
    readAdmins().map(a => ({
      username: a.username,
      canClearLogs: Boolean(a.canClearLogs),
      createdAt: a.createdAt
    }))
  );
});

app.post('/api/admins', authOwnerOnly, (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '').trim();
  const canClearLogs = Boolean(req.body?.canClearLogs);
  if (!username || !password) {
    return res.status(400).json({ error: 'Completa usuario y contraseña.' });
  }
  const admins = readAdmins();
  if (admins.some(a => a.username.toLowerCase() === username.toLowerCase())) {
    return res.status(409).json({ error: 'Ese usuario ya existe.' });
  }
  admins.push({ username, password, canClearLogs, createdAt: nowRD() });
  writeAdmins(admins);
  pushLog(req.adminActor.username, 'Creó cuenta admin', `${username} (logs:${canClearLogs ? 'SI' : 'NO'})`);
  res.status(201).json({ ok: true, username, canClearLogs });
});

app.patch('/api/admins/:username/permissions', authOwnerOnly, (req, res) => {
  const target = decodeURIComponent(req.params.username).toLowerCase();
  const canClearLogs = Boolean(req.body?.canClearLogs);
  const admins = readAdmins();
  const acc = admins.find(a => a.username.toLowerCase() === target);
  if (!acc) return res.status(404).json({ error: 'Cuenta no encontrada.' });

  acc.canClearLogs = canClearLogs;
  writeAdmins(admins);
  pushLog(
    req.adminActor.username,
    canClearLogs ? 'Dio permiso borrar logs' : 'Quitó permiso borrar logs',
    acc.username
  );
  res.json({ ok: true, username: acc.username, canClearLogs });
});

app.delete('/api/logs', authAdmin, (req, res) => {
  if (!req.adminActor.canClearLogs) {
    return res.status(403).json({ error: 'Tu cuenta no tiene permiso para limpiar logs.' });
  }
  const prevCount = readLogs().length;
  const fresh = [
    {
      id: `${Date.now()}-clear`,
      actor: req.adminActor.username,
      action: `Limpió logs (${prevCount} previos)`,
      targetId: 'logs.json',
      createdAt: nowRD()
    }
  ];
  fs.writeFileSync(LOGS_FILE, JSON.stringify(fresh, null, 2), 'utf8');
  res.json({ ok: true, cleared: prevCount });
});
