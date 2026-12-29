/* Zerano Automation. No libraries. Each block runs only on the page that has its element. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
    drop(k) { try { localStorage.removeItem(k); } catch { /* private mode */ } }
  };
  const whenSeen = (el, fn, amount = .35) => new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: amount }).observe(el);
  async function copy(text, button) {
    const was = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
    catch { button.textContent = 'Copy blocked. Select the text instead'; }
    setTimeout(() => { button.textContent = was; }, 2200);
  }

  /* ---------- Header and menu ---------- */
  const head = $('.head'), menu = $('.menu');
  const stick = () => head.classList.toggle('stuck', scrollY > 8);
  addEventListener('scroll', stick, { passive: true }); stick();
  $('.burger').onclick = () => menu.showModal();
  $('.close', menu).onclick = () => menu.close();
  menu.onclick = e => { if (e.target.closest('a')) menu.close(); };
  $$('[data-year]').forEach(n => { n.textContent = new Date().getFullYear(); });

  /* ---------- The number that gets wider as the hours pile up ---------- */
  function setBig(el, hours, limit = 1500) {
    const text = Math.round(hours).toLocaleString('en-US');
    el.textContent = text;
    el.style.fontStretch = 70 + 55 * Math.min(1, Math.sqrt(hours / limit)) + '%';
    // long totals shrink to fit instead of running off the edge
    el.style.fontSize = '';
    const room = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2;
    const range = document.createRange(); range.selectNodeContents(el);
    const w = range.getBoundingClientRect().width;
    if (w > room) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * room / w * .98 + 'px';
  }

  /* ---------- Home: the machine ---------- */
  const machine = $('[data-machine]');
  if (machine) {
    const { runs, icons } = JSON.parse($('#runs').textContent);
    const track = $('.track', machine), steps = $$('.step', track), say = $('.m-say', machine);
    const tabs = $$('.tabs button', machine), again = $('[data-run]', machine);
    const autoBar = $('.race .auto', machine), autoTime = $('[data-auto]', machine);
    const wire = make('li', 'wire'), token = make('li', 'token');
    wire.setAttribute('aria-hidden', 'true'); token.setAttribute('aria-hidden', 'true');
    track.append(wire, token);
    let which = 0, frame = 0, points = [];
    const slider = $('#perweek');
    const minutes = () => runs[which].steps.reduce((a, s) => a + s[3], 0);

    function measure() {
      const t = track.getBoundingClientRect();
      points = steps.map(s => { const r = $('.dia', s).getBoundingClientRect(); return [r.left - t.left + r.width / 2, r.top - t.top + r.height / 2]; });
      const [a, b] = [points[0], points[4]], flat = Math.abs(a[1] - b[1]) < 4;
      Object.assign(wire.style, flat ? { left: a[0] + 'px', top: a[1] - 2 + 'px', width: b[0] - a[0] + 'px', height: '4px' }
        : { left: a[0] - 2 + 'px', top: a[1] + 'px', width: '4px', height: b[1] - a[1] + 'px' });
    }
    function hours() {
      const n = +slider.value, m = minutes();
      $('[data-n]').textContent = n; $('[data-min]').textContent = m;
      setBig($('[data-big]'), n * m * 52 / 60);
    }
    function fill() {
      runs[which].steps.forEach((s, i) => {
        const el = steps[i];
        el.className = 'step';
        $('.dia', el).innerHTML = icons[s[0]];
        $('h3', el).textContent = s[1];
        $('.note span', el).textContent = s[2]; $('.note b', el).textContent = s[3] + ' min';
        $('.out strong', el).textContent = s[4]; $('.out span', el).textContent = s[5];
      });
      tabs.forEach((t, i) => t.setAttribute('aria-pressed', i === which));
      $('[data-hand]', machine).textContent = minutes() + ' min';
      hours();
    }
    function finish() {
      const end = runs[which].steps[4][6];
      steps.forEach(s => { s.className = 'step done'; });
      token.style.opacity = 0;
      autoTime.textContent = end.toFixed(1) + ' s';
      autoBar.style.width = end / (minutes() * 60) * 100 + '%';
      say.textContent = `Done in ${end.toFixed(1)} seconds. By hand, you would still be on step one. (Sample data, typical timings.)`;
      again.textContent = 'Run it again';
    }
    function run() {
      cancelAnimationFrame(frame); fill(); measure();
      if (still) return finish();
      const at = runs[which].steps.map(s => s[6]), end = at[4], t0 = performance.now();
      say.textContent = 'Running in real time.'; again.textContent = 'Start over'; autoBar.style.width = 0;
      token.style.opacity = 1;
      (function tick(now) {
        const t = Math.max(0, now - t0) / 1000;
        let i = at.findIndex(x => t < x); if (i < 0) return finish();
        steps.forEach((s, k) => { const c = k < i ? 'step done' : k === i ? 'step now' : 'step'; if (s.className !== c) s.className = c; });
        // the square travels during the first part of each gap, then waits while the step works
        const from = i ? at[i - 1] : 0, p = i ? Math.min(1, (t - from) / Math.min(.6, (at[i] - from) * .5)) : 1;
        const k = p * p * (3 - 2 * p), a = points[Math.max(0, i - 1)], b = points[i];
        token.style.left = a[0] + (b[0] - a[0]) * k + 'px'; token.style.top = a[1] + (b[1] - a[1]) * k + 'px';
        token.style.opacity = i && p < 1 ? 1 : 0;
        autoTime.textContent = t.toFixed(1) + ' s'; autoBar.style.width = t / (minutes() * 60) * 100 + '%';
        frame = requestAnimationFrame(tick);
      })(t0);
    }
    tabs.forEach((t, i) => { t.onclick = () => { which = i; run(); }; });
    again.onclick = run; slider.oninput = hours;
    new ResizeObserver(() => { measure(); hours(); }).observe(track);
    fill();
    document.fonts.ready.then(() => { measure(); hours(); });
    whenSeen(track, () => setTimeout(run, still ? 0 : 900), .15);
  }

  /* ---------- Client logos: an endless carousel ---------- */
  $$('.clients ul').forEach(list => {
    const box = make('div', 'marquee'), own = [...list.children];
    list.before(box); box.append(list);
    // one set is the logos twice over, so it is always wider than the screen; the second set follows it
    for (let n = 0; n < 3; n++) own.forEach(li => {
      const twin = li.cloneNode(true); twin.setAttribute('aria-hidden', 'true'); $('img', twin).alt = ''; list.append(twin);
    });
    box.style.setProperty('--t', own.length * 5.5 + 's');
  });

  /* ---------- Sticky note at the foot of each page ---------- */
  $$('[data-handover]').forEach(f => {
    f.onsubmit = e => {
      e.preventDefault();
      const v = $('textarea', f).value.trim();
      if (!v) { $('textarea', f).focus(); return; }
      store.set('zerano-note', 'I am tired of ' + v);
      location.href = '/contact';
    };
  });

  /* ---------- Contact: bring the note or the calculator result along ---------- */
  const carried = $('[data-carried]');
  if (carried) {
    const note = store.get('zerano-note');
    if (typeof note === 'string' && note) {
      const mail = $('[data-cmail]', carried), pre = $('pre', carried);
      carried.hidden = false; pre.textContent = note;
      mail.href += '?subject=' + encodeURIComponent('Automation audit') + '&body=' + encodeURIComponent(note);
      $('[data-ccopy]', carried).onclick = e => copy(note, e.target);
      $('[data-cdrop]', carried).onclick = () => { store.drop('zerano-note'); carried.hidden = true; };
    }
  }

  /* ---------- Services: mark where you are ---------- */
  const toc = $('.toc');
  if (toc) {
    const links = $$('a', toc), parts = links.map(a => $(a.hash));
    const mark = () => { let i = parts.findLastIndex(p => p.getBoundingClientRect().top < innerHeight * .45); links.forEach((a, k) => a.classList.toggle('on', k === Math.max(0, i))); };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  /* ---------- Process: the square follows your scroll ---------- */
  const line = $('[data-line]');
  if (line) {
    const move = () => { const r = line.getBoundingClientRect(); line.style.setProperty('--p', Math.max(0, Math.min(1, (innerHeight * .5 - r.top) / r.height)).toFixed(4)); };
    addEventListener('scroll', move, { passive: true }); addEventListener('resize', move); move();
  }

  /* ---------- Demo: lead reply ---------- */
  const reply = $('[data-reply]');
  if (reply) {
    const fix = {
      'Answering leads faster': ['answering leads faster', 'We would connect your form, phone and chat to one place, so every lead gets a reply like this one.'],
      'Copying data between tools': ['copying data between tools', 'We would link the tools you use, so a change in one shows up in the others.'],
      'Creating invoices': ['creating invoices', 'We would create each invoice the moment a deal is won, using the details already in your CRM.'],
      'Building reports': ['building reports', 'We would send live numbers to one dashboard, with a summary in your inbox every Monday.']
    };
    const times = [0, 1.2, 2.9, 4, 6], items = $$('.log li', reply), box = $('[data-mail]', reply), go = $('form .btn', reply);
    $('form', reply).onsubmit = async e => {
      e.preventDefault();
      const name = $('#r-name').value.trim().split(/\s+/)[0] || 'there', co = $('#r-co').value.trim() || 'your company', [need, how] = fix[$('#r-need').value];
      go.disabled = true; items.forEach(i => i.classList.remove('on')); box.replaceChildren(make('p', '', 'Writing...'));
      for (let i = 0; i < 5; i++) { await wait(i ? (times[i] - times[i - 1]) * 1000 : 0); items[i].classList.add('on'); }
      const now = new Date(), h = now.getHours(), late = h >= 18 || h < 8 || now.getDay() % 6 === 0;
      box.replaceChildren(make('p', '', `Hi ${name},`), make('p', '', `Thanks for asking about ${need} at ${co}. ${how}`), make('p', '', 'The next step is a short audit, so we can see how you do it today. Which day suits you?'), make('p', '', 'Zerano Automation'),
        make('p', 'sent', `Sent at ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}, 6 seconds after you pressed send.${late ? ' Nobody had to be at a desk.' : ''}`));
      go.disabled = false;
    };
  }

  /* ---------- Demo: inbox ---------- */
  const inbox = $('[data-inbox]');
  if (inbox) {
    const rules = [
      ['human', /complain|lawyer|legal|angry|unaccept|cancel|urgent|refund/i, 'Sensitive, so a person decides'],
      ['accounts', /invoice|payment|paid|receipt|bill|statement|overdue/i, 'Invoice details logged'],
      ['sales', /quote|pricing|price|demo|seats|proposal|partner|buy|interested/i, 'Deal opened in the CRM'],
      ['support', /login|log in|password|error|broken|not working|help|how do i|bug|reset/i, 'Ticket opened with a summary']
    ];
    const first = ['Invoice A-2291 is overdue', 'Need a quote for 40 seats', 'Login not working since Monday', 'I want to cancel my contract', 'Payment receipt for October', 'Are you open to a partner deal?', 'How do I reset my password?', 'This is unacceptable. Call me.'];
    const pile = $('[data-pile]', inbox), button = $('[data-sort]', inbox), stat = $('[data-istat]', inbox), standing = stat.textContent;
    let sorted = false;
    const judge = s => rules.find(r => r[1].test(s)) || ['human', null, 'Not sure, so it asks a person'];
    const card = s => { const c = make('div', 'em'); c.append(make('b', '', s), make('small', '', judge(s)[2])); c.dataset.to = judge(s)[0]; return c; };
    const count = () => $$('[data-c]', inbox).forEach(c => { const n = $(`[data-lane=${c.dataset.c}]`, inbox).children.length; c.textContent = n || ''; });
    function sort(cards) {
      const from = cards.map(c => c.getBoundingClientRect());
      cards.forEach(c => $(`[data-lane=${c.dataset.to}]`, inbox).append(c));
      if (!still) cards.forEach((c, i) => {
        const to = c.getBoundingClientRect();
        c.animate([{ transform: `translate(${from[i].left - to.left}px, ${from[i].top - to.top}px)` }, { transform: 'none' }], { duration: 620, delay: i * 90, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'backwards' });
      });
      count();
    }
    function reset() { sorted = false; $$('.got', inbox).forEach(g => g.replaceChildren()); pile.replaceChildren(...first.map(card)); count(); button.textContent = 'Sort the inbox'; stat.textContent = standing; }
    button.onclick = () => {
      if (sorted) return reset();
      const cards = $$('.em', pile); sorted = true; sort(cards); button.textContent = 'Fill it up again';
      stat.textContent = `${cards.length} emails sorted. ${standing}`;
    };
    $('form', inbox).onsubmit = e => {
      e.preventDefault(); const f = $('#i-sub'), v = f.value.trim(); if (!v) { f.focus(); return; }
      const c = card(v); pile.prepend(c); f.value = '';
      if (sorted) sort([c]);
    };
    reset();
  }

  /* ---------- Demo: won deal prints its own receipt ---------- */
  const won = $('[data-won]');
  if (won) {
    const lines = ['Deal marked as won', 'Invoice INV-1048 created for $12,400', 'Client added to accounting', 'Project opened with 6 tasks', 'Folder shared with the client', 'Welcome email sent', 'Three times offered for the kickoff call'];
    const at = [0, .8, 1.4, 2.3, 2.9, 3.6, 4.2], sw = $('.switch', won), rec = $('.receipt', won), list = $('ol', rec);
    let turn = 0;
    sw.onclick = async () => {
      const on = sw.getAttribute('aria-checked') !== 'true', mine = ++turn;
      sw.setAttribute('aria-checked', on); $('span', sw).textContent = on ? 'Won' : 'Mark as won';
      const slide = y => { const was = rec.style.getPropertyValue('--y') || 'calc(100% - 34px)'; rec.style.setProperty('--y', y); return still ? null : rec.animate([{ translate: `0 ${was}` }, { translate: `0 ${y}` }], { duration: 420, easing: 'ease-out' }); };
      if (!on) { slide('calc(100% - 34px)'); return; }
      list.replaceChildren(...lines.map((l, i) => { const li = make('li'); li.append(make('span', 'num', at[i].toFixed(1) + ' s'), make('span', '', l)); return li; }));
      rec.style.setProperty('--y', 'calc(100% - 34px)');
      // the paper feeds up out of the slot, one line at a time
      const top = rec.getBoundingClientRect().top;
      const rows = [...list.children], ends = rows.map(r => r.getBoundingClientRect().bottom - top), full = rec.offsetHeight;
      for (let i = 0; i < rows.length; i++) {
        await wait(i ? (at[i] - at[i - 1]) * 1000 : 250); if (mine !== turn) return;
        slide((i === rows.length - 1 ? 0 : full - ends[i] - 2) + 'px');
      }
    };
  }

  /* ---------- Demo: two-way sync ---------- */
  const sync = $('[data-sync]');
  if (sync) {
    const val = $('#s-val'), stage = $('#s-stage'), link = $('.link i', sync), job = $('.jobcard', sync);
    let turn = 0;
    const flash = p => { p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash'); };
    async function send() {
      const mine = ++turn, n = parseInt(val.value.replace(/\D/g, ''), 10) || 0, tall = innerWidth <= 860;
      if (!still) link.animate([{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: tall ? '0 70px' : link.parentElement.clientWidth + 'px 0' }], { duration: 480, easing: 'cubic-bezier(.6,0,.15,1)' });
      await wait(480); if (mine !== turn) return;
      const amt = '$' + n.toLocaleString('en-US'), inv = ['Waiting for the win', 'Draft ready', 'INV-1048 sent'][stage.selectedIndex];
      $('[data-amt]', sync).textContent = amt; $('[data-inv]', sync).textContent = inv; flash($('[data-bill]', sync));
      const box = $(`[data-st="${stage.selectedIndex}"]`, sync);
      if (job.parentElement !== box) {
        const a = job.getBoundingClientRect(); box.append(job); const b = job.getBoundingClientRect();
        if (!still) job.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.6,0,.15,1)' });
      }
    }
    let typing; val.oninput = () => { clearTimeout(typing); typing = setTimeout(send, 350); };
    val.onblur = () => { val.value = (parseInt(val.value.replace(/\D/g, ''), 10) || 0).toLocaleString('en-US'); };
    stage.onchange = send;
  }

  /* ---------- Demo: contract ---------- */
  const con = $('[data-contract]');
  if (con) {
    const f = { client: $('#c-client'), serv: $('#c-serv'), fee: $('#c-fee'), date: $('#c-date') };
    const d = new Date(); d.setDate(d.getDate() + 14);
    f.date.value = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    const filed = $('.filed', con), canvas = $('canvas', con), ctx = canvas.getContext('2d'), hint = $('.sign span', con);
    let inked = false;
    const read = { client: () => f.client.value.trim(), serv: () => f.serv.value.toLowerCase().replace('ai ', 'an AI ').replace(/^crm/, 'CRM'), fee: () => f.fee.value.trim(),
      date: () => { const [y, m, day] = f.date.value.split('-').map(Number); return y ? new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''; } };
    const blank = { client: 'client name', serv: 'service', fee: 'fee', date: 'start date' };
    const file = () => { filed.textContent = inked ? `Signed, emailed to both sides and filed as Agreement ${read.client() || 'client'}.pdf` : ''; };
    const draw = () => { for (const m of $$('[data-o]', con)) { const v = read[m.dataset.o](); m.textContent = v || blank[m.dataset.o]; m.classList.toggle('empty', !v); } file(); };
    Object.values(f).forEach(x => { x.oninput = draw; }); draw();
    const size = () => { const k = devicePixelRatio || 1, w = canvas.clientWidth * k | 0; if (canvas.width === w) return; canvas.width = w; canvas.height = canvas.clientHeight * k; ctx.scale(k, k); clear(); };
    const pen = () => { ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = '#2442a5'; };
    function clear() { ctx.clearRect(0, 0, canvas.width, canvas.height); inked = false; hint.hidden = false; file(); }
    let last = null;
    const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); last = spot(e); hint.hidden = true; pen(); };
    canvas.onpointermove = e => { if (!last) return; const p = spot(e); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; inked = true; };
    canvas.onpointerup = canvas.onpointercancel = () => { last = null; if (inked) file(); else hint.hidden = false; };
    $('[data-clear]', con).onclick = clear;
    $('[data-auto-sign]', con).onclick = () => { clear(); pen(); ctx.font = `italic ${Math.min(44, canvas.clientWidth / 7)}px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive`; ctx.fillText('Jordan Rivera', 12, 78, canvas.clientWidth - 24); inked = true; hint.hidden = true; file(); };
    new ResizeObserver(size).observe(canvas);
  }

  /* ---------- Demo: report ---------- */
  const rep = $('[data-report]');
  if (rep) {
    const TOP = 50, goal = $('#g'), bar = $('.bar.this', rep), msg = $('.msg', rep), cell = $('tbody tr:last-child td:last-child', rep), sale = $('[data-sale]', rep);
    let now = 27;
    const mon = new Date(); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
    const names = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(d.getDate() - 7 * (7 - i)); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); });
    names.forEach((n, i) => { $$('.wk span', rep)[i].textContent = n; $$('tbody tr', rep)[i].cells[0].textContent = n; });
    const draw = () => {
      const t = +goal.value, gap = t - now;
      $('.goal', rep).style.setProperty('--t', t / TOP * 100 + '%'); $('[data-g]', rep).textContent = $('[data-g2]', rep).textContent = `$${t}k`;
      bar.style.setProperty('--v', now / TOP * 100 + '%'); $('span', bar).textContent = cell.textContent = `$${now}k`;
      msg.classList.toggle('bad', gap > 0);
      msg.replaceChildren(make('b', '', gap > 0 ? `$${gap}k short of target` : 'On target'), document.createTextNode(gap > 0 ? 'A message just went to the sales channel, with the open deals most likely to close the gap.' : 'No message needed. Nobody had to check.'));
      sale.textContent = now + 4 > 47 ? 'Start the week over' : 'Add a $4k sale';
    };
    goal.oninput = draw; sale.onclick = () => { now = now + 4 > 47 ? 27 : now + 4; draw(); }; draw();
  }

  /* ---------- Time calculator ---------- */
  const calc = $('[data-calc]');
  if (calc) {
    const start = [['Copying leads into the CRM', 4, 40, 1], ['Replying to new enquiries', 8, 25, 1], ['Creating and sending invoices', 10, 12, 1], ['Sorting the inbox', 25, 5, 1], ['Building weekly reports', 120, 1, 1], ['Writing proposals and contracts', 45, 3, 0], ['Setting up new clients', 40, 2, 0], ['Chasing approvals and payments', 6, 15, 0]];
    const saved = store.get('zerano-calc');
    let rows = Array.isArray(saved?.rows) ? saved.rows : start.map(([n, m, t, on]) => ({ n, m, t, on: !!on }));
    const box = $('[data-tasks]', calc), rate = $('#rate'), cur = $('#cur'), big = $('[data-total]', calc);
    if (saved) { rate.value = saved.rate || ''; cur.value = saved.cur || 'USD'; }
    const yearly = r => r.on ? r.m * r.t * 52 / 60 : 0, h = x => Math.round(x).toLocaleString('en-US');
    const total = () => rows.reduce((a, r) => a + yearly(r), 0);
    const ranked = () => rows.filter(r => yearly(r) > 0).sort((a, b) => yearly(b) - yearly(a));
    const cost = () => { const r = parseFloat(rate.value.replace(/[^\d.]/g, '')); return r > 0 ? new Intl.NumberFormat('en-US', { style: 'currency', currency: cur.value, maximumFractionDigits: 0 }).format(r * total()) : ''; };
    const text = () => `Our manual work: ${h(total())} hours a year${cost() ? ` (about ${cost()})` : ''}\n` + ranked().map(r => `${r.n}: ${h(yearly(r))} hours (${r.m} min, ${r.t} times a week)`).join('\n');
    function sum() {
      setBig(big, total(), 1800);
      $('[data-money]', calc).textContent = cost() ? `That is about ${cost()}.` : '';
      const top = ranked().slice(0, 5), max = top.length ? yearly(top[0]) : 1;
      $('[data-rank]', calc).replaceChildren(...(top.length ? [make('strong', '', 'Automate these first'), ...top.map(r => { const l = make('div', 'leak'), i = make('i'); i.style.setProperty('--v', yearly(r) / max * 100 + '%'); l.append(make('span', '', r.n), make('b', 'num', h(yearly(r)) + ' h'), i); return l; })] : [make('p', '', 'Tick a task to start.')]));
      store.set('zerano-calc', { rows, rate: rate.value, cur: cur.value });
    }
    function draw() {
      box.replaceChildren(...rows.map((r, i) => {
        const el = make('div', 'task' + (r.on ? '' : ' off')), c = make('input'), l = make('label', 'nm', r.n);
        c.type = 'checkbox'; c.checked = r.on; c.id = 'on' + i; l.htmlFor = c.id;
        c.onchange = () => { r.on = c.checked; el.classList.toggle('off', !r.on); sum(); };
        const num = (key, cls, unit, max) => { const w = make('div', cls), n = make('input'), u = make('label', 'unit', unit); n.type = 'number'; n.min = 0; n.max = max; n.value = r[key]; n.id = key + i; u.htmlFor = n.id; n.setAttribute('aria-label', `${r.n}, ${unit}`); n.inputMode = 'decimal';
          n.oninput = () => { r[key] = Math.max(0, Math.min(max, parseFloat(n.value) || 0)); if (!r.on && r[key]) { r.on = c.checked = true; el.classList.remove('off'); } sum(); }; w.append(n, u); return w; };
        el.append(c, l, num('m', 'mi', 'minutes each', 600), num('t', 'tw', 'times a week', 5000));
        return el;
      })); sum();
    }
    $('.add', calc).onsubmit = e => { e.preventDefault(); const n = $('#newtask'), v = n.value.trim(); if (!v) { n.focus(); return; } rows.push({ n: v, m: 15, t: 5, on: true }); n.value = ''; draw(); $('#m' + (rows.length - 1)).focus(); };
    rate.oninput = cur.onchange = sum;
    $('[data-carry]', calc).onclick = () => store.set('zerano-note', text());
    $('[data-copy]', calc).onclick = e => copy(text(), e.target);
    draw(); document.fonts.ready.then(sum); addEventListener('resize', () => setBig(big, total(), 1800));
  }
})();
