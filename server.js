const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASS = process.env.ADMIN_PASS || 'TCC';
const DB_FILE = path.join(__dirname, 'postulaciones.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readDB() {
    if (!fs.existsSync(DB_FILE)) return [];
    try {
        const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function authAdmin(req, res, next) {
    const pass = req.headers['x-admin-pass'];
    if (!pass || pass !== ADMIN_PASS) {
        return res.status(401).json({ error: 'Contraseña incorrecta' });
    }
    next();
}

// --- RECIBIR POSTULACIÓN DESDE EL FORMULARIO ---
app.post('/api/postulaciones', (req, res) => {
    const body = req.body || {};
    if (!body.q1 || !body.q2) {
        return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }

    const db = readDB();
    const id = '#TCC-' + String(db.length + 1).padStart(4, '0');

    const nueva = {
        id,
        status: 'Pendiente',
        createdAt: new Date().toLocaleString('es-DO'),
        q1: String(body.q1 || '').trim(),
        q2: String(body.q2 || '').trim(),
        q3: String(body.q3 || '').trim(),
        q4: String(body.q4 || '').trim(),
        q5: String(body.q5 || '').trim(),
        q6: String(body.q6 || '').trim(),
        q7: String(body.q7 || '').trim(),
        q8: String(body.q8 || '').trim(),
        q9: String(body.q9 || '').trim(),
        q10: String(body.q10 || '').trim(),
        q11: String(body.q11 || '').trim(),
        q12: String(body.q12 || '').trim()
    };

    db.unshift(nueva);
    writeDB(db);

    res.json({ ok: true, id });
});

// --- ADMIN: LISTAR POSTULACIONES ---
app.get('/api/postulaciones', authAdmin, (req, res) => {
    res.json(readDB());
});

// --- ADMIN: CAMBIAR ESTADO (Aceptada / Rechazada / Pendiente) ---
app.patch('/api/postulaciones/:id', authAdmin, (req, res) => {
    const { status } = req.body || {};
    const db = readDB();
    const idx = db.findIndex(item => item.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'No encontrada' });

    db[idx].status = status || 'Pendiente';
    writeDB(db);
    res.json({ ok: true });
});

// --- ADMIN: ELIMINAR POSTULACIÓN ---
app.delete('/api/postulaciones/:id', authAdmin, (req, res) => {
    const db = readDB().filter(item => item.id !== req.params.id);
    writeDB(db);
    res.json({ ok: true });
});

app.listen(PORT, () => {
    console.log('THE CITY CREATIVES Staff Web activa en puerto ' + PORT);
});