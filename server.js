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

const SHARED_HEAD = `
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{color-scheme:dark;--gold:#ffd27b;--bg:#09090c;--panel:#121217;--line:#2d2d37;--accent:#f5c2c7;--ok:#22c55e;--bad:#ef4444;--pend:#eab308}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% 0,#251d0b 0,#0d0e13 42%,#070709 85%);color:#f4f4f6;font:15px/1.5 system-ui,sans-serif;min-height:100vh}
.wrap{max-width:980px;margin:0 auto;padding:28px 18px 80px}
.topbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}
.brand{display:flex;align-items:center;gap:12px}
.logo{width:48px;height:48px;border-radius:12px;object-fit:cover;border:1px solid var(--gold)}
.eyebrow{letter-spacing:.18em;font-size:11px;color:#9ea1ad;text-transform:uppercase}
h1{margin:2px 0 6px;font-size:clamp(28px,4vw,40px);line-height:1.1;color:#fff}
.lead{margin:0;color:#b4b7c4;max-width:68ch}
.banner-box{position:relative;border:1px solid var(--line);border-radius:14px;overflow:hidden;margin:18px 0 26px;background:#0e0f14}
.banner{display:block;width:100%;max-height:210px;object-fit:cover}
.section-title{letter-spacing:.18em;font-size:11px;color:#9699a6;text-transform:uppercase;margin:28px 0 12px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}
.slot{position:relative;background:var(--panel);border:1px solid var(--line);padding:22px;display:flex;flex-direction:column;justify-content:space-between;min-height:245px}
.slot::before,.slot::after{content:"";position:absolute;width:14px;height:14px;border-color:#d4d4dc;pointer-events:none}
.slot::before{top:-1px;left:-1px;border-top:2px solid;border-left:2px solid}
.slot::after{bottom:-1px;right:-1px;border-bottom:2px solid;border-right:2px solid}
.slot-code{font-size:11px;letter-spacing:.18em;color:#8c909d;text-transform:uppercase;margin-bottom:8px}
.slot h2{margin:0 0 10px;font-size:20px;color:#fff}
.pill{display:inline-block;font-size:11px;letter-spacing:.12em;padding:3px 9px;border-radius:4px;background:#22232b;color:#cfd2dc;margin-bottom:12px}
.pill.open{background:rgba(255,210,123,.16);color:var(--gold);border:1px solid rgba(255,210,123,.35)}
.meta{font-size:11px;letter-spacing:.14em;color:#8c909d;text-transform:uppercase;margin:14px 0 6px}
.btn{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);background:#1b1c24;color:#fff;padding:10px 16px;border-radius:6px;font-weight:700;text-decoration:none;cursor:pointer;font-size:14px}
.btn-accent{background:var(--accent);color:#141013;border-color:transparent}
.btn-ghost{background:transparent}
.btn-ok{background:rgba(34,197,94,.18);color:var(--ok);border-color:rgba(34,197,94,.4)}
.btn-bad{background:rgba(239,68,68,.18);color:var(--bad);border-color:rgba(239,68,68,.4)}
.hidden{display:none}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px;margin-bottom:14px}
input,textarea{width:100%;background:#0a0b0f;border:1px solid var(--line);border-radius:8px;padding:11px;color:#fff;font:inherit}
textarea{min-height:90px;resize:vertical}
.radios{display:flex;gap:12px;flex-wrap:wrap}
.radio{display:inline-flex;align-items:center;gap:8px;background:#0a0b0f;border:1px solid var(--line);padding:9px 14px;border-radius:8px}
.radio input{width:auto}
.bar{height:8px;background:#0a0b0f;border-radius:999px;overflow:hidden;margin-top:8px}
.fill{height:100%;width:0;background:linear-gradient(90deg,var(--gold),var(--accent));transition:.2s}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:14px}
.stat{background:#0a0b0f;border:1px solid var(--line);border-radius:10px;padding:12px;text-align:center}
.stat b{display:block;font-size:22px;color:var(--gold)}
.badge{padding:3px 9px;border-radius:999px;font-size:12px;font-weight:700}
.Pendiente{background:rgba(234,179,8,.2);color:var(--pend)}
.Aceptada{background:rgba(34,197,94,.2);color:var(--ok)}
.Rechazada{background:rgba(239,68,68,.2);color:var(--bad)}
.ans{white-space:pre-line;color:#d0d3de;font-size:14px;margin-top:8px}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
</style>
<script>
function bindMediaFallbacks(){
  document.querySelectorAll('img[data-fallback]').forEach(img=>{
    img.addEventListener('error',()=>{
      if(img.dataset.applied) return;
      img.dataset.applied='1';
      img.src=img.dataset.fallback;
    });
  });
}
window.addEventListener('DOMContentLoaded',bindMediaFallbacks);
</script>`;

const SVG_LOGO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Crect width='120' height='120' rx='24' fill='%23121217'/%3E%3Ctext x='60' y='74' font-size='44' text-anchor='middle' fill='%23ffd27b' font-family='sans-serif'%3ETCC%3C/text%3E%3C/svg%3E";
const SVG_BANNER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1000' height='220'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%231b160a'/%3E%3Cstop offset='1' stop-color='%230c0d12'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1000' height='220' fill='url(%23g)'/%3E%3Ctext x='500' y='125' font-size='44' text-anchor='middle' fill='%23ffd27b' font-family='sans-serif'%3ETHE CITY CREATIVES%3C/text%3E%3C/svg%3E";

const HUB_HTML = `<!doctype html><html lang="es"><head><title>TCC | Solicitudes</title>${SHARED_HEAD}</head><body>
<div class="wrap">
  <div class="topbar">
    <div class="brand">
      <img class="logo" src="${LOGO_SRC}" data-fallback="${SVG_LOGO}" alt="Logo TCC">
      <div><div class="eyebrow">Facciones, trabajos y más</div><strong style="color:var(--gold)">THE CITY CREATIVES</strong></div>
    </div>
    <a class="btn btn-ghost" href="/admin.html">Panel Admin</a>
  </div>
  <h1>Solicitudes</h1>
  <p class="lead">Rellena el formulario, el staff lo revisa y gestiona tu solicitud desde el panel administrativo.</p>
  <div class="banner-box"><img class="banner" src="${BANNER_SRC}" data-fallback="${SVG_BANNER}" alt="Banner TCC"></div>

  <div class="section-title">Comunidad</div>
  <div class="grid">
    <article class="slot">
      <div>
        <div class="slot-code">Formulario-Soporte-TCC</div>
        <h2>Soporte MTA:SA</h2>
        <span class="pill open">ABIERTA</span>
        <p class="lead">Formulario para formar parte del staff de soporte de The City Creatives.</p>
        <div class="meta">12 preguntas · Revisión staff</div>
      </div>
      <div class="actions"><a class="btn btn-accent" href="/postular.html">Solicitar ↗</a></div>
    </article>
    <article class="slot">
      <div>
        <div class="slot-code">Formulario-De-Streamers</div>
        <h2>Formulario de Streamers</h2>
        <span class="pill">BLOQUEADA</span>
        <p class="lead">Necesitas cumplir requisitos de comunidad para abrir esta convocatoria.</p>
        <div class="meta">5 preguntas · Requiere aprobación</div>
      </div>
      <div class="actions"><button class="btn" type="button" disabled>No disponible</button></div>
    </article>
  </div>

  <div class="section-title">Trabajos</div>
  <div class="grid">
    <article class="slot">
      <div>
        <div class="slot-code">Aplicacion-De-EMS</div>
        <h2>Aplicación de EMS</h2>
        <span class="pill">BLOQUEADA</span>
        <p class="lead">Convocatoria médica temporalmente cerrada.</p>
        <div class="meta">13 preguntas · Cerrada</div>
      </div>
      <div class="actions"><button class="btn" type="button" disabled>No disponible</button></div>
    </article>
    <article class="slot">
      <div>
        <div class="slot-code">Formulario-Policia</div>
        <h2>Formulario Policía</h2>
        <span class="pill">BLOQUEADA</span>
        <p class="lead">Convocatoria policial temporalmente cerrada.</p>
        <div class="meta">15 preguntas · Cerrada</div>
      </div>
      <div class="actions"><button class="btn" type="button" disabled>No disponible</button></div>
    </article>
  </div>
</div></body></html>`;

const FORM_HTML = `<!doctype html><html lang="es
