<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TheCityCreatives</title>
  <link id="favicon" rel="icon" type="image/gif" href="https://media.discordapp.net/attachments/1582904890378817689/1583715543138173098/LOGO_GIRATORIO_GORRO.gif?ex=6b329a49&is=6b3148c9&hm=f68b59299c427c462634de7721a5b2f31a8686716f2467b0207fa11c7a002f4d" />
  <style>
    :root {
      --bg-0: #090611; --bg-1: #120b22; --card: rgba(20, 13, 38, 0.88);
      --border: rgba(168, 85, 247, 0.34); --border-strong: rgba(216, 180, 254, 0.65);
      --purple-bright: #c084fc; --text: #f5f3ff; --muted: #b7a8d8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      color: var(--text);
      background:
        radial-gradient(circle at 50% 0%, rgba(147, 51, 234, 0.28), transparent 55%),
        radial-gradient(circle at 15% 85%, rgba(88, 28, 135, 0.25), transparent 50%),
        linear-gradient(180deg, var(--bg-0), var(--bg-1) 60%, var(--bg-0));
      overflow-x: hidden; position: relative;
    }
    #snow-canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
    .app { position: relative; z-index: 1; max-width: 1080px; margin: 0 auto; padding: 20px 20px 96px; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
      padding: 12px 16px; border-radius: 16px; background: rgba(14, 9, 27, 0.78);
      border: 1px solid rgba(168, 85, 247, 0.22); backdrop-filter: blur(10px);
    }
    .topbar-left { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
    .brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; }
    .brand-logo {
      width: 44px; height: 44px; border-radius: 999px; object-fit: cover;
      border: 2px solid var(--purple-bright); box-shadow: 0 0 12px rgba(192, 132, 252, 0.55);
    }
    .brand-sub { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
    .brand-name { font-size: 14px; font-weight: 800; letter-spacing: 0.06em; color: var(--purple-bright); }
    .btn {
      appearance: none; border: 1px solid rgba(168, 85, 247, 0.35); background: rgba(27, 17, 51, 0.9);
      color: var(--text); padding: 9px 14px; border-radius: 10px; font-size: 13px; font-weight: 600;
      cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 6px;
    }
    .btn:hover { border-color: var(--border-strong); }
    .btn-primary { background: linear-gradient(135deg, #9333ea, #c084fc); border-color: transparent; color: #fff; }
    .hero { text-align: center; margin: 40px auto 26px; }
    .hero-title {
      font-size: clamp(36px, 6.5vw, 62px); font-weight: 900; letter-spacing: 0.04em; line-height: 1.05;
      color: var(--purple-bright); text-shadow: 0 0 28px rgba(192, 132, 252, 0.45);
    }
    .hero-sub { margin-top: 10px; color: var(--muted); font-size: 15px; }
    .banner-wrap {
      max-width: 960px; margin: 0 auto 44px; border-radius: 18px; overflow: hidden;
      border: 1px solid var(--border); background: #0f2d24;
      aspect-ratio: 2.9 / 1; max-height: 290px;
    }
    .banner-img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
    @media (max-width: 720px) {
      .grid { grid-template-columns: 1fr; }
      .banner-wrap { margin-bottom: 34px; aspect-ratio: 2.1 / 1; max-height: 195px; }
    }
    .card {
      position: relative; padding: 26px; border-radius: 18px; background: var(--card);
      border: 1px solid var(--border); display: flex; flex-direction: column; justify-content: space-between; min-height: 205px;
    }
    .kicker { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
    .card-title { margin-top: 8px; font-size: 24px; font-weight: 800; }
    .card-desc { margin-top: 8px; font-size: 14px; color: var(--muted); }
    .badge {
      display: inline-block; margin-top: 10px; padding: 4px 10px; border-radius: 7px;
      font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
      background: rgba(168, 85, 247, 0.18); color: var(--purple-bright); border: 1px solid rgba(168, 85, 247, 0.35);
      width: fit-content;
    }
    .card-footer { margin-top: 22px; display: flex; gap: 10px; flex-wrap: wrap; }

    .left-dock {
      position: fixed; left: 20px; bottom: 20px; z-index: 25;
      display: flex; align-items: center; gap: 10px;
    }
    .discord-fab {
      width: 60px; height: 60px; display: grid; place-items: center;
      background: transparent; border: none; text-decoration: none; cursor: pointer;
      filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.55));
      transition: transform 0.18s ease, filter 0.18s ease;
    }
    .discord-fab:hover { transform: translateY(-3px) scale(1.06); }
    .discord-fab svg { width: 100%; height: 100%; display: block; }
    .creator-badge {
      display: inline-flex; align-items: center; gap: 9px;
      padding: 4px 11px 4px 4px; border-radius: 16px;
      background: rgba(14, 9, 27, 0.72); border: 1px solid rgba(168, 85, 247, 0.35);
      backdrop-filter: blur(8px);
    }
    .creator-thumb {
      width: 48px; height: 48px; border-radius: 13px; object-fit: cover; display: block;
      border: 1px solid rgba(216, 180, 254, 0.45);
    }
    .creator-label { font-size: 12px; font-weight: 800; letter-spacing: 0.06em; color: var(--text); white-space: nowrap; }
  </style>
</head>
<body>
  <canvas id="snow-canvas" aria-hidden="true"></canvas>
  <div class="app">
    <header class="topbar">
      <div class="topbar-left">
        <a class="brand" href="/thecity">
          <img
            id="logo-img"
            class="brand-logo"
            src="https://media.discordapp.net/attachments/1582904890378817689/1583715543138173098/LOGO_GIRATORIO_GORRO.gif?ex=6b329a49&is=6b3148c9&hm=f68b59299c427c462634de7721a5b2f31a8686716f2467b0207fa11c7a002f4d"
            alt="Logo TheCityCreatives"
          />
          <div>
            <div class="brand-sub">Servidor</div>
            <div class="brand-name">TheCityCreatives</div>
          </div>
        </a>
        <a class="btn" href="/thecity/normativa">Normativa</a>
        <a class="btn" href="/thecity/whitelist">Whitelist</a>
      </div>
      <a class="btn" href="/thecity/admin">Panel Admin</a>
    </header>

    <section class="hero">
      <h1 class="hero-title">TheCityCreatives</h1>
      <p class="hero-sub">Portal oficial de solicitudes y whitelist del servidor.</p>
    </section>

    <div class="banner-wrap">
      <img
        id="banner-img"
        class="banner-img"
        src="https://media.discordapp.net/attachments/1582904890378817689/1583715543507148800/BANNER_PERFIL_NAVIDAD.gif?ex=6b329a49&is=6b3148c9&hm=6c6695063e48afef9885e3cb4544e19d11938d4071975f042d1450e9689db71a"
        alt="Banner TheCityCreatives"
      />
    </div>

    <main class="grid">
      <article class="card">
        <div>
          <div class="kicker">Acceso al servidor</div>
          <h2 class="card-title">Whitelist</h2>
          <p class="card-desc">Aún no disponible para jugadores.</p>
          <span id="whitelist-badge" class="badge">Coming Soon</span>
        </div>
        <div class="card-footer">
          <a id="whitelist-btn" class="btn" href="/thecity/whitelist">Ver estado · Coming Soon</a>
        </div>
      </article>

      <article class="card">
        <div>
          <div class="kicker">Equipo</div>
          <h2 class="card-title">Solicitudes</h2>
          <p class="card-desc">Formulario oficial para postularte al Staff.</p>
          <span id="staff-badge" class="badge">Cargando...</span>
        </div>
        <div class="card-footer">
          <a id="postular-btn" class="btn btn-primary" href="/thecity/postular">Form de Staff ↗</a>
        </div>
      </article>
    </main>
  </div>

  <div class="left-dock">
    <a
      class="discord-fab"
      href="https://discord.gg/VgyXUKD65E"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Unirse al Discord de TheCityCreatives"
      title="Discord Oficial"
    >
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <defs>
          <linearGradient id="dc3dGrad" x1="16%" y1="10%" x2="86%" y2="92%">
            <stop offset="0%" stop-color="#6c7bff" />
            <stop offset="55%" stop-color="#4e5cf2" />
            <stop offset="100%" stop-color="#3641c9" />
          </linearGradient>
        </defs>
        <rect x="10" y="10" width="108" height="108" rx="28" fill="url(#dc3dGrad)" />
        <path
          fill="#ffffff"
          d="M84.4 42.3c-4.2-1.9-8.7-3.3-13.4-4.1-.6 1.1-1.3 2.6-1.8 3.8-5.1-.8-10.1-.8-15.1 0-.5-1.2-1.2-2.7-1.8-3.8-4.7.8-9.2 2.2-13.4 4.1-8.5 12.7-10.8 25.1-9.6 37.3 5.6 4.1 11 6.6 16.3 8.3 1.3-1.8 2.5-3.7 3.5-5.7-1.9-.7-3.8-1.6-5.5-2.7.5-.3.9-.7 1.4-1 10.6 4.9 22.1 4.9 32.6 0 .5.4.9.7 1.4 1-1.8 1.1-3.6 2-5.5 2.7 1 2 2.2 3.9 3.5 5.7 5.3-1.6 10.7-4.2 16.3-8.3 1.4-14.2-2.4-26.5-9.6-37.3zM53.4 73.1c-3.2 0-5.8-2.9-5.8-6.5s2.6-6.5 5.8-6.5 5.9 2.9 5.8 6.5c0 3.6-2.6 6.5-5.8 6.5zm21.2 0c-3.2 0-5.8-2.9-5.8-6.5s2.6-6.5 5.8-6.5 5.9 2.9 5.8 6.5c0 3.6-2.6 6.5-5.8 6.5z"
        />
      </svg>
    </a>

    <div class="creator-badge">
      <img
        id="creator-img"
        class="creator-thumb"
        src="./1093f3a583735fb27a18d84860bd6d92.jpg"
        alt="BY maf1a.gg"
      />
      <span class="creator-label">BY: maf1a.gg</span>
    </div>
  </div>

  <script>
    const logoEl = document.getElementById('logo-img');
    const bannerEl = document.getElementById('banner-img');
    const creatorEl = document.getElementById('creator-img');
    logoEl.onerror = () => { logoEl.style.display = 'none'; };
    bannerEl.onerror = () => { bannerEl.style.display = 'none'; };
    creatorEl.onerror = () => { creatorEl.style.display = 'none'; };

    fetch('/api/config', { cache: 'no-store' })
      .then(r => r.json())
      .then(cfg => {
        const staffOpen = cfg.staffOpen !== false;
        const sBadge = document.getElementById('staff-badge');
        const sBtn = document.getElementById('postular-btn');
        sBadge.textContent = staffOpen ? 'Staff Abierta' : 'Staff Cerrada';
        if (!staffOpen) {
          sBtn.textContent = 'Cerrada';
          sBtn.style.pointerEvents = 'none';
          sBtn.style.opacity = '0.55';
        }
      })
      .catch(() => { document.getElementById('staff-badge').textContent = 'Staff Abierta'; });

    const canvas = document.getElementById('snow-canvas');
    const ctx = canvas.getContext('2d');
    let flakes = [];
    function resizeSnow() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    function createFlakes() {
      flakes = Array.from({ length: 100 }, () => ({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        r: 1.2 + Math.random() * 2.6, speedY: 0.6 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 0.6, alpha: 0.35 + Math.random() * 0.55
      }));
    }
    function drawSnow() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 240, 255, ${f.alpha})`; ctx.fill();
        f.y += f.speedY; f.x += f.drift;
        if (f.y > canvas.height + 8) { f.y = -8; f.x = Math.random() * canvas.width; }
      }
      requestAnimationFrame(drawSnow);
    }
    resizeSnow(); createFlakes(); drawSnow();
    window.addEventListener('resize', () => { resizeSnow(); createFlakes(); });
  </script>
</body>
</html>
