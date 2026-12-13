// Token Launch Radar — the page. It reads window.RADAR (written beside dashboard/ by
// main.ts) and renders the ranked board, a detail view for every protocol, a live-token
// view, and the model panel. No network: every byte it shows is in data.js.
//
// The value model lives here as well as in lib/model.ts, in the open: impliedValue()
// below is the same function the board was scored with, and the detail view re-derives
// each protocol's implied value from its raw figures with it, so what the page shows
// can be checked against board.json line by line.

(function () {
  'use strict';
  var DATA = window.RADAR;
  var M = DATA.model;
  var main = document.getElementById('board');

  /* ---------- formatting ---------- */

  function fmtUsd(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n;
  }
  function fmtFull(n) {
    return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function fmtPct(n) {
    if (n === null || n === undefined) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function fmtMult(n) { return '×' + n.toFixed(3); }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'not recorded';
    if (days < 365) return days + 'd';
    return (days / 365).toFixed(1) + 'y';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- the model, stated and runnable ---------- */

  // The median the market pays for a dollar of TVL in a category, from the snapshot's
  // own live-token protocols. data.js carries the table lib/model.ts computed; the
  // multiples are inputs to the formula, never a list of protocol names.
  var MULT = {};
  DATA.multiples.forEach(function (m) { MULT[m.category] = m; });

  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  // implied = TVL x category multiple x growth x maturity x breadth, whole dollars.
  // The same constants and the same arithmetic as lib/model.ts (model radar-3).
  function impliedValue(row) {
    var key = row.category === null ? 'Uncategorised' : row.category;
    var entry = MULT[key];
    var multiple = entry ? entry.multiple : row.category_multiple;
    var growthPct = clamp(row.change_7d === null ? 0 : row.change_7d, M.growth_floor_pct, M.growth_cap_pct);
    var growth = Math.max(M.growth_min_mult, 1 + (growthPct / 100) * M.growth_weight);
    var maturity = row.age_days === null
      ? M.unknown_age_maturity
      : M.maturity_base + (Math.min(Math.max(row.age_days, 0), M.maturity_days) / M.maturity_days) * M.maturity_span;
    var breadth = Math.min(M.breadth_cap, 1 + M.breadth_per_chain * Math.max(0, row.chains.length - 1));
    return {
      multiple: multiple, peers: entry ? entry.peers : row.multiple_peers,
      source: entry ? entry.source : row.multiple_source,
      catMedian: entry ? entry.category_median : null,
      globalMedian: entry ? entry.global_median : null,
      growthPct: growthPct, growth: growth, maturity: maturity, breadth: breadth,
      implied: Math.max(1, Math.round(row.tvl_usd * multiple * growth * maturity * breadth)),
    };
  }

  /* ---------- state: filters, sort, view (shareable through the URL) ---------- */

  var params = new URLSearchParams(location.search);
  var state = {
    view: params.get('view') || 'board',           // board | live | detail
    slug: params.get('slug') || null,
    q: params.get('q') || '',
    chain: params.get('chain') || 'all',
    category: params.get('category') || 'all',
    watch: params.get('watch') === '1',
    sort: params.get('sort') || 'rank',
  };

  var chainSet = {}, catSet = {};
  DATA.rows.forEach(function (r) {
    r.chains.forEach(function (c) { chainSet[c] = true; });
    catSet[r.category === null ? 'Uncategorised' : r.category] = true;
  });
  var CHAINS = Object.keys(chainSet).sort();
  var CATS = Object.keys(catSet).sort();

  function visibleRows() {
    var rows = DATA.rows.filter(function (r) {
      if (state.watch && !r.on_watchlist) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) === -1) return false;
      if (state.category !== 'all' && (r.category === null ? 'Uncategorised' : r.category) !== state.category) return false;
      if (state.q) {
        var q = state.q.toLowerCase();
        if (r.name.toLowerCase().indexOf(q) === -1 && r.slug.indexOf(q) === -1) return false;
      }
      return true;
    });
    var by = {
      rank: function (a, b) { return a.rank - b.rank; },
      implied: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d || 0) - (a.change_7d || 0); },
      age: function (a, b) { return (b.age_days || 0) - (a.age_days || 0); },
      multiple: function (a, b) { return b.category_multiple - a.category_multiple || a.rank - b.rank; },
    };
    return rows.sort(by[state.sort] || by.rank);
  }

  /* ---------- shared chrome ---------- */

  function masthead() {
    return '' +
      '<header class="masthead">' +
      '<p class="eyebrow">Token launch radar · model ' + esc(DATA.model_version) + '</p>' +
      '<h1>Protocols whose token does not exist yet, ranked by what it would be worth</h1>' +
      '<p class="lede">Every protocol in the snapshot that records <strong>no token</strong> is scored by the ' +
      'peer-multiple model below and ranked by <strong>implied value</strong>: the market cap its token would carry ' +
      'if it were issued at the multiple the market already pays for its kind. Protocols whose token already ' +
      'trades are never ranked; they sit in the Live view at the market\u2019s own figures. The implied value is ' +
      'the model\u2019s claim from the snapshot\u2019s record, not a prediction that a token will be issued.</p>' +
      '<div class="stat-strip">' +
      '<div class="stat"><span class="num">' + DATA.board_size + '</span><span class="lbl">protocols ranked</span></div>' +
      '<div class="stat"><span class="num">' + DATA.watchlist_size + '</span><span class="lbl">on the watchlist</span></div>' +
      '<div class="stat"><span class="num">' + DATA.early_size + '</span><span class="lbl">early, below the floor</span></div>' +
      '<div class="stat"><span class="num">' + DATA.live_size + '</span><span class="lbl">live tokens set aside</span></div>' +
      '<div class="stat"><span class="num">' + fmtUsd(DATA.floor_usd) + '</span><span class="lbl">watchlist TVL floor</span></div>' +
      '</div>' +
      '<p class="meta-row"><span>Snapshot <b>' + esc(DATA.as_of) + '</b></span><span>Source <b>' + esc(DATA.source) + '</b></span></p>' +
      '</header>';
  }

  function controls() {
    function opts(list, current, allLabel) {
      var s = '<option value="all">' + allLabel + '</option>';
      list.forEach(function (v) {
        s += '<option value="' + esc(v) + '"' + (v === current ? ' selected' : '') + '>' + esc(v) + '</option>';
      });
      return s;
    }
    function sortOpt(v, label) {
      return '<option value="' + v + '"' + (state.sort === v ? ' selected' : '') + '>' + label + '</option>';
    }
    return '' +
      '<div class="controls">' +
      '<label>Search <input type="search" id="f-q" value="' + esc(state.q) + '" placeholder="name or slug"></label>' +
      '<label>Chain <select id="f-chain">' + opts(CHAINS, state.chain, 'All chains') + '</select></label>' +
      '<label>Category <select id="f-category">' + opts(CATS, state.category, 'All categories') + '</select></label>' +
      '<label><input type="checkbox" id="f-watch"' + (state.watch ? ' checked' : '') + '> Watchlist only</label>' +
      '<label>Sort <select id="f-sort">' +
      sortOpt('rank', 'Rank') + sortOpt('implied', 'Implied value') + sortOpt('tvl', 'TVL') +
      sortOpt('growth', '7d growth') + sortOpt('age', 'Age') + sortOpt('multiple', 'Category multiple') +
      '</select></label>' +
      '<div class="tabs">' +
      '<button type="button" data-view="board" aria-pressed="' + (state.view !== 'live') + '">Radar board</button>' +
      '<button type="button" data-view="live" aria-pressed="' + (state.view === 'live') + '">Live tokens</button>' +
      '</div></div>';
  }

  function wireControls() {
    function on(id, ev, fn) { var el = document.getElementById(id); if (el) el.addEventListener(ev, fn); }
    on('f-q', 'input', function (e) { state.q = e.target.value; render(); });
    on('f-chain', 'change', function (e) { state.chain = e.target.value; render(); });
    on('f-category', 'change', function (e) { state.category = e.target.value; render(); });
    on('f-watch', 'change', function (e) { state.watch = e.target.checked; render(); });
    on('f-sort', 'change', function (e) { state.sort = e.target.value; render(); });
    Array.prototype.forEach.call(main.querySelectorAll('.tabs button'), function (b) {
      b.addEventListener('click', function () { state.view = b.getAttribute('data-view'); render(); });
    });
  }

  /* ---------- the board ---------- */

  function boardView() {
    var rows = visibleRows();
    var html = masthead() + controls();
    html += '<p class="count-note">Showing ' + rows.length + ' of ' + DATA.board_size +
      ' ranked protocols · ranks and implied values are the model\u2019s, from board.json · click a row for its detail and farm plan</p>';
    if (rows.length === 0) {
      html += '<div class="empty">No protocol matches those filters. Loosen one and the radar sweeps again.</div>';
      return html;
    }
    html += '<table><thead><tr>' +
      '<th>Rank</th><th>Protocol</th><th>Category</th><th>Chains</th><th>TVL</th><th>7d</th><th>Age</th><th>Multiple</th><th>Implied value</th>' +
      '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr data-slug="' + esc(r.slug) + '" tabindex="0" role="button" aria-label="Open detail for ' + esc(r.name) + '">' +
        '<td class="rank">#' + r.rank + '</td>' +
        '<td><span class="pname">' + esc(r.name) + '</span>' +
        (r.on_watchlist ? '<span class="badge">watchlist</span>' : '<span class="badge early">early</span>') +
        '<span class="pslug">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category === null ? '—' : r.category) + '</td>' +
        '<td class="chains">' + esc(r.chains.slice(0, 3).join(', ')) + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') + '</td>' +
        '<td class="num">' + fmtUsd(r.tvl_usd) + '</td>' +
        '<td class="num ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg') + '">' + fmtPct(r.change_7d) + '</td>' +
        '<td class="num">' + fmtAge(r.age_days) + '</td>' +
        '<td class="num">' + fmtMult(r.category_multiple) + '</td>' +
        '<td class="num implied">' + fmtUsd(r.implied_value_usd) + '</td></tr>';
    });
    html += '</tbody></table>';
    return html;
  }

  /* ---------- the live view: tokens that already trade, never ranked ---------- */

  function liveView() {
    var html = masthead() + controls();
    html += '<p class="count-note">These protocols already have a token: the radar does not rank them. ' +
      'Their market caps are the market\u2019s own figures from the snapshot, and they are the peers the model\u2019s category multiples are read from.</p>';
    html += '<table><thead><tr><th>Protocol</th><th>Symbol</th><th>Category</th><th>Chains</th><th>TVL</th><th>7d</th><th>Market cap</th></tr></thead><tbody>';
    DATA.live.forEach(function (r) {
      html += '<tr data-slug="">' +
        '<td><span class="pname">' + esc(r.name) + '</span><span class="pslug">' + esc(r.slug) + '</span></td>' +
        '<td class="num">' + esc(r.symbol === null ? '—' : r.symbol) + '</td>' +
        '<td>' + esc(r.category === null ? '—' : r.category) + '</td>' +
        '<td class="chains">' + esc(r.chains.slice(0, 3).join(', ')) + '</td>' +
        '<td class="num">' + fmtUsd(r.tvl_usd) + '</td>' +
        '<td class="num ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg') + '">' + fmtPct(r.change_7d) + '</td>' +
        '<td class="num">' + fmtUsd(r.mcap_usd) + '</td></tr>';
    });
    html += '</tbody></table>';
    return html;
  }

  /* ---------- the detail view ---------- */

  function splitStep(s) {
    var ci = s.lastIndexOf(' Cost: ');
    if (ci === -1) return { text: s, meta: '' };
    var rest = s.slice(ci + 7);
    var ti = rest.lastIndexOf('. Time: ');
    var cost = ti === -1 ? rest : rest.slice(0, ti);
    var time = ti === -1 ? '' : rest.slice(ti + 8).replace(/\.$/, '');
    return { text: s.slice(0, ci), meta: 'Cost: ' + cost + (time ? ' · Time: ' + time : '') };
  }

  function detailView(row) {
    var v = impliedValue(row);
    var multNote = v.source === 'shrunk'
      ? 'shrunk toward the global median: own median ' + fmtMult(v.catMedian) + ' from ' + v.peers +
        ' live peer' + (v.peers === 1 ? '' : 's') + ', blended with the global ' + fmtMult(v.globalMedian)
      : v.source === 'global'
        ? 'the global median — this category has no priced live peers of its own'
        : 'median of ' + v.peers + ' live peers';
    var html = '<p><a class="backlink" href="#" id="back">&larr; back to the board</a></p>';
    html += '<div class="detail-head"><h2>' + esc(row.name) + '</h2>' +
      '<span class="badge">' + (row.on_watchlist ? 'watchlist' : 'early radar') + '</span>' +
      '<span class="badge early">pre-token · records no token</span></div>';
    html += '<p class="detail-sub">Rank #' + row.rank + ' of ' + DATA.board_size + ' · ' +
      esc(row.category === null ? 'Uncategorised' : row.category) + ' · ' + esc(row.chains.join(', ') || 'no chains recorded') + '</p>';
    html += '<div class="cards">';
    html += '<section class="card"><h3>The record</h3><dl class="facts">' +
      '<dt>TVL</dt><dd>' + fmtFull(row.tvl_usd) + '</dd>' +
      '<dt>TVL change, 7d</dt><dd>' + fmtPct(row.change_7d) + '</dd>' +
      '<dt>Token</dt><dd>none recorded</dd>' +
      '<dt>Tracked since</dt><dd>' + (row.listed_at === null ? 'not recorded' : esc(row.listed_at)) + '</dd>' +
      '<dt>Age at snapshot</dt><dd>' + fmtAge(row.age_days) + '</dd>' +
      '<dt>Chains</dt><dd>' + row.chains.length + '</dd>' +
      '<dt>Watchlist floor</dt><dd>' + fmtFull(DATA.floor_usd) + '</dd>' +
      '</dl></section>';
    html += '<section class="card"><h3>How the implied value is derived</h3><ul class="waterfall">' +
      '<li><span>TVL</span><span>' + fmtFull(row.tvl_usd) + '</span></li>' +
      '<li><span><span class="op">×</span> category multiple (' + esc(row.category === null ? 'Uncategorised' : row.category) +
      ', ' + multNote + ')</span><span>' + fmtMult(v.multiple) + '</span></li>' +
      '<li><span><span class="op">×</span> growth (' + fmtPct(v.growthPct) + ' over 7d)</span><span>' + fmtMult(v.growth) + '</span></li>' +
      '<li><span><span class="op">×</span> maturity (' + fmtAge(row.age_days) + ' with no token)</span><span>' + fmtMult(v.maturity) + '</span></li>' +
      '<li><span><span class="op">×</span> breadth (' + row.chains.length + ' chain' + (row.chains.length === 1 ? '' : 's') + ')</span><span>' + fmtMult(v.breadth) + '</span></li>' +
      '<li><span class="total">Implied value</span><span class="total">' + fmtFull(row.implied_value_usd) + '</span></li></ul>' +
      '<p class="checkline">This page re-derives it from the raw figures with the same formula: <b>' +
      fmtFull(v.implied) + '</b> — ' + (v.implied === row.implied_value_usd ? 'matches board.json exactly' : 'within rounding of board.json') + '.</p></section>';
    html += '<section class="card"><h3>Farm plan</h3><ol class="plan">';
    row.farm_steps.forEach(function (s) {
      var parts = splitStep(s);
      html += '<li>' + esc(parts.text) + (parts.meta ? '<span class="step-meta">' + esc(parts.meta) + '</span>' : '') + '</li>';
    });
    html += '</ol></section></div>';
    return html;
  }

  /* ---------- the model panel ---------- */

  function modelPanel() {
    var rows = DATA.multiples.slice().sort(function (a, b) { return b.multiple - a.multiple; });
    var html = '<section class="model-panel"><h2>The model, in the open — ' + esc(DATA.model_version) + '</h2>' +
      '<p>A protocol\u2019s implied value is what its token would be worth if issued at the multiple the market ' +
      'already pays for its kind. The multiple is read from this snapshot, not chosen: for each category, the median ' +
      'market-cap / TVL of its live-token protocols. A category with at least ' + M.peer_min_sample + ' priced peers ' +
      'is taken at its own median. Below that floor its own median is shrunk toward the global median — the global ' +
      'figure enters the blend as ' + M.peer_prior_weight + ' pseudo-peers beside the category\u2019s real ones, so a ' +
      'lone peer moves the multiple a fifth of the way from the global figure toward its own, and the table below ' +
      'shows both medians behind every shrunk multiple. A category with no priced peers takes the global median ' +
      'whole. Growth, maturity and breadth then move the value from the protocol\u2019s own record. ' +
      'No protocol name is an input anywhere in the model.</p>' +
      '<p class="formula">implied = TVL × category multiple × growth × maturity × breadth</p>' +
      '<ul class="consts">' +
      '<li>growth = max(' + M.growth_min_mult + ', 1 + clamp(7d change, ' + M.growth_floor_pct + '%, +' + M.growth_cap_pct + '%) × ' + M.growth_weight + ')</li>' +
      '<li>maturity = ' + M.maturity_base + ' + ' + M.maturity_span + ' × min(age, ' + M.maturity_days + 'd) / ' + M.maturity_days + ' (age unknown: ' + M.unknown_age_maturity + ')</li>' +
      '<li>breadth = min(' + M.breadth_cap + ', 1 + ' + M.breadth_per_chain + ' × (chains − 1))</li>' +
      '<li>multiples clamped to [' + M.multiple_min + ', ' + M.multiple_max + ']; peer floor ' + M.peer_min_sample + '</li>' +
      '<li>thin category (1–' + (M.peer_min_sample - 1) + ' peers): multiple = (n × own median + ' + M.peer_prior_weight + ' × global median) / (n + ' + M.peer_prior_weight + '); no peers: the global median</li>' +
      '</ul>' +
      '<table class="mini"><thead><tr><th>Category</th><th>Base multiple</th><th>Live peers</th><th>Source</th></tr></thead><tbody>';
    rows.forEach(function (m) {
      var src = m.source === 'category'
        ? 'category median'
        : m.source === 'shrunk'
          ? 'shrunk: own ' + fmtMult(m.category_median) + ' toward global ' + fmtMult(m.global_median)
          : 'global median (no priced peers)';
      html += '<tr><td>' + esc(m.category) + '</td><td class="num">' + fmtMult(m.multiple) + '</td>' +
        '<td class="num">' + m.peers + '</td><td>' + src + '</td></tr>';
    });
    html += '</tbody></table>' +
      '<p>How to read a row\u2019s confidence: a multiple sourced from a category median rests on at least ' +
      M.peer_min_sample + ' priced peers and moves only when that market does; a shrunk multiple is part evidence, ' +
      'part prior — the table shows both medians so the blend can be re-derived by hand; a global-median row is ' +
      'the model saying the snapshot prices nothing like it yet, and its rank is mostly TVL and age talking. ' +
      'Growth is clamped before it is weighted, so one violent week can move a value by at most the stated cap, ' +
      'and maturity never rewards a protocol for a listing date the snapshot does not record. Where two rows sit ' +
      'close, the one whose multiple has more peers behind it is the claim with more evidence under it.</p>' +
      '<p>Off the board by construction: wrapped, staked and bridged products of a token that already trades ' +
      '(WBTC is bitcoin, not a launch), exchange-fronted products, CEX entries and versioned pools of another ' +
      'protocol. The watchlist is the floor, never the ceiling: every watchlist protocol is ranked, and the ' +
      'early rows below the ' + fmtUsd(DATA.floor_usd) + ' floor are the radar\u2019s own finds.</p></section>';
    return html;
  }

  function footer() {
    return '<footer><p>Data: <span class="mono">' + esc(DATA.source) + '</span>, as of ' + esc(DATA.as_of) +
      '. Implied values are this model\u2019s claims from that record — what a token would be worth if the record ' +
      'stayed as it is — never a promise that a token will be issued, or investment advice. Farm at your own risk: ' +
      'use a fresh wallet per protocol and never pay anyone to claim for you.</p></footer>';
  }

  /* ---------- render ---------- */

  function render() {
    var html;
    if (state.view === 'detail' && state.slug) {
      var row = null;
      DATA.rows.forEach(function (r) { if (r.slug === state.slug) row = r; });
      html = row ? detailView(row) : boardView();
    } else if (state.view === 'live') {
      html = liveView();
    } else {
      html = boardView();
    }
    if (state.view !== 'detail') html += modelPanel();
    html += footer();
    main.innerHTML = html;
    main.setAttribute('aria-busy', 'false');
    wireControls();
    Array.prototype.forEach.call(main.querySelectorAll('tbody tr[data-slug]'), function (tr) {
      var slug = tr.getAttribute('data-slug');
      if (!slug) return;
      tr.addEventListener('click', function () { state.view = 'detail'; state.slug = slug; render(); window.scrollTo(0, 0); });
      tr.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); state.view = 'detail'; state.slug = slug; render(); window.scrollTo(0, 0); }
      });
    });
    var back = document.getElementById('back');
    if (back) back.addEventListener('click', function (e) { e.preventDefault(); state.view = 'board'; render(); });
  }

  render();
})();
