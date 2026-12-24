/** The page may only talk to this server, and only run the script below. */
export const dashboardPolicy = (nonce: string): string =>
  [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    `style-src 'nonce-${nonce}'`,
    "connect-src 'self'",
    "img-src data:",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');

const STYLE = `
:root{--night:#0b1322;--deck:#131e35;--deck-2:#1b2945;--line:#31415f;--hull:#eef1f5;--text:#e3e8f0;--dim:#a5b1c6;--gold:#f2b632;--bar:#c98f1a;--red:#ef6461;--green:#55c98c;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--night);color:var(--text);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:1080px;margin:0 auto;padding:24px 16px 64px}
header{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;justify-content:space-between;border-top:3px solid var(--gold);padding-top:18px}
h1{font-size:1.6rem;line-height:1.2;margin:0;color:var(--hull)}
h2{font-size:1.1rem;margin:0 0 4px;color:var(--hull)}
p{margin:0}
.dim{color:var(--dim);font-size:.9rem}
section{background:var(--deck);border-radius:8px;padding:18px;margin-top:16px;min-width:0}
button,input{font:inherit;color:var(--text);min-height:44px;border-radius:6px;border:1px solid var(--line)}
button{background:var(--deck-2);padding:0 16px;cursor:pointer}
button:hover:not(:disabled){border-color:var(--dim)}
button:disabled{opacity:.45;cursor:default}
button.main{background:var(--gold);border-color:var(--gold);color:var(--night);font-weight:600}
input{background:var(--night);padding:0 12px;width:100%}
:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
[hidden]{display:none!important}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:20px}
.tile{background:var(--deck);border-radius:8px;padding:14px 16px}
.tile b{display:block;font-size:1.9rem;line-height:1.25;font-weight:600;color:var(--hull);font-variant-numeric:tabular-nums}
.plot{position:relative;display:grid;grid-template-columns:auto 1fr;gap:0 10px;margin-top:20px}
.ticks{position:relative;height:180px;min-width:1.6em;text-align:right}
.ticks span{position:absolute;right:0;transform:translateY(50%);line-height:1}
.bars{position:relative;display:flex;gap:2px;height:180px;border-radius:4px;touch-action:pan-y}
.grid{position:absolute;left:0;right:0;height:1px;background:var(--line)}
.day{position:relative;flex:1;display:flex;align-items:flex-end;justify-content:center;min-width:0}
.day.on{background:rgba(238,241,245,.07)}
.day i{display:block;width:100%;max-width:24px;background:var(--bar);border-radius:4px 4px 0 0}
.day.on i{background:var(--gold)}
.dates{grid-column:2;position:relative;height:1.6em;margin-top:8px}
.dates span{position:absolute;white-space:nowrap}
.tip{position:absolute;bottom:calc(100% + 6px);background:var(--hull);color:var(--night);border-radius:6px;padding:5px 10px;font-size:.88rem;white-space:nowrap;pointer-events:none;z-index:1}
details{margin-top:10px}
summary{cursor:pointer;padding:11px 0;color:var(--dim);font-size:.9rem;width:max-content}
.job{display:grid;grid-template-columns:minmax(120px,170px) 1fr;gap:12px;align-items:center;min-height:34px}
.job div{display:flex;align-items:center;gap:8px;min-width:0}
.job i{height:12px;background:var(--bar);border-radius:0 4px 4px 0;flex:none}
.top{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:end;justify-content:space-between;margin-bottom:12px}
.top label{flex:1 1 220px;max-width:320px}
table{width:100%;border-collapse:collapse;font-size:.95rem}
th{text-align:left;font-weight:500;color:var(--dim);font-size:.85rem;padding:8px 12px 8px 0}
td{padding:10px 12px 10px 0;border-top:1px solid var(--line);vertical-align:top}
td.name{color:var(--hull);font-weight:600;overflow-wrap:anywhere}
.small{max-width:320px}
.small td,.small th{padding:5px 12px 5px 0}
.mark{display:inline-block;font-weight:400;font-size:.8rem;color:var(--dim);border:1px solid var(--line);border-radius:4px;padding:0 6px;margin-left:8px;white-space:nowrap}
.pager{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}
.pager span{margin-right:auto}
form{display:grid;grid-template-columns:1fr 1fr auto;gap:12px;align-items:end;margin:14px 0}
label{display:block;font-size:.9rem;color:var(--dim)}
label input{margin-top:4px;font-size:1rem}
.person{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;border-top:1px solid var(--line);padding:12px 0}
.person div{flex:1 1 220px;min-width:0;overflow-wrap:anywhere}
.said{margin:10px 0}
.said:empty{margin:0}
.bad{color:var(--red)}
.good{color:var(--green)}
a{color:var(--hull)}
@media(max-width:700px){
  h1{font-size:1.3rem}
  form{grid-template-columns:1fr}
  .tiles{grid-template-columns:1fr 1fr}
  .job{grid-template-columns:146px 1fr}
  .list thead{display:none}
  .list tr{display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;border-top:1px solid var(--line);padding:12px 0}
  .list td{border:0;padding:2px 0}
  .list td.name,.list td.wide{grid-column:1/-1}
  .list td[data-label]::before{content:attr(data-label);display:block;color:var(--dim);font-size:.8rem}
}
`;

// Plain script, no build step. Text from the database only ever goes in as text, never as HTML.
const SCRIPT = String.raw`
(function () {
  'use strict';
  var base = location.pathname.replace(/\/+$/, '');
  var api = base.replace(/\/[^/]+$/, '');
  var $ = function (id) { return document.getElementById(id); };
  var num = new Intl.NumberFormat('en-US');
  var state = { page: 0, q: '', asked: 0 };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function plural(n, one, many) { return num.format(n) + ' ' + (n === 1 ? one : many); }
  function dayName(iso, opts) { return new Date(iso + 'T12:00:00').toLocaleDateString('en-IN', opts || { day: 'numeric', month: 'short' }); }
  function when(ms) { return new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); }
  function ago(ms) {
    var min = Math.floor((Date.now() - ms) / 60000);
    if (min < 6) return 'Just now';
    if (min < 60) return min + ' min ago';
    if (min < 1440) return plural(Math.floor(min / 60), 'hour', 'hours') + ' ago';
    if (min < 43200) return plural(Math.floor(min / 1440), 'day', 'days') + ' ago';
    return when(ms);
  }

  /* ---- Talking to the server ---- */
  var csrf, renewing;
  function token() {
    if (!csrf) csrf = fetch(api + '/csrf').then(function (r) { return r.json(); }).then(function (r) { return r.csrfToken; });
    return csrf;
  }
  function send(method, path, body) {
    return (method === 'GET' ? Promise.resolve() : token()).then(function (t) {
      var headers = {};
      if (t) headers['x-csrf-token'] = t;
      if (body) headers['content-type'] = 'application/json';
      return fetch(path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined });
    });
  }
  // The log-in pass lasts 15 minutes. After that the server answers 404 until it is renewed.
  function renew() {
    if (!renewing) {
      csrf = null;
      renewing = send('POST', api + '/refresh').then(function (r) { renewing = null; return r.ok; }, function () { renewing = null; return false; });
    }
    return renewing;
  }
  function call(method, path, body, again) {
    return send(method, base + path, body).then(function (r) {
      if ((r.status === 404 || (r.status === 403 && method !== 'GET')) && !again) {
        return renew().then(function (ok) {
          if (!ok) { $('all').hidden = true; $('out').hidden = false; throw new Error(''); }
          return call(method, path, body, true);
        });
      }
      // Taken off the list while the page was open.
      if (r.status === 404) { $('all').hidden = true; $('wait').hidden = false; $('wait').textContent = 'Not found.'; throw new Error(''); }
      return r.json().then(function (data) {
        if (r.ok) return data;
        var fields = data.fields || {};
        throw new Error(fields[Object.keys(fields)[0]] || data.message || 'That didn’t work. Try again.');
      });
    }, function () { throw new Error('No connection. Check your internet and try again.'); });
  }
  function say(id, text, bad) { var n = $(id); n.textContent = text; n.className = 'said ' + (bad ? 'bad' : 'good'); }

  /* ---- Numbers ---- */
  function tile(name, value, note) {
    var t = el('div', 'tile');
    t.append(el('span', 'dim', name), el('b', '', value), el('span', 'dim', note));
    return t;
  }
  function niceTop(max) {
    if (max <= 4) return 4;
    var p = Math.pow(10, Math.floor(Math.log10(max)));
    var steps = [1, 2, 4, 6, 8, 10];
    for (var i = 0; i < steps.length; i++) if (steps[i] * p >= max && (steps[i] * p) % 2 === 0) return steps[i] * p;
    return 10 * p;
  }
  function drawDays(days) {
    var max = 0, total = 0;
    days.forEach(function (d) { max = Math.max(max, d.n); total += d.n; });
    var top = niceTop(max), bars = $('bars'), ticks = $('ticks'), dates = $('dates'), tip = $('tip');
    $('days-note').textContent = plural(total, 'new passenger', 'new passengers') + ' in the last ' + days.length + ' days.';
    bars.replaceChildren(); ticks.replaceChildren(); dates.replaceChildren();
    [0, top / 2, top].forEach(function (v) {
      var line = el('span', 'grid'), t = el('span', 'dim', num.format(v));
      line.style.bottom = t.style.bottom = (v / top) * 100 + '%';
      bars.append(line); ticks.append(t);
    });
    var cols = days.map(function (d, i) {
      var c = el('div', 'day'), b = el('i');
      b.style.height = (d.n / top) * 100 + '%';
      c.append(b); bars.append(c);
      if ((days.length - 1 - i) % 7 === 0) {
        var s = el('span', 'dim', i === days.length - 1 ? 'Today' : dayName(d.day));
        if (i === days.length - 1) s.style.right = '0';
        else { s.style.left = ((i + 0.5) / days.length) * 100 + '%'; s.style.transform = 'translateX(-50%)'; }
        dates.append(s);
      }
      return c;
    });
    var at = -1;
    function show(i) {
      if (at >= 0) cols[at].classList.remove('on');
      at = i; tip.hidden = i < 0;
      if (i < 0) return;
      cols[i].classList.add('on');
      tip.textContent = dayName(days[i].day, { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + num.format(days[i].n) + ' new';
      var x = cols[i].offsetLeft + cols[i].offsetWidth / 2 - tip.offsetWidth / 2;
      tip.style.left = Math.max(0, Math.min(bars.offsetWidth - tip.offsetWidth, x)) + 'px';
    }
    tip.hidden = true;
    bars.append(tip);
    bars.onpointermove = bars.onpointerdown = function (e) {
      var r = bars.getBoundingClientRect();
      show(Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - r.left) / r.width) * days.length))));
    };
    bars.onpointerleave = bars.onblur = function () { show(-1); };
    bars.onkeydown = function (e) {
      var step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!step) return;
      e.preventDefault();
      show(at < 0 ? days.length - 1 : Math.max(0, Math.min(days.length - 1, at + step)));
    };
    var rows = days.slice().reverse().map(function (d) {
      var tr = el('tr'); tr.append(el('td', '', dayName(d.day)), el('td', '', num.format(d.n))); return tr;
    });
    $('days-table').replaceChildren.apply($('days-table'), rows);
  }
  var regions = new Intl.DisplayNames(['en'], { type: 'region' });
  function countryName(code) { try { return code ? regions.of(code) : 'Not known yet'; } catch (e) { return code; } }
  // The ten biggest, then the rest together.
  function topCountries(list) {
    var known = list.filter(function (c) { return c.code; }), rest = known.slice(10);
    return known.slice(0, 10).map(function (c) { return { name: countryName(c.code), n: c.n }; })
      .concat(rest.length ? [{ name: 'Other countries (' + rest.length + ')', n: rest.reduce(function (sum, c) { return sum + c.n; }, 0) }] : [])
      .concat(list.filter(function (c) { return !c.code; }).map(function (c) { return { name: countryName(null), n: c.n }; }));
  }
  function drawBars(id, rows) {
    var max = Math.max.apply(null, rows.map(function (j) { return j.n; }).concat(1));
    $(id).replaceChildren.apply($(id), rows.map(function (j) {
      var row = el('div', 'job'), right = el('div'), b = el('i');
      b.style.width = 'calc((100% - 4em) * ' + j.n / max + ')';
      right.append(b, el('span', '', num.format(j.n)));
      row.append(el('span', '', j.name), right);
      return row;
    }));
  }
  function loadNumbers() {
    return call('GET', '/numbers?tz=' + -new Date().getTimezoneOffset()).then(function (d) {
      var mailDay = new Date(); mailDay.setUTCHours(24, 0, 0, 0);
      var reset = mailDay.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
      $('updated').textContent = 'Updated ' + when(d.at);
      var tiles = [
        tile('Passengers', num.format(d.passengers), 'of ' + num.format(100000) + ' pods'),
        tile('New today', num.format(d.today), 'since midnight'),
        tile('New in 7 days', num.format(d.week), 'today included'),
        tile('Active', num.format(d.active), 'in the last 24 hours'),
        tile('Unfinished sign-ups', num.format(d.unfinished), 'never entered the code, deleted after 7 days'),
      ].concat(d.mail.map(function (m) {
        return tile(m.second ? 'Emails, spare sender' : 'Emails today', num.format(m.sent), 'of ' + num.format(m.limit) + ', resets at ' + reset);
      }));
      $('tiles').replaceChildren.apply($('tiles'), tiles);
      drawDays(d.days); drawBars('jobs', d.jobs); drawBars('countries', topCountries(d.countries));
      $('no-countries').hidden = d.countriesOn;
      if (d.level === 'owner' && $('owner').hidden) { $('owner').hidden = false; loadPeople(); }
      $('all').hidden = false; $('wait').hidden = true;
    });
  }

  /* ---- Passenger list ---- */
  function cell(text, label, cls) { var td = el('td', cls, text); if (label) td.dataset.label = label; return td; }
  function loadList() {
    var mine = ++state.asked;
    return call('GET', '/passengers?page=' + state.page + '&q=' + encodeURIComponent(state.q)).then(function (d) {
      if (mine !== state.asked) return;
      var rows = d.people.map(function (p) {
        var tr = el('tr'), name = cell(p.name, '', 'name');
        if (p.teen) name.append(el('span', 'mark', '13 to 17'));
        if (p.confirmed && p.pod && !p.shown) name.append(el('span', 'mark', 'name hidden on the ship'));
        if (!p.confirmed) name.append(el('span', 'mark', 'code not entered'));
        tr.append(name, cell(p.pod ? num.format(p.pod) : 'None', 'Pod'), cell(p.job || 'None', 'Job'), cell(countryName(p.country), 'Country'), cell(when(p.joined), 'Joined'), cell(p.seen ? ago(p.seen) : 'Never', 'Last seen'));
        return tr;
      });
      $('list').replaceChildren.apply($('list'), rows);
      var first = state.page * d.pageSize;
      $('range').textContent = d.total ? num.format(first + 1) + ' to ' + num.format(first + rows.length) + ' of ' + num.format(d.total) : state.q ? 'Nobody matches “' + state.q + '”.' : 'Nobody has signed up yet.';
      $('list-table').hidden = !d.total;
      $('prev').disabled = !state.page;
      $('next').disabled = first + rows.length >= d.total;
      $('prev').hidden = $('next').hidden = d.total <= d.pageSize;
      say('list-said', '');
    }).catch(function (e) { say('list-said', e.message, true); });
  }
  var typing;
  $('q').addEventListener('input', function () {
    clearTimeout(typing);
    typing = setTimeout(function () { state.q = $('q').value.trim(); state.page = 0; loadList(); }, 250);
  });
  $('prev').addEventListener('click', function () { state.page--; loadList(); });
  $('next').addEventListener('click', function () { state.page++; loadList(); });

  /* ---- Who may open this page ---- */
  function drawPeople(people) {
    $('people').replaceChildren.apply($('people'), people.map(function (p) {
      var row = el('div', 'person'), who = el('div'), go = el('button', '', 'Remove'), keep = el('button', '', 'Keep');
      who.append(el('span', '', p.email), el('br'), el('span', 'dim', (p.hasAccount ? 'Can open this page' : 'No account with this email yet') + ', added ' + when(p.addedAt)));
      keep.hidden = true;
      go.setAttribute('aria-label', 'Remove ' + p.email);
      go.addEventListener('click', function () {
        if (keep.hidden) { keep.hidden = false; go.textContent = 'Yes, remove'; return; }
        go.disabled = true;
        call('DELETE', '/people/' + p.id).then(function (d) { drawPeople(d.people); say('people-said', p.email + ' can no longer open this page.'); })
          .catch(function (e) { go.disabled = false; say('people-said', e.message, true); });
      });
      keep.addEventListener('click', function () { keep.hidden = true; go.textContent = 'Remove'; });
      row.append(who, go, keep);
      return row;
    }));
    if (!people.length) $('people').append(el('p', 'dim', 'Only you.'));
  }
  function loadPeople() { return call('GET', '/people').then(function (d) { drawPeople(d.people); }).catch(function (e) { say('people-said', e.message, true); }); }
  $('add').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('email').value.trim(), button = $('add-go');
    button.disabled = true; say('people-said', '');
    call('POST', '/people', { email: email, password: $('password').value }).then(function (d) {
      drawPeople(d.people); $('add').reset();
      say('people-said', email.toLowerCase() + ' is on the list. Send them this page’s address yourself: the site doesn’t email them.');
    }).catch(function (err) { say('people-said', err.message, true); }).then(function () { button.disabled = false; });
  });

  function loadAll() {
    $('again').disabled = true;
    return loadNumbers().then(loadList).catch(function (e) {
      if (e.message) { $('wait').hidden = false; $('wait').textContent = e.message; }
    }).then(function () { $('again').disabled = false; });
  }
  $('again').addEventListener('click', loadAll);
  loadAll();
})();
`;

export function dashboardPage(nonce: string, site: string): string {
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>ARK-100K dashboard</title>
<link rel="icon" href="data:,">
<style nonce="${nonce}">${STYLE}</style>
</head>
<body>
<main>
  <p id="wait" role="status">Loading.</p>
  <div id="out" hidden>
    <h1>You’re logged out</h1>
    <p>Log in at <a href="${site}">${site.replace(/^https?:\/\//, '')}</a>, then open this page again.</p>
  </div>
  <div id="all" hidden>
    <header>
      <div><h1>ARK-100K dashboard</h1><p class="dim" id="updated"></p></div>
      <button type="button" id="again">Refresh</button>
    </header>
    <div class="tiles" id="tiles"></div>
    <section aria-labelledby="h-days">
      <h2 id="h-days">New passengers per day</h2>
      <p class="dim" id="days-note"></p>
      <div class="plot">
        <div class="ticks" id="ticks" aria-hidden="true"></div>
        <div class="bars" id="bars" tabindex="0" role="group" aria-label="Chart of new passengers per day. Left and right arrows move between days."><div class="tip" id="tip" role="status" hidden></div></div>
        <div class="dates" id="dates" aria-hidden="true"></div>
      </div>
      <details><summary>Show as a table</summary>
        <table class="small"><thead><tr><th scope="col">Day</th><th scope="col">New passengers</th></tr></thead><tbody id="days-table"></tbody></table>
      </details>
    </section>
    <section aria-labelledby="h-jobs">
      <h2 id="h-jobs">Passengers by job</h2>
      <div id="jobs"></div>
    </section>
    <section aria-labelledby="h-countries">
      <h2 id="h-countries">Passengers by country</h2>
      <p class="dim">Where they last opened the site while logged in. A VPN shows its own country.</p>
      <p class="bad" id="no-countries" hidden>Cloudflare isn’t sending countries. In Cloudflare, open the site, then Network, and switch on IP Geolocation.</p>
      <div id="countries"></div>
    </section>
    <section aria-labelledby="h-list">
      <div class="top">
        <div><h2 id="h-list">Passenger list</h2><p class="dim">Newest first. Names are usernames on the site.</p></div>
        <label>Search by username or pod number<input id="q" type="search" autocomplete="off" maxlength="40"></label>
      </div>
      <table class="list" id="list-table"><thead><tr><th scope="col">Username</th><th scope="col">Pod</th><th scope="col">Job</th><th scope="col">Country</th><th scope="col">Joined</th><th scope="col">Last seen</th></tr></thead><tbody id="list"></tbody></table>
      <div class="pager"><span class="dim" id="range"></span><button type="button" id="prev">Previous</button><button type="button" id="next">Next</button></div>
      <p id="list-said" class="said" role="status"></p>
    </section>
    <section id="owner" aria-labelledby="h-people" hidden>
      <h2 id="h-people">Who can open this page</h2>
      <p class="dim">You, and the people below. They see the numbers and the passenger list, but not this part, and not who is under 18. Each needs an account on the site with the email you add.</p>
      <form id="add" novalidate>
        <label>Their email<input id="email" type="email" autocomplete="off" required></label>
        <label>Your password<input id="password" type="password" autocomplete="current-password" required></label>
        <button class="main" id="add-go">Add</button>
      </form>
      <p id="people-said" class="said" role="status"></p>
      <div id="people"></div>
    </section>
  </div>
</main>
<script nonce="${nonce}">${SCRIPT}</script>
</body>
</html>`;
}
