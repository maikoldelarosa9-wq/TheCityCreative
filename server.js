// Redirigir /thecity/admin hacia /thecity/tcc para no dejar rutas rotas
app.get(`${BASE_PATH}/admin`, (req, res) => res.redirect(`${BASE_PATH}/tcc`));

// Endpoints unificados para TCC (postulaciones + config + logs)
app.get('/api/tcc/postulaciones', authPanel, (req, res) => {
  const filterType = String(req.query?.type || '').toLowerCase();
  const rows = readDB();
  if (ALLOWED_TYPES.has(filterType)) return res.json(rows.filter(r => r.type === filterType));
  res.json(rows);
});

app.patch('/api/tcc/postulaciones/:id', authPanel, (req, res) => {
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
});

app.delete('/api/tcc/postulaciones/:id', authPanel, (req, res) => {
  const targetId = decodeURIComponent(req.params.id);
  const db = readDB();
  const found = db.find(x => x.id === targetId);
  const filtered = db.filter(x => x.id !== targetId);
  if (filtered.length === db.length) return res.status(404).json({ error: 'No encontrada' });
  writeDB(filtered);
  pushLog(req.panelActor.username, `Eliminó (${found?.type || 'staff'})`, targetId);
  res.json({ ok: true });
});
