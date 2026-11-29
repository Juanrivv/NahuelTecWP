(() => {
  const $ = (s) => document.querySelector(s);

  // Año del pie de página
  document.querySelectorAll('.year').forEach((el) => (el.textContent = new Date().getFullYear()));

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header: transparente arriba, vidrio esmerilado al desplazarse
  const hdr = $('.header');
  const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (!reduceMotion) {
    // Títulos con data-split: las letras aparecen una por una al abrir la página
    document.querySelectorAll('[data-split]').forEach((el) => {
      const text = el.textContent.trim(); let n = 0;
      el.setAttribute('aria-label', text); el.textContent = '';
      text.split(' ').forEach((word, k, arr) => {
        const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        [...word].forEach((ch) => { const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; l.style.setProperty('--i', n++); w.appendChild(l); });
        el.appendChild(w); if (k < arr.length - 1) { el.appendChild(document.createTextNode(' ')); n++; }
      });
    });

    // Apartados: aparecen al desplazarte (agregá más selectores a la lista si querés)
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    const reveal = (sel, d0 = 0, step = .12) => {
      const seen = new Map();
      document.querySelectorAll(sel).forEach((el) => {
        const i = seen.get(el.parentElement) || 0; seen.set(el.parentElement, i + 1);
        el.classList.add('reveal'); el.style.setProperty('--d', (d0 + i * step) + 's'); io.observe(el);
      });
    };
    reveal('.hero-text > p, .actions', .8, .12);
    reveal('.panel', .7);
    reveal('.crumbs', .6);
    reveal('.svc-head', 0);
    reveal('.svc', .05, .12);
    reveal('.about .wrap > *', 0, .15);
    reveal('.pillars article', 0, .12);
    reveal('.band p', 0);
    reveal('.distinct h2', 0);
    reveal('.cols3 article', .05, .12);
    reveal('.why .wrap > *, .cta .wrap > *', 0, .1);
    reveal('.contact-grid > *', 0, .15);
    reveal('.where h2', 0);
    reveal('.globe', .1);
    reveal('.footer .wrap', 0);
  }

  // Fondo del hero: las imágenes pasan solas (cambiá SEGUNDOS para ajustar el tiempo)
  const SEGUNDOS = 6.5;
  const bgs = [...document.querySelectorAll('.hero .bg')], bar = $('#progress');
  if (bgs.length) {
    const reduce = reduceMotion;
    const bars = bgs.map(() => bar.appendChild(document.createElement('i')));
    bar.style.setProperty('--t', SEGUNDOS + 's');
    let i = 0, timer;
    const show = (n) => {
      i = (n + bgs.length) % bgs.length;
      bgs.forEach((b, k) => b.classList.toggle('is-active', k === i));
      bars.forEach((b, k) => { b.className = k < i ? 'done' : ''; });
      void bar.offsetWidth; bars[i].className = 'on';
    };
    show(0);
    if (!reduce && bgs.length > 1) timer = setInterval(() => show(i + 1), SEGUNDOS * 1000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(timer); else if (!reduce && bgs.length > 1) { clearInterval(timer); show(i); timer = setInterval(() => show(i + 1), SEGUNDOS * 1000); } });
  }

  // Mini animación al hacer clic en botones y enlaces (onda que sale desde donde tocaste)
  if (!reduceMotion) {
    document.addEventListener('pointerdown', (e) => {
      const t = e.target.closest('.btn, .btn-contact, .nav a, .social a, .svc');
      if (!t) return;
      const r = t.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2, d = document.createElement('span');
      d.className = 'ripple';
      d.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      t.appendChild(d); setTimeout(() => d.remove(), 650);
    });
  }

  // Globo "Dónde estamos"
  const globe = $('#globe');
  if (globe) {
    const LAT = -34.76, LON = -58.21;                // Berazategui, Buenos Aires, Argentina (cambiá estos dos números para otro lugar)
    const SOURCES = ['data/land-110m.json', 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json'];
    const rad = Math.PI / 180, phi0 = -28 * rad, s0 = Math.sin(phi0), c0 = Math.cos(phi0);
    const cv = $('#globe-canvas'), ctx = cv.getContext('2d'), pin = $('#pin');
    let W = 0, R = 0, dpr = 1, lam = LON * rad, land = [];

    const proj = (l, p, l0) => {
      const sp = Math.sin(p), cp = Math.cos(p), dl = l - l0, cd = Math.cos(dl);
      return [R * cp * Math.sin(dl), R * (c0 * sp - s0 * cp * cd), s0 * sp + c0 * cp * cd];
    };
    let C = {};
    const css = getComputedStyle(globe), v = (n) => css.getPropertyValue(n).trim();
    const readColors = () => { C = { a: v('--g-sphere-a'), b: v('--g-sphere-b'), land: v('--g-land'), line: v('--g-line'), glow: v('--g-glow'), limb: v('--g-limb'), halo: v('--g-halo') || .2, limbA: v('--g-limb-a') || .5, ring: v('--g-ring') || .6 }; };
    function draw() {
      const c = W / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, W);
      // resplandor exterior
      const h = ctx.createRadialGradient(c, c, R * .92, c, c, R * 1.18);
      h.addColorStop(0, `rgba(${C.glow},${C.halo})`); h.addColorStop(1, `rgba(${C.glow},0)`);
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(c, c, R * 1.18, 0, 7); ctx.fill();
      // esfera
      const g = ctx.createRadialGradient(c - R * .3, c - R * .35, R * .1, c, c, R);
      g.addColorStop(0, C.a); g.addColorStop(1, C.b);
      ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fillStyle = g; ctx.fill();
      // cuadrícula
      ctx.strokeStyle = `rgba(${C.line},.1)`; ctx.lineWidth = 1;
      const line = (pts) => { ctx.beginPath(); let on = false; for (const [l, p] of pts) { const [x, y, k] = proj(l, p, lam); if (k > 0) { on ? ctx.lineTo(c + x, c - y) : ctx.moveTo(c + x, c - y); on = true; } else on = false; } ctx.stroke(); };
      for (let lo = -180; lo < 180; lo += 30) line(Array.from({ length: 37 }, (_, i) => [lo * rad, (-90 + i * 5) * rad]));
      for (let la = -60; la <= 60; la += 30) line(Array.from({ length: 73 }, (_, i) => [(-180 + i * 5) * rad, la * rad]));
      // continentes
      if (land.length) {
        const d = Math.max(2, W / 200); ctx.fillStyle = `rgb(${C.land})`;
        for (const q of land) {
          const dl = q[0] - lam, cd = Math.cos(dl), k = s0 * q[1] + c0 * q[2] * cd;
          if (k <= .02) continue;
          ctx.globalAlpha = .2 + .8 * k;
          ctx.beginPath(); ctx.arc(c + R * q[2] * Math.sin(dl), c - R * (c0 * q[1] - s0 * q[2] * cd), d / 2, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      // sombreado del borde y aro
      const lm = ctx.createRadialGradient(c, c, R * .6, c, c, R);
      lm.addColorStop(0, `rgba(${C.limb},0)`); lm.addColorStop(1, `rgba(${C.limb},${C.limbA})`);
      ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fillStyle = lm; ctx.fill();
      ctx.strokeStyle = `rgba(${C.glow},${C.ring})`; ctx.lineWidth = 1.5; ctx.stroke();
      const [px, py] = proj(LON * rad, LAT * rad, lam);
      pin.style.transform = `translate(${c + px}px,${c - py}px)`;
    }
    const resize = () => {
      const r = globe.getBoundingClientRect(); if (!r.width) return; readColors();
      W = r.width; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = cv.height = Math.round(W * dpr); R = W * .42; draw();
    };
    new ResizeObserver(resize).observe(globe); resize();

    // Continentes: se arman como puntos a partir de un mapa del mundo
    (async () => {
      let topo;
      for (const u of SOURCES) { try { const r = await fetch(u); if (r.ok) { topo = await r.json(); break; } } catch (e) {} }
      if (!topo || !window.topojson) return;
      const MW = 720, MH = 360, m = document.createElement('canvas'); m.width = MW; m.height = MH;
      const mc = m.getContext('2d'), f = topojson.feature(topo, topo.objects.land);
      mc.beginPath();
      for (const ft of (f.features || [f])) {
        const gm = ft.geometry, polys = gm.type === 'Polygon' ? [gm.coordinates] : gm.coordinates;
        for (const poly of polys) for (const ring of poly) {
          ring.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * MW, y = (90 - la) / 180 * MH; i ? mc.lineTo(x, y) : mc.moveTo(x, y); });
          mc.closePath();
        }
      }
      mc.fill('evenodd');
      const px = mc.getImageData(0, 0, MW, MH).data, step = 2.4;
      for (let la = -84; la <= 84; la += step) {
        const cl = Math.cos(la * rad), ls = step / cl;
        for (let lo = -180; lo < 180; lo += ls) {
          const x = Math.min(MW - 1, Math.floor((lo + 180) / 360 * MW)), y = Math.min(MH - 1, Math.floor((90 - la) / 180 * MH));
          if (px[(y * MW + x) * 4 + 3] > 128) land.push([lo * rad, Math.sin(la * rad), cl]);
        }
      }
      draw();
    })();

    // Giro suave de lado a lado (siempre se ve el pin). Se pausa fuera de pantalla.
    if (!reduceMotion) {
      let vis = false;
      new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(globe);
      const tick = (t) => { if (vis) { lam = (LON + 24 * Math.sin(t / 3200)) * rad; draw(); } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
  }

  // Formulario de contacto
  // Para que las consultas lleguen a tu email: creá un formulario en formspree.io (o similar),
  // y pegá acá la URL que te dan, por ejemplo 'https://formspree.io/f/abcdwxyz'.
  // Si lo dejás vacío, el formulario abre el programa de correo del visitante.
  const ENDPOINT = '';
  const form = $('#form');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = $('#form-status'), btn = form.querySelector('button[type=submit]'), mail = $('#mail').getAttribute('href').replace('mailto:', '');
    const f = new FormData(form);
    if (!ENDPOINT) {
      const body = `Nombre: ${f.get('nombre')}\nEmail: ${f.get('email')}\n\n${f.get('mensaje')}`;
      location.href = `mailto:${mail}?subject=${encodeURIComponent('Consulta desde la web')}&body=${encodeURIComponent(body)}`;
      return;
    }
    f.append('_subject', 'Consulta desde la web');
    btn.disabled = true; status.textContent = 'Enviando…';
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { Accept: 'application/json' }, body: f });
      if (!r.ok) throw new Error(r.status);
      form.reset(); status.textContent = '¡Gracias! Recibimos tu consulta y te respondemos a la brevedad.';
    } catch (err) {
      status.textContent = 'No pudimos enviar la consulta. Probá de nuevo o escribinos a ' + mail;
    } finally { btn.disabled = false; }
  });
})();
