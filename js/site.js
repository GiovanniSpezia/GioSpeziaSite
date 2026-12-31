/* GioSpezia.it — comportamento di tutte le pagine.
   Ogni blocco parte solo se nella pagina c'è l'elemento che gli serve.
   I testi creati qui passano da t(): la traduzione inglese sta in js/i18n.js. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const base = root.dataset.root || '';
  const t = window.siteTranslate;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const onLang = (fn) => { fn(); addEventListener('site-language-change', fn); };
  const el = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids.filter(Boolean));
    return node;
  };
  const icon = (name) => { const i = el('i', { className: `i i-${name}` }); i.ariaHidden = 'true'; return i; };
  const press = (buttons, active) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === active)));
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* vale solo per questa pagina */ } }
  };
  // Frecce, Home e Fine per spostarsi in un gruppo di pulsanti.
  const arrows = (buttons, pick) => buttons.forEach((b, i) => b.addEventListener('keydown', (e) => {
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const n = (to + buttons.length) % buttons.length;
    pick(n);
    buttons[n].focus();
  }));

  /* ---------- Caricamento iniziale ----------
     La linea del logo segue il caricamento vero di font e foto in alto nella pagina. */
  const loader = $('.load');
  if (!root.classList.contains('loading')) loader.remove();
  else {
    const waits = [document.fonts.ready, ...[...document.images].filter((img) => img.loading !== 'lazy').map((img) => img.decode().catch(() => {}))];
    const start = performance.now();
    let ready = 0;
    waits.forEach((w) => w.then(() => { ready += 1; }));
    const leave = () => {
      const logo = $('.mark', loader);
      const from = logo.getBoundingClientRect();
      const to = $('.brand .mark').getBoundingClientRect();
      const timing = { duration: 850, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'forwards' };
      loader.classList.add('out');
      root.classList.add('flying');
      root.classList.remove('loading');
      $('.load-bg', loader).animate({ clipPath: ['inset(0 0 0 0 round 0)', 'inset(0 0 100% 0 round 0 0 48px 48px)'] }, timing);
      logo.animate({ transform: ['none', `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width})`] }, timing)
        .finished.finally(() => { root.classList.remove('flying'); loader.remove(); });
    };
    let shown = 0;
    const tick = (now) => {
      const time = now - start;
      const real = time > 4500 ? 1 : ready / waits.length;
      shown = Math.min(real, shown + 0.02, time / 1300);
      loader.style.setProperty('--p', shown);
      $('b', loader).textContent = Math.round(shown * 100);
      if (shown < 1) requestAnimationFrame(tick);
      else setTimeout(leave, 180);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Avvisi e copia ---------- */
  const toast = el('div', { className: 'toast', role: 'status' });
  document.body.append(toast);
  let toastTimer;
  const say = (text) => {
    toast.replaceChildren(icon('check'), text);
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), 2200);
  };
  const copy = async (text, shown = text) => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const area = el('textarea', { value: text });
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.append(area);
      area.select();
      ok = document.execCommand('copy');
      area.remove();
    }
    say(ok ? `${t('Copiato!')} ${shown}` : t('Copia non disponibile.'));
    return ok;
  };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b || !await copy(b.dataset.copy)) return;
    const i = $('.i', b);
    if (!i) return;
    i.className = 'i i-check';
    b.classList.add('done-copy');
    setTimeout(() => { i.className = 'i i-copy'; b.classList.remove('done-copy'); }, 1800);
  });

  /* ---------- Codice un po' più riservato ----------
     Ferma le scorciatoie più comuni e il tasto destro. È un deterrente, non una protezione:
     quello che il browser riceve resta sempre leggibile da chi sa come fare. */
  addEventListener('keydown', (e) => {
    const key = e.code.replace('Key', '');
    const tools = (e.ctrlKey && e.shiftKey) || (e.metaKey && e.altKey);
    if (key === 'F12' || (tools && 'IJCKEU'.includes(key) && key.length === 1) || ((e.ctrlKey || e.metaKey) && !e.shiftKey && (key === 'U' || key === 'S'))) {
      e.preventDefault();
      say(t('Il codice di questa pagina è riservato.'));
    }
  }, true);
  // Con il mouse soltanto: su telefono la pressione lunga serve per copiare i link.
  addEventListener('contextmenu', (e) => {
    if (mouse.matches && !e.target.closest?.('input,textarea')) e.preventDefault();
  });

  /* ---------- Immagini non copiabili ----------
     Niente menu (tasto destro o pressione lunga), trascinamento e copia insieme al testo.
     Vale anche per le foto aggiunte dopo. Il resto sta nel CSS, alla regola img. */
  const reserved = () => say(t('Le immagini di questo sito sono riservate.'));
  addEventListener('contextmenu', (e) => {
    // Cerca anche sotto il puntatore: alcune foto hanno scritte o pulsanti sopra.
    if (!e.target.matches?.('img') && !document.elementsFromPoint(e.clientX, e.clientY).some((n) => n.matches('img'))) return;
    e.preventDefault();
    reserved();
  }, true);
  addEventListener('dragstart', (e) => {
    if (e.target.matches?.('img') || e.target.querySelector?.('img')) e.preventDefault();
  }, true);
  addEventListener('copy', (e) => {
    const picked = getSelection();
    if (e.target.closest?.('input,textarea') || !picked.rangeCount || !picked.getRangeAt(0).cloneContents().querySelector('img')) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', picked.toString());
  }, true);

  /* ---------- Un'immagine che si trasforma nella sua finestra, e ritorno ---------- */
  const onScreen = (n) => { const r = n?.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight; };
  const morph = (before, change, after) => {
    if (!document.startViewTransition || calm.matches || !onScreen(before)) { change(); return; }
    root.classList.add('morphing');
    before.style.viewTransitionName = 'morph';
    let to;
    document.startViewTransition(async () => {
      before.style.viewTransitionName = '';
      change();
      to = after();
      if (!to) return;
      const img = to.matches('img') ? to : $('img', to);
      await Promise.race([img?.decode().catch(() => {}), new Promise((r) => { setTimeout(r, 250); })]);
      if (onScreen(to)) to.style.viewTransitionName = 'morph';
    }).finished.finally(() => {
      if (to) to.style.viewTransitionName = '';
      root.classList.remove('morphing');
    });
  };
  // Esc, sfondo e pulsante chiudono tutti allo stesso modo.
  const closable = (dialog, shut) => {
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) shut(); });
  };

  /* ---------- Tema ---------- */
  const isDark = () => root.dataset.theme === 'dark';
  const labelTheme = () => {
    $$('[data-theme-toggle]').forEach((b) => { b.ariaLabel = t(isDark() ? 'Attiva tema chiaro' : 'Attiva tema scuro'); });
    $('meta[name=theme-color]').content = isDark() ? '#000000' : '#ffffff';
  };
  const setTheme = (origin) => {
    const next = isDark() ? 'light' : 'dark';
    store.set('theme', next);
    const apply = () => { root.dataset.theme = next; labelTheme(); };
    if (!document.startViewTransition || calm.matches) return apply();
    const box = origin?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : innerWidth / 2;
    const y = box ? box.top + box.height / 2 : 0;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theming');
    const change = document.startViewTransition(apply);
    change.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
    )).catch(() => {});
    change.finished.finally(() => root.classList.remove('theming'));
  };
  $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => setTheme(b)));
  // Finché non si sceglie a mano, il sito segue il tema del dispositivo.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (store.get('theme')) return;
    root.dataset.theme = e.matches ? 'dark' : 'light';
    labelTheme();
  });
  onLang(labelTheme);

  /* ---------- Lingua ---------- */
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => window.siteSetLanguage(b.dataset.lang)));
  onLang(() => $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === window.siteLanguage()))));

  /* ---------- Header e menu ---------- */
  const top = $('.top');
  const nav = $('.nav');
  const burger = $('.burger');
  const menu = (open) => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.ariaLabel = t(open ? 'Chiudi il menu' : 'Apri il menu');
  };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  onLang(() => menu(nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', () => menu(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); }
  });

  // Evidenza che scivola tra le voci e pannello con foto e scorciatoie della pagina.
  if (mouse.matches) {
    const list = $('ul', nav);
    const links = $$('a', list);
    const glow = el('li', { className: 'glow' });
    glow.ariaHidden = 'true';
    list.append(glow);
    const drop = el('div', { className: 'drop' });
    $('.wrap', top).append(drop);
    const previews = [
      ['img/foto/ritratto.webp', [['Creator', './#contenuti'], ['Atleta', './#atleta'], ['Il mio percorso', './#percorso'], ['Progetti', './#projects']]],
      ['img/foto/front-lever.webp', [['Canali', 'social/#canali'], ['Diario', 'social/#diario'], ['Video', 'social/#video']]],
      ['img/community/coralmc.webp', [['Esperienze e ruoli', 'staffexp/#esperienze'], ['CoralMC', 'staffexp/#coralmc'], ['MagicPvP', 'staffexp/#magicpvp'], ['BuildProfit', 'staffexp/#buildprofit']], 'logo-pic'],
      ['img/eventi/milan-games-week.webp', [['Milan Games Week', 'eventi/#event-gw'], ['Open-Lobby CoralMC', 'eventi/#event-coral']]],
      ['img/foto/specchio.webp', [['Completa la lettera', 'contact/#scrivi'], ['Copia indirizzo email', null], ['Invia email diretta', 'mailto:gio@giospezia.it']]]
    ];
    let shown = -1;
    let timer;
    const rest = () => {
      glow.classList.remove('on');
      drop.classList.remove('on');
    };
    const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
    const glide = (a) => {
      // La prima volta parte dalla voce attiva, poi si sposta.
      const put = (n) => { glow.style.setProperty('--x', `${n.parentElement.offsetLeft}px`); glow.style.setProperty('--w', `${n.offsetWidth}px`); };
      if (!glow.classList.contains('on')) {
        glow.style.transition = 'none';
        put(links.find((n) => n.ariaCurrent) || a);
        void glow.offsetWidth;
        glow.style.transition = '';
      }
      glow.classList.add('on');
      put(a);
    };
    const preview = (i) => {
      if (innerWidth <= 900) return;
      const [src, items, look] = previews[i];
      if (i !== shown) {
        shown = i;
        const rows = items.map(([label, href]) => el('li', {}, href
          ? el('a', { href: href.startsWith('mailto') ? href : base + href, onclick: rest }, t(label), icon('arrow-right'))
          : el('button', { type: 'button', onclick: () => { rest(); copy('gio@giospezia.it'); } }, t(label), icon('copy'))));
        const content = [el('img', { src: base + src, alt: '', className: `swap ${look || ''}` }), el('ul', { className: 'swap' }, ...rows)];
        drop.replaceChildren(...content);
      }
      const wrap = drop.parentElement.getBoundingClientRect();
      const a = links[i].getBoundingClientRect();
      const x = Math.min(Math.max(a.left + a.width / 2 - 240, 16), innerWidth - 480 - 28) - wrap.left;
      if (!drop.classList.contains('on')) {
        drop.style.transition = 'none';
        drop.style.setProperty('--x', `${x}px`);
        void drop.offsetWidth;
        drop.style.transition = '';
      }
      drop.style.setProperty('--x', `${x}px`);
      drop.classList.add('on');
    };
    onLang(() => { shown = -1; });
    links.forEach((a, i) => {
      a.addEventListener('pointerenter', () => { glide(a); later(() => preview(i), drop.classList.contains('on') ? 0 : 140); });
      a.addEventListener('click', () => { clearTimeout(timer); drop.classList.remove('on'); });
      a.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown') return;
        e.preventDefault();
        glide(a);
        preview(i);
        $('a,button', drop).focus();
      });
    });
    [list, drop].forEach((n) => n.addEventListener('pointerleave', () => later(rest, 220)));
    drop.addEventListener('pointerenter', () => clearTimeout(timer));
    drop.addEventListener('focusout', (e) => { if (!drop.contains(e.relatedTarget) && !drop.matches(':hover')) rest(); });
    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !drop.classList.contains('on')) return;
      const inside = drop.contains(document.activeElement);
      rest();
      if (inside) links[shown].focus();
    });
  }

  $$('[data-year]').forEach((n) => { n.textContent = new Date().getFullYear(); });
  const age = $('#eta');
  if (age) {
    const now = new Date();
    age.textContent = now.getFullYear() - 2006 - (now < new Date(now.getFullYear(), 7, 10) ? 1 : 0);
  }

  /* ---------- Torna su ---------- */
  const up = el('button', { type: 'button', className: 'up', innerHTML: '<svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="27" pathLength="1"/><circle cx="29" cy="29" r="27" pathLength="1"/></svg>' }, icon('arrow-up'));
  onLang(() => { up.ariaLabel = t('Torna su'); });
  up.addEventListener('click', () => scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }));
  document.body.append(up);

  /* ---------- Scroll: header, linea del percorso, lettura ---------- */
  const steps = $('.steps');
  const reading = $('.read');
  const fill = calm.matches ? null : $('.fill');
  const toc = $$('.toc a').map((a) => [a, $(a.getAttribute('href'))]);
  let queued = false;
  const onScroll = () => {
    queued = false;
    top.classList.toggle('stuck', scrollY > 24);
    up.classList.toggle('on', scrollY > innerHeight * 0.7);
    up.style.setProperty('--p', Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)));
    if (steps) {
      const r = steps.getBoundingClientRect();
      const mark = innerHeight * 0.62;
      steps.style.setProperty('--p', Math.min(1, Math.max(0, (mark - r.top) / r.height)));
      [...steps.children].forEach((li) => li.classList.toggle('done', li.getBoundingClientRect().top < mark));
    }
    if (fill) {
      const r = fill.getBoundingClientRect();
      fill.style.setProperty('--p', Math.min(1, Math.max(0, (innerHeight * 0.88 - r.top) / (innerHeight * 0.42))));
    }
    if (reading) {
      reading.style.setProperty('--p', Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)));
      const current = toc.filter(([, s]) => s.getBoundingClientRect().top < innerHeight * 0.4).pop() || toc[0];
      toc.forEach(([a]) => (a === current[0] ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    }
  };
  const measure = () => { if (!$('dialog[open]')) root.style.setProperty('--bar', `${innerWidth - root.clientWidth}px`); };
  addEventListener('resize', measure, { passive: true });
  measure();
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  onScroll();

  /* ---------- Barra di scorrimento ---------- */
  if (mouse.matches) {
    const thumb = el('i');
    const label = el('span');
    const bar = el('div', { className: 'bar-y' }, thumb, label);
    bar.ariaHidden = 'true';
    document.body.append(bar);
    root.classList.add('own-bar');
    root.style.setProperty('--bar', '0px');
    const gap = 10;
    const sections = $$('main section, .foot');
    let size = 0;
    let idle;
    const range = () => root.scrollHeight - innerHeight;
    const place = () => {
      bar.hidden = range() < 4;
      size = Math.max(48, ((innerHeight - gap * 2) * innerHeight) / root.scrollHeight);
      bar.style.setProperty('--h', `${size}px`);
      bar.style.setProperty('--y', `${gap + (scrollY / Math.max(1, range())) * (innerHeight - gap * 2 - size)}px`);
      const here = sections.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.5).pop();
      label.textContent = here?.matches('.foot') ? 'GioSpezia' : here?.querySelector('h1,h2')?.getAttribute('aria-label') || here?.querySelector('h1,h2')?.textContent || '';
    };
    addEventListener('scroll', () => {
      place();
      bar.classList.add('live');
      clearTimeout(idle);
      idle = setTimeout(() => bar.classList.remove('live'), 900);
    }, { passive: true });
    addEventListener('resize', place, { passive: true });
    new ResizeObserver(place).observe(document.body);
    onLang(place);
    bar.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      const box = thumb.getBoundingClientRect();
      const inside = e.clientY >= box.top && e.clientY <= box.bottom;
      const hold = inside ? e.clientY - box.top : size / 2;
      const go = (y, behavior) => scrollTo({ top: ((y - hold - gap) / (innerHeight - gap * 2 - size)) * range(), behavior });
      if (!inside) go(e.clientY, calm.matches ? 'instant' : 'smooth');
      const move = (m) => go(m.clientY, 'instant');
      const end = () => { bar.classList.remove('grab'); root.classList.remove('grab-y'); bar.removeEventListener('pointermove', move); };
      bar.classList.add('grab');
      root.classList.add('grab-y');
      bar.setPointerCapture(e.pointerId);
      bar.addEventListener('pointermove', move);
      bar.addEventListener('lostpointercapture', end, { once: true });
    });
  }

  /* ---------- Comparsa morbida delle sezioni ---------- */
  if (!calm.matches && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      // Anche ciò che è già passato sopra lo schermo, se si scorre molto in fretta.
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }), { rootMargin: '9999px 0px -6% 0px' });
    $$('.head,.about>*,.stack>*,.path-side,.steps>li,.serv details,.founder-img,.founder-txt,.ticket,.proj,.client,.staff,.frame,.clip,.vid,.box,.chans,.work>*,.cta .wrap>*').forEach((n) => {
      if (n.getBoundingClientRect().top < innerHeight) return;
      n.style.setProperty('--d', `${([...n.parentElement.children].indexOf(n) % 3) * 0.07}s`);
      n.classList.add('rv');
      seen.observe(n);
    });
  }

  /* ---------- Scritte che reagiscono al cursore (nome, 404, footer) ---------- */
  $$('.react').forEach((name) => {
    let n = 0;
    $$('span', name).forEach((line) => {
      const letters = [...line.textContent].map((c) => { const b = el('b', { textContent: c }); b.style.setProperty('--n', n++); return b; });
      line.replaceChildren(...letters);
    });
    if (mouse.matches && !calm.matches) {
      const letters = $$('b', name);
      let frame = 0;
      name.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const boxes = letters.map((b) => b.getBoundingClientRect());
          letters.forEach((b, i) => {
            const d = Math.hypot(e.clientX - boxes[i].left - boxes[i].width / 2, e.clientY - boxes[i].top - boxes[i].height / 2);
            b.style.setProperty('--w', Math.round(900 - 650 * Math.min(1, d / 420)));
          });
        });
      });
      name.addEventListener('pointerleave', () => {
        cancelAnimationFrame(frame);
        letters.forEach((b) => b.style.removeProperty('--w'));
      });
    }
  });

  /* ---------- Cursore: profondità, pulsanti magnetici, etichetta sulle immagini ---------- */
  if (mouse.matches && !calm.matches) {
    const stage = $('.stage');
    stage?.closest('.hero').addEventListener('pointermove', (e) => {
      stage.style.setProperty('--mx', (e.clientX / innerWidth - 0.5) * 2);
      stage.style.setProperty('--my', (e.clientY / innerHeight - 0.5) * 2);
    });

    $$('.btn,.round').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.14}px ${(e.clientY - r.top - r.height / 2) * 0.22}px`;
      });
      b.addEventListener('pointerleave', () => {
        b.animate([{ translate: b.style.translate || '0 0' }, { translate: '0 0' }], { duration: 450, easing: 'cubic-bezier(.2,1.6,.4,1)' });
        b.style.translate = '';
      });
    });

    const cursor = el('div', { className: 'cursor' }, el('span'));
    cursor.ariaHidden = 'true';
    document.body.append(cursor);
    const labels = [['.proj .shot', 'Apri'], ['.vid .shot', 'Guarda'], ['.clip', 'Guarda'], ['.frame', 'Apri'], ['.founder-img', 'Visita']];
    const words = { Apri: () => t('Apri'), Guarda: () => t('Guarda'), Visita: () => t('Visita') };
    document.addEventListener('pointermove', (e) => {
      const hit = labels.find(([s]) => e.target.closest?.(s));
      cursor.classList.toggle('on', Boolean(hit));
      if (hit) cursor.firstChild.textContent = words[hit[1]]();
      cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    }, { passive: true });
    const hide = () => cursor.classList.remove('on');
    document.addEventListener('click', hide);
    addEventListener('scroll', hide, { passive: true });
    root.addEventListener('pointerleave', hide);
  }

  /* ---------- Numeri che contano ---------- */
  if (!calm.matches) {
    const counting = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      counting.unobserve(e.target);
      const end = Number(e.target.textContent);
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 900);
        e.target.textContent = Math.round(end * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    $$('.facts strong').forEach((n) => counting.observe(n));
  }

  /* ---------- Hero: tre momenti ---------- */
  const hero = $('.hero');
  if (hero) {
    const buttons = $$('.moment', hero);
    const photos = $$('.stage img', hero);
    let at = 0;
    const show = (i) => {
      if (i === at) return;
      photos.forEach((p) => p.classList.remove('was'));
      photos[at].classList.replace('on', 'was');
      at = i;
      photos[at].classList.add('on');
      press(buttons, buttons[at]);
    };
    const choose = (i) => { hero.classList.remove('auto'); show(i); };
    buttons.forEach((b, i) => {
      b.addEventListener('click', () => choose(i));
      // La barra che si riempie è anche il timer: si ferma da sola con hover e focus.
      b.querySelector('i').addEventListener('animationend', () => {
        if (hero.classList.contains('auto')) show((i + 1) % buttons.length);
      });
    });
    arrows(buttons, choose);
    if (!calm.matches) hero.classList.add('auto');
  }

  /* ---------- Stack ---------- */
  const focus = $('.focus');
  if (focus) {
    const tiles = $$('.tile');
    let current = 0;
    const show = (i, animate) => {
      current = i;
      press(tiles, tiles[i]);
      const big = tiles[i].querySelector('.glyph').cloneNode(true);
      $('.glyph', focus).replaceWith(big);
      $('h3', focus).textContent = tiles[i].dataset.name;
      $('p', focus).textContent = t(tiles[i].dataset.text);
      if (animate) [big, $('.focus-txt', focus)].forEach((n) => { n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap'); });
    };
    tiles.forEach((b, i) => b.addEventListener('click', () => show(i, true)));
    arrows(tiles, (i) => show(i, true));
    onLang(() => show(current, false));
  }

  /* ---------- Filtri (progetti e staff) ---------- */
  $$('[data-filter-for]').forEach((group) => {
    const list = $(group.dataset.filterFor);
    const cards = [...list.children];
    const buttons = $$('[data-filter]', group);
    const count = group.parentElement.querySelector('output');
    const [one, many] = group.dataset.count.split('|');
    let active = 'all';
    const render = () => {
      const visible = cards.filter((c) => { c.hidden = active !== 'all' && !c.dataset.cat.split(' ').includes(active); return !c.hidden; });
      visible.forEach((c) => c.classList.add('in'));
      press(buttons, buttons.find((b) => b.dataset.filter === active));
      count.textContent = `${visible.length} ${t(visible.length === 1 ? one : many)}`;
    };
    const morph = (change) => {
      if (!document.startViewTransition || calm.matches) return change();
      root.classList.add('sorting');
      cards.forEach((c, i) => { c.style.viewTransitionName = `card-${i}`; });
      document.startViewTransition(change).finished.finally(() => {
        root.classList.remove('sorting');
        cards.forEach((c) => { c.style.viewTransitionName = ''; });
      });
    };
    buttons.forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.filter === active) return;
      active = b.dataset.filter;
      morph(render);
    }));
    onLang(render);

    const views = $$('[data-view]');
    if (list.id !== 'project-list') return;
    const setView = (view) => {
      list.classList.toggle('list', view === 'list');
      cards.forEach((c) => c.classList.add('in'));
      press(views, views.find((v) => v.dataset.view === view));
    };
    views.forEach((v) => v.addEventListener('click', () => { store.set('project-view', v.dataset.view); morph(() => setView(v.dataset.view)); }));
    if (store.get('project-view') === 'list') setView('list');

    // In elenco, l'anteprima del progetto segue il cursore.
    if (!mouse.matches) return;
    const peek = el('div', { className: 'peek' }, el('img', { alt: '' }));
    peek.ariaHidden = 'true';
    document.body.append(peek);
    list.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.proj');
      const on = card && list.classList.contains('list') && innerWidth > 900;
      peek.classList.toggle('on', Boolean(on));
      if (!on) return;
      const src = $('img', card).src;
      if (peek.firstChild.src !== src) peek.firstChild.src = src;
      const x = Math.min(e.clientX + 24, innerWidth - 324);
      const y = Math.min(Math.max(e.clientY - 100, 84), innerHeight - 220);
      peek.style.transform = `translate(${x}px,${y}px)`;
    });
    list.addEventListener('pointerleave', () => peek.classList.remove('on'));
    addEventListener('scroll', () => peek.classList.remove('on'), { passive: true });
  });

  /* ---------- Caroselli ---------- */
  $$('[data-rail]').forEach((section) => {
    const rail = $('.rail', section);
    const [prev, next] = $$('.rail-nav button', section);
    const step = () => rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    const update = () => {
      prev.disabled = rail.scrollLeft < 4;
      next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4;
    };
    const go = (d) => rail.scrollBy({ left: d * step(), behavior: calm.matches ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    rail.addEventListener('scroll', update, { passive: true });
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      const x = e.clientX;
      const from = rail.scrollLeft;
      const move = (m) => {
        if (Math.abs(m.clientX - x) > 4) rail.classList.add('drag');
        rail.scrollLeft = from - (m.clientX - x);
      };
      const end = () => {
        removeEventListener('pointermove', move);
        rail.classList.remove('drag');
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', end, { once: true });
      addEventListener('pointercancel', end, { once: true });
    });
    $$('img', rail).forEach((img) => { img.draggable = false; });
    new ResizeObserver(update).observe(rail);
  });

  /* ---------- Finestra a tutto schermo: foto, proof e video ---------- */
  const viewer = (() => {
    let dialog, title, count, view, thumbs, prev, next, items, at, opener, origin;
    const shut = () => {
      if (!dialog.open) return;
      const shown = view.classList.contains('zoom') ? null : view.firstElementChild;
      const back = origin?.(at);
      if (onScreen(back)) morph(shown, () => dialog.close(), () => back);
      else dialog.close();
    };
    const build = () => {
      title = el('h2', { id: 'viewer-title' });
      count = el('p');
      const close = el('button', { type: 'button', className: 'round', onclick: shut }, icon('xmark'));
      prev = el('button', { type: 'button', className: 'round', onclick: () => show(at - 1) }, icon('arrow-left'));
      next = el('button', { type: 'button', className: 'round', onclick: () => show(at + 1) }, icon('arrow-right'));
      onLang(() => { close.ariaLabel = t('Chiudi'); prev.ariaLabel = t('Immagine precedente'); next.ariaLabel = t('Immagine successiva'); });
      view = el('div', { className: 'view' });
      thumbs = el('div', { className: 'thumbs' });
      dialog = el('dialog', { className: 'box-view' }, el('header', {}, el('div', {}, title, count), close), view, el('footer', {}, prev, thumbs, next));
      dialog.setAttribute('aria-labelledby', 'viewer-title');
      dialog.addEventListener('keydown', (e) => {
        if (!items) return;
        if (e.key === 'ArrowLeft') show(at - 1);
        if (e.key === 'ArrowRight') show(at + 1);
      });
      let from = null;
      view.addEventListener('pointerdown', (e) => { from = e.pointerType === 'touch' && !view.classList.contains('zoom') ? e.clientX : null; });
      view.addEventListener('pointerup', (e) => {
        if (from !== null && items && Math.abs(e.clientX - from) > 45) show(at + (e.clientX < from ? 1 : -1));
        from = null;
      });
      dialog.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
      dialog.addEventListener('close', () => { view.replaceChildren(); opener?.focus({ preventScroll: true }); });
      document.body.append(dialog);
    };
    const show = (i) => {
      at = (i + items.length) % items.length;
      const item = items[at];
      const img = el('img', { src: item.src, alt: item.alt, className: 'swap' });
      img.addEventListener('click', () => view.classList.toggle('zoom'));
      view.classList.remove('zoom');
      view.replaceChildren(img);
      title.textContent = item.title;
      count.textContent = items.length > 1 ? `${at + 1} ${t('di')} ${items.length}` : t('Tocca l’immagine per ingrandirla');
      const buttons = [...thumbs.children];
      press(buttons, buttons[at]);
      buttons[at].scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    const open = (from) => {
      if (!dialog) build();
      opener = from;
      dialog.showModal();
    };
    return {
      gallery(list, start, from, source) {
        origin = source;
        morph(source?.(start), () => this.fillGallery(list, start, from), () => view.firstElementChild);
      },
      fillGallery(list, start, from) {
        open(from);
        items = list;
        thumbs.replaceChildren(...list.map((item, i) => {
          const b = el('button', { type: 'button', onclick: () => show(i) }, el('img', { src: item.src, alt: '' }));
          b.ariaLabel = `${item.title}, ${i + 1} ${t('di')} ${list.length}`;
          return b;
        }));
        [prev, next, thumbs].forEach((n) => { n.hidden = list.length < 2; });
        show(start);
      },
      video(id, start, label, url, from, tall = false) {
        const thumb = $('.shot', from);
        origin = thumb && (() => thumb);
        morph(thumb, () => this.fillVideo(id, start, label, url, from, tall), () => view.firstElementChild);
      },
      fillVideo(id, start, label, url, from, tall) {
        open(from);
        items = null;
        [prev, next, thumbs].forEach((n) => { n.hidden = true; });
        view.classList.remove('zoom');
        title.textContent = label;
        count.textContent = 'YouTube';
        const tube = el('div', { className: tall ? 'tube tall' : 'tube' });
        view.replaceChildren(tube);
        const play = () => {
          // YouTube rifiuta i siti aperti come file (errore 153): serve un indirizzo web.
          if (location.protocol === 'file:') {
            tube.replaceChildren(el('div', { className: 'gate' },
              el('p', { textContent: t('Hai aperto il sito come file dal PC: così YouTube non fa partire i video. Online funzionano.') }),
              el('a', { className: 'btn', href: url, target: '_blank', rel: 'noopener noreferrer' }, icon('play'), t('Apri su YouTube'))));
            return;
          }
          const frame = el('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&start=${start}`, title: label, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin' });
          tube.replaceChildren(frame);
        };
        if (consent.read()?.marketing) return play();
        const allow = el('button', { type: 'button', className: 'btn', textContent: t('Autorizza e guarda'), onclick: () => { consent.save(true); play(); } });
        tube.replaceChildren(el('div', { className: 'gate' },
          el('p', { textContent: t('Il video arriva da YouTube, che può trattare dati secondo le proprie informative. Vuoi autorizzarlo?') }),
          el('div', { className: 'btns' }, allow, el('a', { className: 'btn ghost', href: url, target: '_blank', rel: 'noopener noreferrer', textContent: t('Apri su YouTube') }))));
        allow.focus();
      }
    };
  })();

  $$('[data-video]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    viewer.video(a.dataset.video, a.dataset.start || 0, $('strong', a).textContent, a.href, a);
  }));
  const frames = $$('.frame');
  frames.forEach((b, i) => b.addEventListener('click', () => viewer.gallery(
    frames.map((f) => ({ src: $('img', f).src, alt: $('img', f).alt, title: $('strong', f).textContent })), i, b, (n) => $('img', frames[n]))));
  $$('[data-proofs]').forEach((b) => b.addEventListener('click', () => {
    const title = $('h3', b.closest('.staff')).textContent;
    const files = b.dataset.proofs.split(',');
    viewer.gallery(files.map((f, i) => ({ src: `${base}img/proofs/${f}`, title, alt: `${title}: proof ${i + 1}` })), 0, b);
  }));

  /* ---------- Scheda progetto ---------- */
  const portfolio = $('#project-list');
  if (portfolio) {
    let dialog, img, figure, kind, title, text, links, count, prev, next, cards, at;
    const shot = () => $('.shot', cards[at]);
    const shut = () => morph(img, () => dialog.close(), shot);
    const show = (i, animate) => {
      at = (i + cards.length) % cards.length;
      const card = cards[at];
      const source = $('img', card);
      const fresh = el('img', { src: source.src, alt: source.alt, className: animate ? 'swap' : '' });
      img.replaceWith(fresh);
      img = fresh;
      figure.style.setProperty('--img', `url("${source.src}")`);
      kind.textContent = $('.kind', card).textContent;
      title.textContent = $('h3', card).textContent;
      text.textContent = $('p', card).textContent;
      count.textContent = `${at + 1} ${t('di')} ${cards.length}`;
      links.replaceChildren(...$$('.links a', card).map((a, n) => {
        const b = a.cloneNode(true);
        b.className = n ? 'btn ghost' : 'btn';
        return b;
      }));
      const short = links.firstChild.href.match(/youtube\.com\/shorts\/([\w-]+)/);
      if (short) {
        const url = links.firstChild.href;
        links.firstChild.className = 'btn ghost';
        links.prepend(el('button', { type: 'button', className: 'btn', onclick: () => { dialog.close(); viewer.video(short[1], 0, title.textContent, url, card, true); } }, icon('play'), t('Guarda qui')));
      }
      if (animate) [title, text].forEach((n) => { n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap'); });
    };
    const build = () => {
      const round = (name, action) => el('button', { type: 'button', className: 'round', onclick: action }, icon(name));
      img = el('img');
      figure = el('figure', {}, img);
      [kind, count] = [el('span', { className: 'kind' }), el('span')];
      [title, text, links] = [el('h2', { id: 'sheet-title' }), el('p'), el('div', { className: 'btns' })];
      const close = round('xmark', shut);
      prev = round('arrow-left', () => show(at - 1, true));
      next = round('arrow-right', () => show(at + 1, true));
      onLang(() => { close.ariaLabel = t('Chiudi'); prev.ariaLabel = t('Progetto precedente'); next.ariaLabel = t('Progetto successivo'); });
      dialog = el('dialog', { className: 'sheet' }, el('div', { className: 'sheet-in' }, figure,
        el('div', { className: 'sheet-tx' }, el('div', { className: 'sheet-nav' }, count, prev, next, close), el('div', { className: 'body' }, kind, title, text), links)));
      dialog.setAttribute('aria-labelledby', 'sheet-title');
      closable(dialog, shut);
      // Col dito: di lato si cambia progetto, verso il basso si chiude.
      let from = null;
      figure.addEventListener('pointerdown', (e) => { from = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; });
      figure.addEventListener('pointerup', (e) => {
        if (!from) return;
        const [x, y] = [e.clientX - from[0], e.clientY - from[1]];
        from = null;
        if (y > 60 && y > Math.abs(x)) shut();
        else if (Math.abs(x) > 45 && cards.length > 1) show(at + (x < 0 ? 1 : -1), true);
      });
      dialog.addEventListener('close', () => $('.shot', cards[at]).focus({ preventScroll: true }));
      dialog.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') show(at - 1, true);
        if (e.key === 'ArrowRight') show(at + 1, true);
      });
      document.body.append(dialog);
    };
    portfolio.addEventListener('click', (e) => {
      const card = e.target.closest('.proj');
      if (!card || e.target.closest('.links') || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (!dialog) build();
      cards = [...portfolio.children].filter((c) => !c.hidden);
      [prev, next].forEach((b) => { b.hidden = cards.length < 2; });
      const i = cards.indexOf(card);
      morph($('.shot', card), () => { show(i, false); dialog.showModal(); }, () => img);
    });
  }

  /* ---------- Cookie ---------- */
  const consent = (() => {
    const read = () => {
      const raw = store.get('cookieConsent');
      if (raw === 'accepted') return { marketing: true };
      try { const v = JSON.parse(raw); return v && typeof v === 'object' ? v : null; } catch { return null; }
    };
    let last = null;
    let panel, choices, manage, toggle, opener;
    const save = (marketing) => {
      last = { necessary: true, analytics: false, marketing };
      store.set('cookieConsent', JSON.stringify(last));
      if (panel) close();
    };
    const close = () => { panel.hidden = true; opener?.focus({ preventScroll: true }); opener = null; };
    const build = () => {
      panel = el('section', { className: 'cookie', hidden: true, innerHTML: `
        <span class="badge"><i class="i i-shield-halved" aria-hidden="true"></i></span>
        <h2>La tua privacy, sotto il tuo controllo.</h2>
        <button class="round" type="button" data-c="close" aria-label="Chiudi"><i class="i i-xmark" aria-hidden="true"></i></button>
        <p>Scegli se autorizzare i video YouTube nel sito. Puoi cambiare idea quando vuoi dal pulsante Cookie in fondo alla pagina. <a href="${base}privacy/#privacy-cookie">Informativa</a></p>
        <div class="btns" data-c="choices"><button class="btn ghost" type="button" data-c="no">Solo necessari</button><button class="btn ghost" type="button" data-c="more">Personalizza</button><button class="btn ghost" type="button" data-c="yes">Accetta tutti</button></div>
        <div data-c="manage" hidden><div class="manage"><div class="always"><span>Cookie necessari<small>Servono al funzionamento delle preferenze.</small></span><span>Sempre attivi</span></div>
        <label><span>Contenuti di terze parti<small>Caricano i video YouTube incorporati nel sito.</small></span><input type="checkbox" id="marketing"></label></div>
        <div class="btns"><button class="btn ghost" type="button" data-c="back">Indietro</button><button class="btn" type="button" data-c="save">Salva preferenze</button></div></div>` });
      panel.setAttribute('aria-label', 'Preferenze cookie');
      const part = (n) => $(`[data-c=${n}]`, panel);
      [choices, manage, toggle] = [part('choices'), part('manage'), $('input', panel)];
      const more = (on) => { choices.hidden = on; manage.hidden = !on; };
      part('no').onclick = () => save(false);
      part('yes').onclick = () => save(true);
      part('more').onclick = () => { more(true); toggle.focus(); };
      part('back').onclick = () => { more(false); part('more').focus(); };
      part('save').onclick = () => save(toggle.checked);
      part('close').onclick = close;
      panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      document.body.append(panel);
      window.siteApplyLanguage(panel);
    };
    const open = (from, detail) => {
      if (!panel) build();
      opener = from;
      toggle.checked = Boolean((read() || last)?.marketing);
      choices.hidden = detail;
      manage.hidden = !detail;
      panel.hidden = false;
      if (from) toggle.focus({ preventScroll: true });
    };
    $$('[data-cookies]').forEach((b) => b.addEventListener('click', () => open(b, true)));
    if (!read()) setTimeout(() => { if (!read() && !last && !$('dialog[open]')) open(null, false); }, 2500);
    return { read: () => read() || last, save };
  })();

  /* ---------- Ricerca rapida (Ctrl K) ---------- */
  const go = (href) => () => { location.href = base + href; };
  const out = (url) => () => { window.open(url, '_blank', 'noopener'); };
  const index = [
    ['house', 'Home', 'Pagina', go('./')], ['share-nodes', 'Social', 'Pagina', go('social/')],
    ['users', 'Staff Experience', 'Pagina', go('staffexp/')], ['calendar', 'Eventi', 'Pagina', go('eventi/')],
    ['envelope', 'Contatti', 'Pagina', go('contact/')], ['shield-halved', 'Informativa sulla privacy', 'Pagina', go('privacy/')],
    ['moon', 'Cambia tema', 'Azione', () => setTheme()],
    ['globe', 'Italiano / English', 'Azione', () => window.siteSetLanguage(window.siteLanguage() === 'en' ? 'it' : 'en')],
    ['copy', 'Copia indirizzo email', 'Azione', () => copy('gio@giospezia.it')],
    ['video', 'Creator', 'Sezione', go('#contenuti')], ['dumbbell', 'Atleta', 'Sezione', go('#atleta')],
    ['code', 'Il mio stack', 'Sezione', go('#competenze')], ['graduation-cap', 'Il mio percorso', 'Sezione', go('#percorso')],
    ['laptop-code', 'Cosa faccio', 'Sezione', go('#services')], ['cubes', 'Progetti', 'Sezione', go('#projects')],
    ['copy', 'Codici da usare', 'Sezione', go('#partner')],
    ['globe', 'MythicMaster', 'Progetto', out('https://www.mythicmaster.it/')],
    ['cubes', 'SpicyQoL', 'Progetto', out('https://github.com/GiovanniSpezia/SpicyQoL')],
    ['cubes', 'BoomCraft', 'Progetto', out('https://github.com/GiovanniSpezia/BoomCraft')],
    ['globe', 'Crearredo', 'Progetto', out('https://www.crearredo.net/')],
    ['globe', 'CPS Test', 'Progetto', out('https://cpstest.giospezia.it')],
    ['globe', 'Inkpace', 'Progetto', out('https://inkpace.giospezia.it')],
    ['code', 'Minecraft Color', 'Progetto', out('https://giovannispezia.github.io/MinecraftColors/')],
    ['instagram', 'Instagram', 'Canale', out('https://www.instagram.com/giospezia06/')],
    ['youtube', 'YouTube', 'Canale', out('https://www.youtube.com/@GioSpezia')],
    ['tiktok', 'TikTok', 'Canale', out('https://www.tiktok.com/@giospezia06')],
    ['facebook', 'Facebook', 'Canale', out('https://www.facebook.com/profile.php?id=61579622813173')],
    ['twitch', 'Twitch', 'Canale', out('https://www.twitch.tv/giospezia')],
    ['telegram', 'Telegram', 'Canale', out('https://t.me/GiovaSpezia')],
    ['github', 'GitHub', 'Canale', out('https://github.com/giovannispezia')],
    ['linkedin-in', 'LinkedIn', 'Canale', out('https://www.linkedin.com/in/giovanni-spezia-71577124b/')]
  ];
  let palette;
  const openPalette = () => {
    if (!palette) {
      const input = el('input', { type: 'text', id: 'palette-input', autocomplete: 'off', spellcheck: false });
      const glide = el('li', { className: 'glide', role: 'presentation' });
      const plural = { Pagina: 'Pagine', Azione: 'Azioni', Sezione: 'Sezioni', Progetto: 'Progetti', Canale: 'Canali' };
      const hints = el('footer');
      let options = [];
      const list = el('ul', { id: 'palette-list', role: 'listbox' });
      const none = el('p', { className: 'none', hidden: true });
      Object.entries({ role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list', 'aria-autocomplete': 'list' }).forEach(([k, v]) => input.setAttribute(k, v));
      palette = el('dialog', { className: 'pal' }, el('div', { className: 'pal-in' }, icon('magnifying-glass'), input), list, none, hints);
      const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      let found = [];
      let at = 0;
      const mark = (i) => {
        if (!found.length) { input.removeAttribute('aria-activedescendant'); return; }
        at = (i + found.length) % found.length;
        options.forEach((li, n) => li.setAttribute('aria-selected', String(n === at)));
        input.setAttribute('aria-activedescendant', `pal-${at}`);
        glide.style.setProperty('--y', `${options[at].offsetTop}px`);
        glide.style.setProperty('--h', `${options[at].offsetHeight}px`);
        options[at].scrollIntoView({ block: 'nearest' });
      };
      const run = (i) => { palette.close(); found[i][3](); };
      const render = () => {
        const q = plain(input.value.trim());
        found = index.filter(([, label, kind]) => plain(`${label} ${t(label)} ${t(kind)}`).includes(q));
        options = found.map(([ic, label, kind], i) => el('li', { id: `pal-${i}`, role: 'option', onclick: () => run(i), onpointermove: () => { if (i !== at) mark(i); } }, icon(ic), el('span', { textContent: t(label) }), el('small', { textContent: t(kind) })));
        const rows = options.flatMap((li, i) => (i && found[i][2] === found[i - 1][2] ? [li] : [el('li', { className: 'group', role: 'presentation', textContent: t(plural[found[i][2]]) }), li]));
        list.replaceChildren(glide, ...rows);
        list.hidden = !found.length;
        none.hidden = Boolean(found.length);
        none.textContent = t('Nessun risultato. Prova con «progetti» o «email».');
        mark(0);
      };
      input.addEventListener('input', render);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); mark(at + 1); }
        if (e.key === 'ArrowUp') { e.preventDefault(); mark(at - 1); }
        if (e.key === 'Enter' && found.length) { e.preventDefault(); run(at); }
      });
      palette.addEventListener('click', (e) => { if (e.target === palette) palette.close(); });
      palette.refresh = () => {
        hints.replaceChildren(...[['↑↓', 'per muoverti'], ['Invio', 'per aprire'], ['Esc', 'per chiudere']].map(([k, d]) => el('span', {}, el('kbd', { textContent: t(k) }), t(d))));
        input.value = ''; input.placeholder = input.ariaLabel = palette.ariaLabel = t('Cerca pagine, progetti, canali'); render(); };
      document.body.append(palette);
    }
    if (palette.open || $('dialog[open]')) return;
    menu(false);
    palette.showModal();
    palette.refresh();
  };
  $$('[data-palette]').forEach((b) => b.addEventListener('click', openPalette));
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  });

  /* ---------- Social: canali che si aprono e foto in movimento ---------- */
  const chans = $$('.chan');
  if (chans.length) {
    const buttons = chans.map((c) => $('.chan-b', c));
    let timer;
    const show = (i, follow) => {
      chans.forEach((c, n) => {
        c.classList.toggle('on', n === i);
        buttons[n].setAttribute('aria-expanded', String(n === i));
        $('.chan-in', c).inert = n !== i;
      });
      // Su telefono chi sta sopra si richiude: il canale scelto resta in vista.
      if (follow && innerWidth <= 900) setTimeout(() => chans[i].scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'instant' : 'smooth' }), 480);
    };
    chans.forEach((c, i) => {
      buttons[i].addEventListener('click', () => show(i, true));
      c.addEventListener('pointerenter', () => { clearTimeout(timer); if (mouse.matches && innerWidth > 900) timer = setTimeout(() => show(i), 110); });
      c.addEventListener('pointerleave', () => clearTimeout(timer));
    });
    arrows(buttons, (i) => show(i));
    show(0);

    const feed = $('.feed');
    const hold = $('.hold', feed);
    const label = () => { hold.ariaLabel = t(feed.classList.contains('still') ? 'Riprendi il movimento' : 'Ferma il movimento'); };
    hold.addEventListener('click', () => { hold.setAttribute('aria-pressed', String(feed.classList.toggle('still'))); label(); });
    onLang(label);
  }

  /* ---------- Eventi: schede ---------- */
  const tabs = $$('[role=tab]');
  if (tabs.length) {
    const show = (i) => tabs.forEach((tab, n) => {
      const on = n === i;
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      panel.classList.toggle('swap', on);
    });
    tabs.forEach((tab, i) => tab.addEventListener('click', () => show(i)));
    arrows(tabs, show);
    const fromHash = (behavior) => {
      const i = tabs.findIndex((tab) => `#${tab.getAttribute('aria-controls')}` === location.hash);
      if (i < 0) return false;
      show(i);
      requestAnimationFrame(() => tabs[0].parentElement.scrollIntoView({ behavior }));
      return true;
    };
    if (!fromHash('instant')) show(0);
    else addEventListener('load', () => fromHash('instant'), { once: true });
    addEventListener('hashchange', () => fromHash('auto'));
  }

  /* ---------- Contatti ---------- */
  const form = $('#contactForm');
  if (form) {
    const f = form.elements;
    const needed = [f.nome, f.email, f.oggetto, f.messaggio];
    const preview = $('#email-preview');
    const en = () => window.siteLanguage() === 'en';
    const valid = (field) => field.value.trim() !== '' && field.checkValidity();
    const check = (field) => {
      const ok = valid(field);
      const note = document.getElementById(`${field.id}-error`);
      field.setAttribute('aria-invalid', String(!ok));
      note.hidden = ok;
      note.textContent = ok ? '' : t(field.type === 'email' && field.value.trim() ? 'Inserisci un indirizzo email valido.' : 'Completa questo campo.');
      return ok;
    };
    const body = (blank = '') => {
      const v = (field) => field.value.trim() || blank;
      const w = en() ? ['Name', 'Email', 'Request type', 'Subject', 'Message'] : ['Nome', 'Email', 'Tipologia', 'Oggetto', 'Messaggio'];
      const type = $('.pill:has(:checked) span', form);
      return [`${w[0]}: ${v(f.nome)}`, `${w[1]}: ${v(f.email)}`, ...(type ? [`${w[2]}: ${type.textContent}`] : []),
        `${w[3]}: ${v(f.oggetto)}`, '', `${w[4]}:`, v(f.messaggio)];
    };
    const update = () => {
      const done = needed.filter(valid).length;
      $('[data-from]', preview).textContent = f.email.value.trim() || '…';
      const length = f.messaggio.value.length;
      $('.meter span').style.width = `${done * 25}%`;
      $('#form-progress').textContent = en() ? `${done} of 4 essential fields` : `${done} di 4 campi essenziali`;
      $('#message-count').textContent = en() ? `${length} character${length === 1 ? '' : 's'}` : `${length} ${length === 1 ? 'carattere' : 'caratteri'}`;
      $('pre', preview).textContent = body('…').join('\n');
      $('[data-subject]', preview).textContent = f.oggetto.value.trim() || '…';
    };
    needed.forEach((field) => {
      field.addEventListener('blur', () => { if (field.value) check(field); });
      field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') check(field); });
    });
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    $('[data-copy-mail]').addEventListener('click', () => copy(body('…').join('\n'), t('Ora incollalo nella tua email.')));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const wrong = needed.filter((field) => !check(field));
      if (wrong.length) {
        wrong[0].scrollIntoView({ block: 'center' });
        wrong[0].focus({ preventScroll: true });
        return;
      }
      say(t('Apro il tuo programma email…'));
      location.href = `mailto:gio@giospezia.it?subject=${encodeURIComponent(f.oggetto.value.trim())}&body=${encodeURIComponent(body().join('\r\n'))}`;
    });
    onLang(() => { update(); needed.forEach((field) => { if (field.getAttribute('aria-invalid') === 'true') check(field); }); });
  }

  /* ---------- Cinema e teatro (voci in js/cinema-teatro-data.js) ---------- */
  const compare = $('.compare input');
  compare?.addEventListener('input', () => compare.parentElement.style.setProperty('--x', `${compare.value}%`));
  const work = $('#esperienze-list');
  if (work) {
    const data = window.cinemaTeatroData || {};
    const pick = (entry, key) => (window.siteLanguage() === 'en' && entry[`${key}En`]) || entry[key];
    const fill = (box, entries, empty) => {
      box.replaceChildren(...entries.map((entry) => {
        const link = /^https?:\/\//.test(entry.proof || '') && el('a', { className: 'link', href: entry.proof, target: '_blank', rel: 'noopener noreferrer', textContent: t('Vedi il materiale') });
        const meta = [pick(entry, 'role') || pick(entry, 'provider'), entry.year].filter(Boolean).join(', ');
        return el('div', { className: 'entry' }, el('strong', { textContent: pick(entry, 'title') }), meta && el('p', { textContent: meta }), entry.description && el('p', { textContent: pick(entry, 'description') }), link);
      }));
      if (!entries.length) box.append(el('strong', { textContent: t('Archivio in preparazione') }), el('p', { className: 'muted', textContent: t(empty) }));
    };
    const buttons = $$('[data-work]');
    let kind = 'cinema';
    const render = () => {
      const clean = (list) => (Array.isArray(list) ? list.filter((x) => x?.title) : []);
      fill($('#corsi-list'), clean(data.corsi), 'Qui troverai corsi e laboratori, con scuola, anno e contenuti del percorso.');
      fill($('#certificati-list'), clean(data.certificati), 'Qui troverai gli attestati e i certificati, con ente e data di rilascio.');
      fill(work, clean(data.esperienze).filter((x) => x.type === kind), 'I progetti e i ruoli di questa area saranno pubblicati qui.');
      press(buttons, buttons.find((b) => b.dataset.work === kind));
      $('#work-title').textContent = t(kind === 'cinema' ? 'Cinema' : 'Teatro');
    };
    buttons.forEach((b) => b.addEventListener('click', () => { kind = b.dataset.work; render(); }));
    onLang(render);
  }

  /* ---------- 404 ---------- */
  const path = $('#error-path');
  if (path) {
    try { path.textContent = decodeURI(location.pathname); } catch { path.textContent = location.pathname; }
    const back = $('#go-back');
    let inside = false;
    try { inside = history.length > 1 && new URL(document.referrer).origin === location.origin; } catch { /* visita diretta */ }
    back.hidden = !inside;
    back.addEventListener('click', () => history.back());
  }
})();
