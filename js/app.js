/*
 * TOUCHLINE — UI layer.
 * Plain local state + full re-render. No framework, no backend.
 */
(function () {
  'use strict';

  const C = TL.CONFIG;
  const D = TL.DATA;
  const E = TL.Engine;
  const fmtMoney = TL.formatMoney;
  const fmtWage = TL.formatWage;

  const app = document.getElementById('app');
  const drawerRoot = document.getElementById('drawer-root');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');

  let state = null;
  let toastTimer = null;

  const ui = {
    setup: { countryId: D.COUNTRIES[0].id, agentName: C.DEFAULT_AGENT_NAME, error: '' },
    drawer: null, // 'search'
    modal: null, // { type, ... }
    modalKey: null,
    toast: null,
    returnFocus: null,
    focusDrawer: false,
  };

  // ---------------------------------------------------------------------------
  // Icons & small HTML helpers
  // ---------------------------------------------------------------------------
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    'chevrons-right': '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
    'x-circle': '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/>',
    alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'user-plus': '<path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M19 8v6"/><path d="M16 11h6"/>',
    'user-x': '<path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="m17 8 5 5"/><path d="m22 8-5 5"/>',
    banknote: '<rect x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01"/><path d="M18 12h.01"/>',
    send: '<path d="M21.5 2.5 10.5 13.5"/><path d="M21.5 2.5 14.5 21.5l-4-8-8-4 19-7Z"/>',
    sparkles: '<path d="m12 3 1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z"/><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    star: '<path d="m12 3 2.7 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17.3 6.5 20.2l1.1-6.2L3 9.6l6.3-.9L12 3Z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.3"/><path d="M21 3v6h-6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5"/><path d="M12 7.5h.01"/>',
    pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1"/><path d="M9 10h6"/><path d="M9 14h6"/><path d="M9 18h3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4a2 2 0 0 0 0 4h3"/><path d="M17 6h3a2 2 0 0 1 0 4h-3"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  };

  const LOG_ICONS = {
    info: 'info', window: 'calendar', arrive: 'sparkles', sign: 'user-plus',
    skip: 'user-x', transfer: 'check-circle', reject: 'x-circle', season: 'flag',
  };

  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'AG';
    return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function brandMark() {
    return '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><defs><linearGradient id="brand-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#86efac"/><stop offset="0.55" stop-color="#34d399"/><stop offset="1" stop-color="#16a34a"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#brand-grad)"/><path d="M11 13.5h18M20 13.5V29" stroke="#052e16" stroke-width="3.6" stroke-linecap="round" fill="none"/><circle cx="29.5" cy="28.5" r="3.1" fill="#052e16"/></svg></span>';
  }

  function brand() {
    return '<div class="brand">' + brandMark() + '<div class="brand-text"><span class="brand-name">TOUCHLINE</span><span class="brand-sub">FOOTBALL AGENT</span></div></div>';
  }

  function ratingBadge(value, size) {
    const tier = value >= 78 ? 'elite' : value >= 68 ? 'great' : value >= 58 ? 'good' : 'base';
    const small = size === 'sm' || size === 'xs' ? '' : '<small>OVR</small>';
    return '<span class="rating rating-' + size + ' tier-' + tier + '" aria-label="Ability ' + value + '">' + value + small + '</span>';
  }

  function clubMonogram(name) {
    const words = String(name).replace(/[^A-Za-z0-9\u00C0-\u024F ]/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return 'FC';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function clubBadge(club, size) {
    if (!club) return '';
    return '<span class="club-badge badge-' + (size || 'sm') + '" style="--c1:' + club.colors.a + ';--c2:' + club.colors.b + '" aria-hidden="true">' + clubMonogram(club.name) + '</span>';
  }

  function posPill(player) {
    return '<span class="pos-pill pos-' + player.group + '">' + player.position + '</span>';
  }

  function meter(value, tone) {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    return '<div class="meter ' + (tone || '') + '"><span style="width:' + pct + '%"></span></div>';
  }

  function pageWindowInfo() {
    return E.getWindowInfo(state);
  }

  function nextWeekPreview() {
    let s = state.season;
    let w = state.week + 1;
    if (w > C.SEASON_WEEKS) { s += 1; w = 1; }
    const opening = E.windowStartingAt(w);
    if (opening) return 'Season ' + s + ' · Week ' + w + ' — ' + opening.name + ' opens';
    const nextWin = E.windowForWeek(w);
    const prevWin = E.windowForWeek(state.week);
    if (nextWin && !prevWin) return 'Season ' + s + ' · Week ' + w + ' — window opens';
    if (!nextWin && prevWin) return 'Season ' + s + ' · Week ' + w + ' — window closes';
    if (w === 1) return 'Season ' + s + ' · Week 1 — new season';
    return 'Season ' + s + ' · Week ' + w;
  }

  // ---------------------------------------------------------------------------
  // Setup screen
  // ---------------------------------------------------------------------------
  function renderSetup() {
    const country = D.COUNTRIES.find(function (c) { return c.id === ui.setup.countryId; }) || D.COUNTRIES[0];
    const options = D.COUNTRIES.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === country.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
    const leagueRows = country.leagues.slice(0, C.LEAGUES_COUNT).map(function (l, i) {
      return '<div class="preview-league"><span class="tier-tag">Tier ' + (l.tier || i + 1) + '</span><span class="preview-league-name">' + esc(l.name) + '</span><span class="preview-count">' + l.clubs.length + ' clubs</span></div>';
    }).join('');
    const topClubs = country.leagues[0].clubs.slice(0, 3).map(esc).join(', ');
    const totalClubs = country.leagues.slice(0, C.LEAGUES_COUNT).reduce(function (n, l) { return n + l.clubs.length; }, 0);
    const nameValue = ui.setup.agentName;
    const points = [
      { icon: 'sparkles', title: 'Scout & sign', text: 'New free agents arrive when a window opens. Sign them as agency clients.' },
      { icon: 'send', title: 'Negotiate moves', text: 'Pitch clients to clubs and earn a ' + Math.round(C.MONEY.COMMISSION_RATE * 100) + '% commission on every agreed deal.' },
      { icon: 'shield', title: 'Read the market', text: 'Budgets, squad need, player consent and timing all decide the outcome.' },
    ].map(function (p) {
      return '<li class="setup-point"><span class="point-icon">' + icon(p.icon) + '</span><div><strong>' + p.title + '</strong><span>' + p.text + '</span></div></li>';
    }).join('');

    app.innerHTML =
      '<div class="setup" data-testid="setup-screen">' +
        '<div class="pitch-deco" aria-hidden="true"><span class="pitch-half"></span><span class="pitch-circle"></span></div>' +
        '<div class="setup-shell">' +
          '<section class="setup-hero">' +
            brand() +
            '<p class="eyebrow hero-eyebrow">Agent career mode</p>' +
            '<h1>Own the <span class="hl">window.</span><br>Build the <span class="hl-gold">agency.</span></h1>' +
            '<p class="lead">Scout free agents, sign them as your clients and negotiate moves to clubs across a ' + C.SEASON_WEEKS + '-week season. The window waits for nobody.</p>' +
            '<ul class="setup-points">' + points + '</ul>' +
            '<button type="button" class="text-link" data-action="open-rules">' + icon('book') + ' Read the simplified transfer rules</button>' +
          '</section>' +
          '<section class="setup-card" aria-labelledby="setup-title">' +
            '<div class="setup-card-head">' +
              '<span class="step-pill">' + icon('briefcase') + ' New career</span>' +
              '<h2 id="setup-title">Set up your agency</h2>' +
              '<p>Choose where you want to work and who you represent. You start at Season 1, Week 1.</p>' +
            '</div>' +
            '<form id="setup-form" novalidate autocomplete="off">' +
              '<div class="field">' +
                '<label class="field-label" for="country-select">Country</label>' +
                '<div class="select-wrap">' +
                  '<select id="country-select" data-testid="country-select" aria-describedby="country-preview">' + options + '</select>' + icon('chevron-down') +
                '</div>' +
                '<div class="country-preview" id="country-preview" data-testid="country-preview">' +
                  '<div class="preview-top"><span class="country-code">' + country.code + '</span><div><strong>' + esc(country.name) + '</strong><p>' + esc(country.flavor) + '</p></div></div>' +
                  '<div class="preview-leagues">' + leagueRows + '</div>' +
                  '<p class="preview-clubs"><strong>' + totalClubs + ' clubs</strong> · ' + topClubs + ' and more</p>' +
                '</div>' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="agent-name">Agent name</label>' +
                '<input id="agent-name" data-testid="agent-name" class="' + (ui.setup.error ? 'is-invalid' : '') + '" type="text" maxlength="' + C.AGENT_NAME_MAX + '" value="' + esc(nameValue) + '" placeholder="e.g. Alex Morgan" spellcheck="false" />' +
                '<p class="field-error' + (ui.setup.error ? ' show' : '') + '" id="agent-name-error">' + esc(ui.setup.error) + '</p>' +
              '</div>' +
              '<div class="field">' +
                '<div class="field-label-row"><label class="field-label" for="leagues-select">Number of leagues</label><span class="lock-chip">' + icon('lock') + ' Fixed for MVP</span></div>' +
                '<div class="select-wrap is-locked">' +
                  '<select id="leagues-select" data-testid="leagues-select" disabled aria-describedby="leagues-hint"><option value="2" selected>2 leagues</option></select>' + icon('chevron-down') +
                '</div>' +
                '<p class="field-hint" id="leagues-hint">The MVP supports 2 leagues per country: a top division and a second tier.</p>' +
              '</div>' +
              '<button type="submit" class="btn btn-primary btn-lg btn-block" data-testid="start-game">' + icon('arrow-right') + ' Start career</button>' +
            '</form>' +
            '<p class="setup-foot">' + icon('check-circle') + ' Progress saves automatically in this browser.</p>' +
          '</section>' +
        '</div>' +
      '</div>';
  }

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------
  function renderDashboard() {
    const country = E.getCountry(state);
    const leagues = E.getLeagues(state);
    const win = pageWindowInfo();
    const newcomers = state.search.map(function (id) { return state.players[id]; }).filter(Boolean);
    const clients = state.clients.map(function (id) { return state.players[id]; }).filter(Boolean);
    const leagueNames = leagues.map(function (l) { return l.name; }).join(' &amp; ');

    app.innerHTML =
      '<header class="topbar">' +
        '<div class="topbar-inner">' +
          brand() +
          '<div class="topbar-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm topbar-btn" data-action="open-rules" data-testid="btn-rules" aria-label="Simplified transfer rules">' + icon('book') + '<span>Rules</span></button>' +
            '<button type="button" class="btn btn-ghost btn-sm topbar-btn" data-action="new-career" data-testid="btn-new-career" aria-label="Start a new career">' + icon('refresh') + '<span>New career</span></button>' +
            '<div class="agent-chip" data-testid="agent-chip" title="' + esc(state.agentName) + ' · ' + esc(country.name) + '">' +
              '<span class="agent-avatar">' + esc(initials(state.agentName)) + '</span>' +
              '<span class="agent-chip-text"><span class="agent-chip-name" data-testid="agent-name-display">' + esc(state.agentName) + '</span><span class="agent-chip-sub">' + esc(country.name) + ' · ' + state.leagues + ' leagues</span></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<main class="dash" data-testid="dashboard">' +
        '<section class="hero" aria-label="Season overview">' +
          '<div class="hero-top">' +
            '<div class="hero-cal">' +
              '<p class="hero-eyebrow"><span class="dot-live"></span> ' + esc(country.name) + ' · ' + leagueNames + '</p>' +
              '<h1 class="hero-title" data-testid="season-week">Season ' + state.season + ' <span class="sep">·</span> Week ' + state.week + '</h1>' +
              '<div class="hero-status">' +
                '<span class="window-pill ' + (win.open ? 'is-open' : 'is-closed') + '" data-testid="window-status" data-open="' + win.open + '">' + icon(win.open ? 'unlock' : 'lock') + ' Transfer window ' + (win.open ? 'OPEN' : 'CLOSED') + '</span>' +
                '<span class="hero-status-text" data-testid="window-detail">' + (win.open ? esc(win.window.name) + ' · ' + esc(win.detail) : esc(win.detail)) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="hero-actions">' +
              '<button type="button" class="btn btn-search" data-action="open-search" data-testid="btn-player-search" aria-label="Player Search, ' + newcomers.length + ' newcomers">' + icon('search') + '<span>Player Search</span>' + (newcomers.length ? '<span class="badge" data-testid="search-badge">' + newcomers.length + '</span>' : '') + '</button>' +
              '<button type="button" class="btn btn-primary btn-next" data-action="next-week" data-testid="btn-next-week"><span class="btn-next-text"><span class="btn-next-label">Next Week</span><span class="btn-next-sub">' + esc(nextWeekPreview()) + '</span></span>' + icon('chevrons-right') + '</button>' +
            '</div>' +
          '</div>' +
          renderTimeline() +
          '<div class="hero-stats">' +
            '<div class="stat"><span class="stat-label">' + icon('users') + ' Clients</span><strong class="stat-value" data-testid="client-count">' + clients.length + '</strong></div>' +
            '<div class="stat stat-gold"><span class="stat-label">' + icon('banknote') + ' Commission earned</span><strong class="stat-value gold" data-testid="agent-money">' + fmtMoney(state.money) + '</strong></div>' +
            '<div class="stat"><span class="stat-label">' + icon('send') + ' Transfers brokered</span><strong class="stat-value">' + state.transfersCompleted + '</strong></div>' +
            '<div class="stat"><span class="stat-label">' + icon('sparkles') + ' Newcomers in search</span><strong class="stat-value">' + newcomers.length + '</strong></div>' +
          '</div>' +
        '</section>' +
        '<div class="dash-grid">' +
          renderClientsCard(clients) +
          '<div class="dash-side">' +
            renderSearchCard(newcomers) +
            renderActivityCard() +
          '</div>' +
        '</div>' +
        '<footer class="dash-footer">' +
          '<span>Touchline MVP · Simplified transfer rules</span>' +
          '<button type="button" class="text-link" data-action="open-rules">' + icon('book') + ' How transfers work</button>' +
        '</footer>' +
      '</main>';
  }

  function renderTimeline() {
    const ticks = [];
    for (let w = 1; w <= C.SEASON_WEEKS; w++) {
      const win = E.windowForWeek(w);
      let cls = 'tick';
      if (win) cls += ' is-window win-' + win.id;
      if (w === state.week) cls += ' is-current';
      else if (w < state.week) cls += ' is-past';
      ticks.push('<span class="' + cls + '" title="Week ' + w + (win ? ' · ' + win.name : '') + '"></span>');
    }
    const labelWeeks = [1, Math.round(C.SEASON_WEEKS / 4), Math.round(C.SEASON_WEEKS / 2), Math.round(C.SEASON_WEEKS * 3 / 4), C.SEASON_WEEKS]
      .filter(function (w, i, arr) { return arr.indexOf(w) === i; });
    const labels = labelWeeks.map(function (w) { return '<span>Wk ' + w + '</span>'; }).join('');
    const legend = C.TRANSFER_WINDOWS.map(function (w) {
      return '<span class="legend-item"><span class="legend-swatch win-' + w.id + '"></span>' + esc(w.name) + ' · Wk ' + w.startWeek + '–' + w.endWeek + '</span>';
    }).join('') + '<span class="legend-item"><span class="legend-swatch current"></span>Current week</span>';
    return '<div class="timeline-wrap" aria-hidden="true">' +
      '<div class="timeline-track">' + ticks.join('') + '</div>' +
      '<div class="timeline-labels">' + labels + '</div>' +
      '<div class="timeline-legend">' + legend + '</div>' +
    '</div>';
  }

  function renderClientsCard(clients) {
    let body;
    if (!clients.length) {
      body = '<div class="empty-state" data-testid="empty-clients">' +
        '<div class="empty-art">' + icon('users') + '</div>' +
        '<h3>No clients yet</h3>' +
        '<p>Open Player Search, sign a free agent as your client, then send them to a club when the window is open.</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="open-search">' + icon('search') + ' Open Player Search</button>' +
      '</div>';
    } else {
      body = '<div class="client-list" data-testid="client-list">' + clients.map(renderClientRow).join('') + '</div>';
    }
    return '<section class="card clients-card" aria-labelledby="clients-title">' +
      '<div class="card-head">' +
        '<div><div class="card-title-row"><h2 id="clients-title">Your Clients</h2><span class="count-pill">' + clients.length + '</span></div>' +
        '<p class="card-sub">Players you represent. Send them to clubs while the transfer window is open.</p></div>' +
        '<span class="head-icon">' + icon('briefcase') + '</span>' +
      '</div>' + body +
    '</section>';
  }

  function renderClientRow(p) {
    const club = p.currentClubId ? state.clubs[p.currentClubId] : null;
    const elig = E.getMoveEligibility(state, p);
    let actionBtn;
    if (elig.allowed) {
      actionBtn = '<button type="button" class="btn btn-primary btn-sm" data-action="send-to-club" data-player-id="' + p.id + '" data-testid="btn-send-' + p.id + '">' + icon('send') + ' Send to club</button>';
    } else if (elig.kind === 'moved') {
      actionBtn = '<button type="button" class="btn btn-done btn-sm" disabled data-testid="btn-send-' + p.id + '" title="' + esc(elig.reason) + '">' + icon('check') + ' Moved this window</button>';
    } else {
      actionBtn = '<button type="button" class="btn btn-locked btn-sm" disabled data-testid="btn-send-' + p.id + '" title="' + esc(elig.reason) + '">' + icon('lock') + ' Send to club</button>';
    }
    let note;
    if (elig.allowed) note = '<span class="client-action-note ok">' + icon('check') + ' Eligible to move</span>';
    else if (elig.kind === 'moved') note = '<span class="client-action-note">' + icon('clock') + ' One move per window</span>';
    else note = '<span class="client-action-note">' + icon('lock') + ' Window closed</span>';

    const clubLine = club
      ? '<span class="club-inline">' + clubBadge(club, 'xs') + '<span class="club-inline-name">' + esc(club.name) + '</span><span class="club-inline-league">' + esc(club.leagueName) + '</span></span>'
      : '<span class="fa-pill">Free Agent</span>';
    const contractLine = club ? 'Ends S' + p.contract.untilSeason : 'Unattached';

    return '<article class="client-row" data-testid="client-row-' + p.id + '">' +
      '<button type="button" class="client-info" data-action="open-client" data-player-id="' + p.id + '" aria-label="View ' + esc(p.name) + ' details">' +
        ratingBadge(p.ability, 'md') +
        '<span class="client-main">' +
          '<span class="client-name-line"><span class="client-name">' + esc(p.name) + '</span>' + posPill(p) + '</span>' +
          '<span class="client-meta">' + esc(p.positionLabel) + ' · ' + p.age + ' yrs · <span class="nat-code">' + p.nationalityCode + '</span> ' + esc(p.nationalityName) + '</span>' +
          '<span class="client-club-line">' + clubLine + '</span>' +
        '</span>' +
        '<span class="client-numbers">' +
          '<span class="mini-stat"><span class="mini-stat-label">Value</span><span class="mini-stat-value">' + fmtMoney(p.marketValue) + '</span></span>' +
          '<span class="mini-stat"><span class="mini-stat-label">Wage</span><span class="mini-stat-value">' + fmtWage(p.wageDemand) + '</span></span>' +
          '<span class="mini-stat"><span class="mini-stat-label">Contract</span><span class="mini-stat-value small">' + esc(contractLine) + '</span></span>' +
        '</span>' +
      '</button>' +
      '<div class="client-action">' + actionBtn + note + '</div>' +
    '</article>';
  }

  function renderSearchCard(newcomers) {
    const next = E.getNextWindowOpening(state);
    if (newcomers.length) {
      const rows = newcomers.map(function (p) {
        return '<button type="button" class="search-mini" data-action="open-newcomer" data-player-id="' + p.id + '" data-testid="search-mini-' + p.id + '">' +
          ratingBadge(p.ability, 'sm') +
          '<span class="search-mini-main"><span class="search-mini-name">' + esc(p.name) + '</span><span class="search-mini-meta">' + p.positionLabel + ' · ' + p.age + ' yrs · ' + p.nationalityCode + '</span></span>' +
          '<span class="search-mini-right"><span>' + fmtMoney(p.marketValue) + '</span>' + icon('chevron-right') + '</span>' +
        '</button>';
      }).join('');
      return '<section class="card search-card" aria-labelledby="search-card-title">' +
        '<div class="card-head"><div><div class="card-title-row"><h2 id="search-card-title">Player Search</h2><span class="count-pill green">' + newcomers.length + ' new</span></div>' +
        '<p class="card-sub">Free agents currently available to sign as clients.</p></div><span class="head-icon">' + icon('search') + '</span></div>' +
        '<div class="search-mini-list">' + rows + '</div>' +
        '<div class="card-cta"><button type="button" class="btn btn-secondary btn-block" data-action="open-search" data-testid="btn-open-search-card">' + icon('search') + ' Open Player Search</button></div>' +
      '</section>';
    }
    return '<section class="card search-card" aria-labelledby="search-card-title">' +
      '<div class="card-head"><div><div class="card-title-row"><h2 id="search-card-title">Player Search</h2><span class="count-pill">0</span></div></div><span class="head-icon">' + icon('user-plus') + '</span></div>' +
      '<div class="empty-search" data-testid="empty-newcomers-card">' +
        '<div class="empty-search-icon">' + icon('user-plus') + '</div>' +
        '<p class="empty-search-title">No newcomers available until the next transfer window.</p>' +
        (next ? '<p class="empty-search-sub">Next arrivals: <strong>Season ' + next.season + ' · Week ' + next.week + '</strong> · ' + esc(next.window.name) + ' in ' + next.weeksAway + ' week' + (next.weeksAway === 1 ? '' : 's') + '</p>' : '') +
      '</div>' +
      '<div class="card-cta"><button type="button" class="btn btn-ghost btn-block btn-sm" data-action="open-search">' + icon('search') + ' Open Player Search</button></div>' +
    '</section>';
  }

  function renderActivityCard() {
    const items = state.log.slice(0, 14).map(function (entry) {
      const ic = LOG_ICONS[entry.type] || 'info';
      return '<li class="activity-item type-' + entry.type + '">' +
        '<span class="activity-dot">' + icon(ic) + '</span>' +
        '<div class="activity-body"><p class="activity-text">' + esc(entry.text) + '</p><span class="activity-time">S' + entry.season + ' · W' + entry.week + '</span></div>' +
      '</li>';
    }).join('');
    return '<section class="card activity-card" aria-labelledby="activity-title">' +
      '<div class="card-head"><div><div class="card-title-row"><h2 id="activity-title">Activity</h2></div>' +
      '<p class="card-sub">Latest moves from your agency.</p></div><span class="head-icon">' + icon('pulse') + '</span></div>' +
      '<ol class="activity-list" data-testid="activity-log">' + items + '</ol>' +
    '</section>';
  }

  // ---------------------------------------------------------------------------
  // Player Search drawer
  // ---------------------------------------------------------------------------
  function newcomerTeaser(p) {
    const gap = p.potential - p.ability;
    const tag = gap >= 12 ? 'High ceiling' : gap >= 7 ? 'Room to grow' : p.age <= 22 ? 'Prospect' : 'Ready now';
    return p.positionLabel + ' · ' + tag;
  }

  function renderNewcomerCard(p) {
    return '<button type="button" class="newcomer-card" data-action="open-newcomer" data-player-id="' + p.id + '" data-testid="newcomer-' + p.id + '">' +
      ratingBadge(p.ability, 'md') +
      '<span class="newcomer-main">' +
        '<span class="newcomer-name">' + esc(p.name) + '</span>' +
        '<span class="newcomer-meta">' + posPill(p) + ' ' + p.age + ' yrs · ' + p.nationalityCode + ' · <span class="fa-pill subtle">Free Agent</span></span>' +
        '<span class="newcomer-teaser">' + esc(newcomerTeaser(p)) + ' · Value ' + fmtMoney(p.marketValue) + '</span>' +
      '</span>' +
      '<span class="newcomer-cta">' + icon('chevron-right') + '</span>' +
    '</button>';
  }

  function renderDrawer() {
    if (!ui.drawer || !state) { drawerRoot.innerHTML = ''; return; }
    if (ui.drawer !== 'search') { drawerRoot.innerHTML = ''; return; }
    const newcomers = state.search.map(function (id) { return state.players[id]; }).filter(Boolean);
    const next = E.getNextWindowOpening(state);
    let body;
    if (newcomers.length) {
      body = '<div class="newcomer-list" data-testid="newcomer-list">' + newcomers.map(renderNewcomerCard).join('') + '</div>' +
        '<p class="drawer-note">' + icon('info') + '<span>“Sign as client” adds a player to your agency roster. It does <strong>not</strong> place them at a club — use <strong>Send to club</strong> during an open transfer window to negotiate a move.</span></p>';
    } else {
      body = '<div class="empty-state drawer-empty" data-testid="empty-newcomers">' +
        '<div class="empty-art">' + icon('user-plus') + '</div>' +
        '<h3>No newcomers available until the next transfer window.</h3>' +
        (next ? '<p>Next arrivals: <strong>Season ' + next.season + ' · Week ' + next.week + '</strong><br>' + esc(next.window.name) + ' · in ' + next.weeksAway + ' week' + (next.weeksAway === 1 ? '' : 's') + '</p>' : '') +
        '<p class="empty-sub">Newcomers only arrive at the start of a career and on the opening week of each transfer window.</p>' +
      '</div>';
    }
    drawerRoot.innerHTML =
      '<div class="drawer-layer" data-testid="search-drawer">' +
        '<div class="scrim" data-action="close-drawer"></div>' +
        '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabindex="-1">' +
          '<header class="drawer-head">' +
            '<div><p class="eyebrow">Scout desk</p><h2 id="drawer-title">Player Search</h2>' +
            '<p class="drawer-sub">' + (newcomers.length ? newcomers.length + ' newcomer' + (newcomers.length === 1 ? '' : 's') + ' available to sign as agency clients.' : 'Current newcomers will appear here.') + '</p></div>' +
            '<button type="button" class="icon-btn" data-action="close-drawer" aria-label="Close Player Search">' + icon('x') + '</button>' +
          '</header>' +
          '<div class="drawer-body">' + body + '</div>' +
        '</aside>' +
      '</div>';
  }

  // ---------------------------------------------------------------------------
  // Modal shell helpers
  // ---------------------------------------------------------------------------
  function playerModalHTML(modal) {
    const p = state.players[modal.playerId];
    if (!p) return '';
    const isNewcomer = modal.source === 'search';
    const club = p.currentClubId ? state.clubs[p.currentClubId] : null;
    const elig = E.getMoveEligibility(state, p);
    const gap = p.potential - p.ability;
    const fee = E.computeAskingFee(p);
    const abilityLabel = p.ability >= 80 ? 'Elite' : p.ability >= 70 ? 'Very good' : p.ability >= 60 ? 'Solid' : 'Developing';

    let footer;
    let statusStrip = '';
    if (isNewcomer) {
      footer = '<div class="modal-foot split">' +
        '<p class="foot-note">' + icon('info') + '<span>Signing makes ' + esc(p.name) + ' your client. It does not place him at a club.</span></p>' +
        '<div class="foot-actions">' +
          '<button type="button" class="btn btn-ghost" data-action="skip-player" data-player-id="' + p.id + '" data-testid="btn-skip-player">' + icon('x') + ' Skip</button>' +
          '<button type="button" class="btn btn-primary" data-action="sign-player" data-player-id="' + p.id + '" data-testid="btn-sign-player" data-autofocus>' + icon('user-plus') + ' Sign as client</button>' +
        '</div></div>';
    } else {
      const lastMove = p.history.length ? p.history[p.history.length - 1] : null;
      let title, detail, tone;
      if (elig.allowed) {
        tone = 'ok';
        title = 'Eligible to move';
        detail = p.currentClubId
          ? 'The window is open. Send ' + p.name + ' to a club other than ' + state.clubs[p.currentClubId].name + ' to negotiate a move.'
          : 'Free agent and available to clubs. Choose a club to open negotiations.';
      } else if (elig.kind === 'moved') {
        tone = 'neutral';
        title = 'Moved this window';
        detail = (lastMove ? 'Joined ' + lastMove.toClubName + ' in Season ' + lastMove.season + ' · Week ' + lastMove.week + '. ' : '') + 'A player can make at most one transfer per window.';
      } else {
        tone = 'neutral';
        title = 'Transfers locked';
        detail = elig.reason;
      }
      const statusIcon = tone === 'ok' ? 'check-circle' : elig.kind === 'moved' ? 'clock' : 'lock';
      statusStrip = '<div class="status-strip ' + tone + '" data-testid="player-transfer-status">' +
        '<span class="status-icon">' + icon(statusIcon) + '</span>' +
        '<div><strong>' + esc(title) + '</strong><span>' + esc(detail) + '</span></div>' +
      '</div>';
      const actionBtn = elig.allowed
        ? '<button type="button" class="btn btn-primary" data-action="send-to-club-modal" data-player-id="' + p.id + '" data-testid="btn-modal-send" data-autofocus>' + icon('send') + ' Send to club</button>'
        : '<button type="button" class="btn btn-locked" disabled data-testid="btn-modal-send" title="' + esc(elig.reason) + '">' + icon('lock') + ' Send to club</button>';
      footer = '<div class="modal-foot split">' +
        '<p class="foot-note">' + icon(elig.allowed ? 'check-circle' : 'info') + '<span>' + esc(elig.allowed ? 'Window open — ' + p.name + ' can be offered to clubs.' : elig.reason) + '</span></p>' +
        '<div class="foot-actions">' +
          '<button type="button" class="btn btn-ghost" data-action="close-modal" data-testid="btn-close-player">Close</button>' +
          actionBtn +
        '</div></div>';
    }

    const clubFact = club
      ? '<span class="fact-club">' + clubBadge(club, 'xs') + ' ' + esc(club.name) + ' <em>' + esc(club.leagueName) + '</em></span>'
      : '<span class="fa-pill">Free Agent</span>';
    const contractFact = club
      ? 'Under contract until end of Season ' + p.contract.untilSeason + ' · ' + fmtWage(p.contract.wage)
      : 'Free Agent — unattached';

    const body =
      '<div class="player-hero-top">' +
        '<div class="player-id">' +
          ratingBadge(p.ability, 'xl') +
          '<div class="player-id-text">' +
            '<p class="eyebrow">' + (isNewcomer ? 'Newcomer · Free agent' : 'Client · ' + (club ? esc(club.leagueName) : 'Free Agent')) + '</p>' +
            '<h2 id="modal-title" data-testid="player-modal-name">' + esc(p.name) + '</h2>' +
            '<div class="player-meta">' +
              '<span class="pos-label">' + posPill(p) + ' ' + esc(p.positionLabel) + '</span>' +
              '<span class="meta-dot">' + p.age + ' yrs</span>' +
              '<span class="meta-dot"><span class="nat-code">' + p.nationalityCode + '</span> ' + esc(p.nationalityName) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="player-facts">' +
        '<div class="fact"><span class="fact-label">Current club</span><span class="fact-value">' + clubFact + '</span></div>' +
        '<div class="fact"><span class="fact-label">Contract status</span><span class="fact-value" data-testid="player-contract">' + esc(contractFact) + '</span></div>' +
      '</div>' +
      '<div class="stat-grid">' +
        '<div class="stat-tile"><span class="stat-tile-label">Ability <em>' + abilityLabel + '</em></span><span class="stat-tile-value">' + p.ability + '</span>' + meter(p.ability, 'tier-' + (p.ability >= 78 ? 'elite' : p.ability >= 68 ? 'great' : p.ability >= 58 ? 'good' : 'base')) + '</div>' +
        '<div class="stat-tile"><span class="stat-tile-label">Potential</span><span class="stat-tile-value">' + p.potential + '</span>' + meter(p.potential, 'tier-great') + '<span class="stat-tile-sub">' + (gap > 0 ? '+' + gap + ' growth room' : 'At ceiling') + '</span></div>' +
        '<div class="stat-tile"><span class="stat-tile-label">Fitness</span><span class="stat-tile-value">' + p.fitness + '<small>/100</small></span>' + meter(p.fitness, 'tier-good') + '<span class="stat-tile-sub">' + (p.fitness >= 96 ? 'Match sharp' : p.fitness >= 90 ? 'Good condition' : 'Building minutes') + '</span></div>' +
        '<div class="stat-tile"><span class="stat-tile-label">Market value</span><span class="stat-tile-value">' + fmtMoney(p.marketValue) + '</span><span class="stat-tile-sub">Open market estimate</span></div>' +
        '<div class="stat-tile"><span class="stat-tile-label">Wage demand</span><span class="stat-tile-value">' + fmtMoney(p.wageDemand) + '<small>/wk</small></span><span class="stat-tile-sub">Weekly wage ask</span></div>' +
        '<div class="stat-tile gold"><span class="stat-tile-label">Asking fee</span><span class="stat-tile-value">' + fmtMoney(fee) + '</span><span class="stat-tile-sub">' + (club ? 'Transfer fee to the club' : 'Signing-on fee as free agent') + '</span></div>' +
      '</div>' +
      '<div class="scout-box">' +
        '<div class="scout-head">' + icon('clipboard') + ' Scouting summary</div>' +
        '<p data-testid="player-scouting">' + esc(p.scouting) + '</p>' +
      '</div>' +
      statusStrip;

    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card player-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="player" data-testid="player-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="Close player details">' + icon('x') + '</button>' +
        '<div class="modal-body">' + body + '</div>' +
        footer +
      '</div>' +
    '</div>';
  }

  function renderClubRow(club, p, fee, wage, rejection, isCurrent) {
    const need = E.getSquadNeed(club, p.group);
    const room = E.getWageRoom(club);
    const groups = C.PLAYER.GROUPS;
    const needTone = need.level === 'High' ? 'need-high' : need.level === 'Medium' ? 'need-med' : 'need-low';
    const warnings = [];
    if (club.squadSize >= C.SQUAD.MAX_SIZE) warnings.push('Squad full');
    if (fee > club.transferBudget) warnings.push('Fee above budget');
    if (wage > room) warnings.push('Wage room short');
    const rejected = !!rejection;

    let actionHtml;
    if (isCurrent) actionHtml = '<span class="club-status-tag">Current club</span>';
    else if (rejected) actionHtml = '<button type="button" class="btn btn-rejected btn-sm" disabled data-testid="btn-propose-' + club.id + '">' + icon('x') + ' Rejected</button>';
    else actionHtml = '<button type="button" class="btn btn-primary btn-sm" data-action="propose-move" data-club-id="' + club.id + '" data-testid="btn-propose-' + club.id + '">' + icon('send') + ' Propose move</button>';

    return '<article class="club-row' + (rejected ? ' is-rejected' : '') + (isCurrent ? ' is-current' : '') + '" data-testid="club-row-' + club.id + '">' +
      '<div class="club-row-top">' +
        '<div class="club-row-main">' +
          clubBadge(club, 'md') +
          '<div class="club-row-title">' +
            '<strong class="club-name">' + esc(club.name) + '</strong>' +
            '<div class="club-row-tags">' +
              '<span class="prestige-tag">' + icon('star') + ' Prestige ' + club.prestige + '</span>' +
              '<span class="need-tag ' + needTone + '">Need: ' + need.level + ' · ' + need.count + ' ' + groups[p.group].plural + ' (target ' + need.target + ')</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="club-row-stats">' +
          '<span class="club-stat"><span class="club-stat-label">Budget</span><span class="club-stat-value' + (fee > club.transferBudget ? ' neg' : '') + '">' + fmtMoney(club.transferBudget) + '</span></span>' +
          '<span class="club-stat"><span class="club-stat-label">Wage room</span><span class="club-stat-value' + (wage > room ? ' neg' : '') + '">' + fmtMoney(room) + '<small>/wk</small></span></span>' +
          '<span class="club-stat"><span class="club-stat-label">Squad</span><span class="club-stat-value' + (club.squadSize >= C.SQUAD.MAX_SIZE ? ' neg' : '') + '">' + club.squadSize + '/' + C.SQUAD.MAX_SIZE + '</span></span>' +
        '</div>' +
        '<div class="club-row-action">' + actionHtml + '</div>' +
      '</div>' +
      (warnings.length && !rejected ? '<div class="club-warnings">' + warnings.map(function (w) { return '<span class="warn-chip">' + icon('alert') + ' ' + w + '</span>'; }).join('') + '</div>' : '') +
      (rejected ? '<div class="club-reject-reason">' + icon('x-circle') + '<div><strong>Talks ended this window</strong><span>' + esc(rejection.reason) + '</span></div></div>' : '') +
    '</article>';
  }

  function negotiationModalHTML(modal) {
    const p = state.players[modal.playerId];
    if (!p) return '';
    const result = modal.result;

    if (result && result.accepted) {
      const club = state.clubs[result.toClubId];
      return '<div class="modal-layer" data-testid="modal-layer">' +
        '<div class="scrim" data-action="close-modal"></div>' +
        '<div class="modal-card success-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="negotiation" data-testid="negotiation-modal">' +
          '<div class="modal-body success-body" data-testid="transfer-success">' +
            '<div class="success-burst">' + icon('check') + '</div>' +
            '<p class="eyebrow">Transfer agreed</p>' +
            '<h2 id="modal-title">Deal done!</h2>' +
            '<p class="success-lead">' + clubBadge(club, 'md') + '<span><strong>' + esc(result.playerName) + '</strong> has joined <strong>' + esc(result.toClubName) + '</strong>.</span></p>' +
            '<div class="success-grid">' +
              '<div><span>' + (result.fromClubId ? 'Transfer fee' : 'Signing-on fee') + '</span><strong>' + fmtMoney(result.fee) + '</strong></div>' +
              '<div><span>Weekly wage</span><strong>' + fmtWage(result.wage) + '</strong></div>' +
              '<div class="highlight"><span>Your commission (' + Math.round(C.MONEY.COMMISSION_RATE * 100) + '%)</span><strong data-testid="transfer-commission">+' + fmtMoney(result.commission) + '</strong></div>' +
              '<div><span>Contract until</span><strong>End of Season ' + result.contractUntil + '</strong></div>' +
            '</div>' +
            '<p class="success-note">' + icon('info') + '<span>' + esc(result.playerName) + ' has moved from ' + (result.fromClubName ? esc(result.fromClubName) : 'free agency') + ' to ' + esc(result.toClubName) + '. The commission has been added to your balance. One move per player per window.</span></p>' +
            '<button type="button" class="btn btn-primary btn-lg btn-block" data-action="close-modal" data-testid="btn-transfer-done" data-autofocus>Done</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    const fee = E.computeAskingFee(p);
    const wage = p.wageDemand;
    const commission = E.computeCommission(fee);
    const leagues = E.getLeagues(state);
    const key = E.currentWindowKey(state);
    const rejectedFor = (p.rejectedBy && p.rejectedBy[key]) || {};
    const win = pageWindowInfo();

    let banner = '';
    if (modal.banner && modal.banner.type === 'rejected') {
      banner = '<div class="neg-banner rejected" role="alert" data-testid="negotiation-result">' +
        '<span class="banner-icon">' + icon('x-circle') + '</span>' +
        '<div><strong>Move rejected by ' + esc(modal.banner.clubName) + '</strong>' +
        '<p data-testid="rejection-reason">' + esc(modal.banner.reason) + '</p>' +
        '<span class="banner-sub">No transfer was completed. ' + esc(p.name) + ' ' + (p.currentClubId ? 'stays at ' + esc(state.clubs[p.currentClubId].name) : 'remains a free agent') + '.</span></div>' +
      '</div>';
    }

    const groups = leagues.map(function (league) {
      return '<div class="club-group">' +
        '<div class="club-group-head"><span class="tier-tag">Tier ' + league.tier + '</span><h3>' + esc(league.name) + '</h3><span class="group-count">' + league.clubs.length + ' clubs</span></div>' +
        '<div class="club-list">' + league.clubs.map(function (club) {
          return renderClubRow(club, p, fee, wage, rejectedFor[club.id], club.id === p.currentClubId);
        }).join('') + '</div>' +
      '</div>';
    }).join('');

    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card negotiation-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="negotiation" data-testid="negotiation-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="Close negotiation">' + icon('x') + '</button>' +
        '<div class="modal-body">' +
          '<p class="eyebrow">Send to club</p>' +
          '<h2 id="modal-title">Negotiate a move</h2>' +
          '<p class="neg-sub">Choose a club for <strong>' + esc(p.name) + '</strong>. Each club weighs its budget, squad need, the player\'s ability and the deal terms — and the player must agree to the move.</p>' +
          '<div class="neg-player">' +
            ratingBadge(p.ability, 'md') +
            '<div class="neg-player-main"><strong>' + esc(p.name) + '</strong><span>' + esc(p.positionLabel) + ' · ' + p.age + ' yrs · ' + esc(p.nationalityName) + ' · ' + (p.currentClubId ? esc(state.clubs[p.currentClubId].name) : 'Free Agent') + '</span></div>' +
            '<div class="neg-terms">' +
              '<div><span>Asking fee</span><strong>' + fmtMoney(fee) + '</strong></div>' +
              '<div><span>Wage demand</span><strong>' + fmtWage(wage) + '</strong></div>' +
              '<div><span>Your commission</span><strong class="gold">' + fmtMoney(commission) + '</strong></div>' +
            '</div>' +
          '</div>' +
          banner +
          '<div class="rules-chip">' + icon('info') + '<span><strong>Simplified transfer rules:</strong> one move per player per window; the player and club must both consent; the club needs budget, wage room and squad space; a rejected club ends talks for this player this window.</span></div>' +
          groups +
        '</div>' +
        '<div class="modal-foot">' +
          '<p class="foot-note">' + icon(win.open ? 'check-circle' : 'lock') + '<span>' + esc(win.open ? win.window.name + ' is open — ' + win.detail + '.' : 'The transfer window is closed.') + '</span></p>' +
          '<button type="button" class="btn btn-dark" data-action="close-modal">Close</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function rulesModalHTML() {
    const wins = C.TRANSFER_WINDOWS.map(function (w) {
      return '<li><strong>' + esc(w.name) + ':</strong> Weeks ' + w.startWeek + '–' + w.endWeek + ' (transfers enabled)</li>';
    }).join('');
    const rules = [
      ['Sign clients, not transfers', 'Free-agent newcomers appear in Player Search. “Sign as client” adds a player to your agency roster — it does not register them to a club.'],
      ['Newcomers arrive on a schedule', 'Exactly ' + C.NEWCOMERS_PER_WINDOW + ' new free agents appear at career start and on the opening week of each transfer window. Nobody new arrives at any other time.'],
      ['Only move players in an open window', 'A player can only move during an open transfer window. Transfers are disabled while the window is closed.'],
      ['The player must consent', 'A player can decline a move that does not match their ambition, even if the club is interested.'],
      ['The club must consent', 'The club weighs its transfer budget, wage room, squad space, squad need, the player\'s ability and the fee/wage — plus a random negotiation factor.'],
      ['One move per player per window', 'Once a player completes a transfer, they cannot move again until a later transfer window.'],
      ['One club at a time', 'A player cannot be registered to two clubs at once. Moving from a club removes them from that squad and adds them to the new one.'],
      ['Commission', 'On a completed move the agency earns ' + Math.round(C.MONEY.COMMISSION_RATE * 100) + '% of the agreed fee. Free agents command a signing-on fee of ' + Math.round(C.MONEY.FREE_AGENT_FEE_FACTOR * 100) + '% of market value; contracted players cost their full market value.'],
    ].map(function (r, i) {
      return '<li><span class="rule-num">' + (i + 1) + '</span><div><strong>' + r[0] + '</strong><p>' + r[1] + '</p></div></li>';
    }).join('');

    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card rules-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="rules" data-testid="rules-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="Close rules">' + icon('x') + '</button>' +
        '<div class="modal-body">' +
          '<p class="eyebrow">How it works</p>' +
          '<h2 id="modal-title">Simplified transfer rules</h2>' +
          '<p class="rules-lead">This MVP uses a simplified version of real-world transfer rules. No loans, international clearance, release clauses or complex contract law.</p>' +
          '<ol class="rules-list">' + rules + '</ol>' +
          '<div class="rules-windows"><strong>Transfer windows (each season lasts ' + C.SEASON_WEEKS + ' weeks)</strong><ul>' + wins + '</ul><p>Rejected clubs end talks for that player for the rest of the window — you can still try another club.</p></div>' +
        '</div>' +
        '<div class="modal-foot"><p class="foot-note">' + icon('info') + '<span>Each season is ' + C.SEASON_WEEKS + ' weeks long. When Week ' + C.SEASON_WEEKS + ' ends, the next season starts at Week ' + C.START_WEEK + ' and the ' + esc(C.TRANSFER_WINDOWS[0].name) + ' reopens.</span></p><button type="button" class="btn btn-primary" data-action="close-modal" data-autofocus>Got it</button></div>' +
      '</div>' +
    '</div>';
  }

  function newCareerModalHTML() {
    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card confirm-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="new-career" data-testid="new-career-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="Close">' + icon('x') + '</button>' +
        '<div class="modal-body confirm-body">' +
          '<div class="confirm-art">' + icon('refresh') + '</div>' +
          '<h2 id="modal-title">Start a new career?</h2>' +
          '<p>This will discard your current agency, clients, transfers and commission, and return you to the setup screen.</p>' +
        '</div>' +
        '<div class="modal-foot confirm-foot">' +
          '<button type="button" class="btn btn-dark" data-action="close-modal">Cancel</button>' +
          '<button type="button" class="btn btn-danger" data-action="confirm-new-career" data-testid="confirm-new-career" data-autofocus>Start new career</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderModal() {
    if (!ui.modal || !state) {
      modalRoot.innerHTML = '';
      ui.modalKey = null;
      return;
    }
    let html = '';
    let key = '';
    const modal = ui.modal;
    if (modal.type === 'player') {
      key = 'player:' + modal.playerId + ':' + modal.source;
      html = playerModalHTML(modal);
    } else if (modal.type === 'negotiation') {
      key = 'negotiation:' + modal.playerId + (modal.result && modal.result.accepted ? ':success' : '');
      html = negotiationModalHTML(modal);
    } else if (modal.type === 'rules') {
      key = 'rules';
      html = rulesModalHTML();
    } else if (modal.type === 'new-career') {
      key = 'new-career';
      html = newCareerModalHTML();
    }
    const isNew = ui.modalKey !== key;
    const prevBody = modalRoot.querySelector('.modal-body');
    const prevScroll = prevBody ? prevBody.scrollTop : 0;
    modalRoot.innerHTML = html;
    const layer = modalRoot.querySelector('.modal-layer');
    if (isNew) {
      ui.modalKey = key;
      if (layer) layer.classList.add('is-entering');
      const target = modalRoot.querySelector('[data-autofocus]') || modalRoot.querySelector('.modal-card');
      if (target) target.focus({ preventScroll: true });
    } else if (prevBody) {
      const body = modalRoot.querySelector('.modal-body');
      if (body) body.scrollTop = prevScroll;
    }
  }

  // ---------------------------------------------------------------------------
  // Toast
  // ---------------------------------------------------------------------------
  function renderToast() {
    if (!ui.toast) { toastRoot.innerHTML = ''; return; }
    const ic = ui.toast.kind === 'success' ? 'check-circle' : ui.toast.kind === 'info' ? 'sparkles' : 'info';
    toastRoot.innerHTML = '<div class="toast toast-' + ui.toast.kind + '" role="status" data-testid="toast">' + icon(ic) + '<span>' + esc(ui.toast.message) + '</span></div>';
  }

  function showToast(message, kind) {
    ui.toast = { message: message, kind: kind || 'success' };
    renderToast();
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      ui.toast = null;
      renderToast();
    }, 3600);
  }

  // ---------------------------------------------------------------------------
  // Root rendering & focus helpers
  // ---------------------------------------------------------------------------
  function render() {
    const y = window.scrollY;
    if (!state) renderSetup(); else renderDashboard();
    renderDrawer();
    renderModal();
    renderToast();
    if (state) window.scrollTo(0, y);
  }

  function focusDrawer() {
    const d = drawerRoot.querySelector('.drawer');
    if (d) d.focus({ preventScroll: true });
  }

  function focusAfterSearchChange() {
    if (ui.drawer) focusDrawer();
    else {
      const b = document.getElementById('btn-player-search');
      if (b) b.focus({ preventScroll: true });
    }
  }

  function openModal(modal, returnFocus) {
    if (!ui.modal) ui.returnFocus = returnFocus || null;
    ui.modal = modal;
    render();
  }

  function closeModal() {
    const rf = ui.returnFocus;
    ui.modal = null;
    ui.modalKey = null;
    ui.returnFocus = null;
    render();
    let target = null;
    if (rf && rf.playerId) {
      const sel = rf.action === 'open-client' ? '[data-action="open-client"]' : '[data-action="open-newcomer"]';
      const els = Array.from(document.querySelectorAll(sel));
      for (let i = 0; i < els.length; i++) {
        if (els[i].getAttribute('data-player-id') === rf.playerId) { target = els[i]; break; }
      }
    } else if (rf && rf.elementId) {
      target = document.getElementById(rf.elementId);
    }
    if (!target && ui.drawer) target = drawerRoot.querySelector('.drawer');
    if (!target) target = document.getElementById('btn-player-search');
    if (!target) target = app.querySelector('[data-testid="start-game"]');
    if (!target) target = app.querySelector('[data-action="open-rules"]');
    if (target) target.focus({ preventScroll: true });
  }

  function openPlayerModal(playerId, source) {
    ui.returnFocus = { action: source === 'client' ? 'open-client' : 'open-newcomer', playerId: playerId };
    ui.modal = { type: 'player', playerId: playerId, source: source };
    render();
  }

  function openNegotiation(playerId) {
    ui.modal = { type: 'negotiation', playerId: playerId, result: null, banner: null };
    render();
  }

  function closeDrawer() {
    ui.drawer = null;
    render();
    const b = document.getElementById('btn-player-search');
    if (b) b.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  function startGameFromSetup() {
    const countryEl = document.getElementById('country-select');
    const nameEl = document.getElementById('agent-name');
    const countryId = countryEl ? countryEl.value : ui.setup.countryId;
    const agentName = (nameEl ? nameEl.value : ui.setup.agentName || '').trim();
    if (!agentName) {
      ui.setup.countryId = countryId;
      ui.setup.agentName = '';
      ui.setup.error = 'Enter an agent name to start your career.';
      renderSetup();
      const input = document.getElementById('agent-name');
      if (input) input.focus();
      return;
    }
    ui.setup.countryId = countryId;
    ui.setup.agentName = agentName;
    ui.setup.error = '';
    state = E.createGame({ countryId: countryId, agentName: agentName });
    ui.drawer = null;
    ui.modal = null;
    ui.modalKey = null;
    ui.returnFocus = null;
    E.saveState(state);
    render();
    window.scrollTo(0, 0);
    showToast('Welcome, ' + state.agentName + '. ' + C.NEWCOMERS_PER_WINDOW + ' new free agents are waiting in Player Search.', 'success');
  }

  function handleAction(action, el) {
    if (!action) return;

    if (action === 'open-rules') {
      openModal({ type: 'rules' }, el.closest('.topbar') ? { elementId: 'btn-rules' } : null);
      return;
    }
    if (action === 'new-career') {
      openModal({ type: 'new-career' }, { elementId: 'btn-new-career' });
      return;
    }
    if (action === 'confirm-new-career') {
      E.clearSavedState();
      state = null;
      ui.modal = null;
      ui.modalKey = null;
      ui.drawer = null;
      ui.toast = null;
      ui.returnFocus = null;
      ui.setup = { countryId: D.COUNTRIES[0].id, agentName: C.DEFAULT_AGENT_NAME, error: '' };
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (action === 'close-modal') { closeModal(); return; }
    if (action === 'close-drawer') { closeDrawer(); return; }
    if (action === 'open-search') {
      ui.drawer = 'search';
      render();
      focusDrawer();
      return;
    }
    if (action === 'open-newcomer') {
      const id = el.getAttribute('data-player-id');
      if (id) openPlayerModal(id, 'search');
      return;
    }
    if (action === 'open-client') {
      const id = el.getAttribute('data-player-id');
      if (id) openPlayerModal(id, 'client');
      return;
    }
    if (action === 'sign-player') {
      const id = el.getAttribute('data-player-id');
      const res = E.signClient(state, id);
      if (!res.ok) { showToast(res.reason || 'That player is no longer available.', 'info'); return; }
      ui.modal = null;
      ui.modalKey = null;
      ui.returnFocus = null;
      E.saveState(state);
      render();
      focusAfterSearchChange();
      showToast(res.player.name + ' is now your client. Send them to a club during an open window.', 'success');
      return;
    }
    if (action === 'skip-player') {
      const id = el.getAttribute('data-player-id');
      const res = E.skipNewcomer(state, id);
      if (!res.ok) { showToast(res.reason || 'That player is no longer available.', 'info'); return; }
      ui.modal = null;
      ui.modalKey = null;
      ui.returnFocus = null;
      E.saveState(state);
      render();
      focusAfterSearchChange();
      showToast('Skipped ' + res.player.name + '.', 'info');
      return;
    }
    if (action === 'send-to-club-modal' || action === 'send-to-club') {
      const id = el.getAttribute('data-player-id');
      const player = id ? state.players[id] : null;
      if (!player) return;
      const elig = E.getMoveEligibility(state, player);
      if (!elig.allowed) { showToast(elig.reason, 'info'); return; }
      openNegotiation(id);
      return;
    }
    if (action === 'propose-move') {
      if (!ui.modal || ui.modal.type !== 'negotiation') return;
      const clubId = el.getAttribute('data-club-id');
      const res = E.proposeMove(state, ui.modal.playerId, clubId);
      if (res.accepted) {
        ui.modal.result = res;
        ui.modal.banner = null;
        E.saveState(state);
        render();
        showToast('Transfer completed — ' + fmtMoney(res.commission) + ' commission earned.', 'success');
      } else {
        ui.modal.banner = {
          type: 'rejected',
          clubId: res.clubId || clubId,
          clubName: res.clubName || 'the club',
          reason: res.reason || 'The move was rejected.',
        };
        E.saveState(state);
        render();
        const bannerEl = modalRoot.querySelector('[data-testid="negotiation-result"]');
        if (bannerEl && bannerEl.scrollIntoView) bannerEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      return;
    }
    if (action === 'next-week') {
      if (ui.modal) return;
      const events = E.advanceWeek(state);
      E.saveState(state);
      render();
      const b = document.getElementById('btn-next-week');
      if (b) b.focus({ preventScroll: true });
      if (events.arrivals.length) {
        showToast(events.arrivals.length + ' new newcomers have arrived in Player Search.', 'success');
      } else if (events.newSeason) {
        showToast('Season ' + state.season + ' begins.', 'info');
      } else if (events.windowOpened) {
        showToast(events.windowOpened.name + ' is now open. Transfers are enabled.', 'info');
      } else if (events.windowClosed) {
        showToast(events.windowClosed.name + ' has closed. Transfers are locked.', 'info');
      }
      return;
    }
  }

  // ---------------------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------------------
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    handleAction(el.getAttribute('data-action'), el);
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'agent-name') {
      ui.setup.agentName = e.target.value;
      if (ui.setup.error) {
        ui.setup.error = '';
        e.target.classList.remove('is-invalid');
        const err = document.getElementById('agent-name-error');
        if (err) { err.textContent = ''; err.classList.remove('show'); }
      }
    }
  });

  document.addEventListener('change', function (e) {
    if (!e.target) return;
    if (e.target.id === 'country-select' && !state) {
      const nameEl = document.getElementById('agent-name');
      if (nameEl) ui.setup.agentName = nameEl.value;
      ui.setup.countryId = e.target.value;
      ui.setup.error = '';
      renderSetup();
      const sel = document.getElementById('country-select');
      if (sel) sel.focus({ preventScroll: true });
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'setup-form') {
      e.preventDefault();
      startGameFromSetup();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (ui.modal) { e.preventDefault(); closeModal(); }
      else if (ui.drawer) { e.preventDefault(); closeDrawer(); }
      return;
    }
    if (e.key === 'Tab' && ui.modal) {
      const root = modalRoot.querySelector('.modal-card');
      if (!root) return;
      const focusables = Array.from(root.querySelectorAll('a[href], button:not([disabled]), select, input, textarea, [tabindex]:not([tabindex="-1"])')).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!focusables.length) { e.preventDefault(); root.focus(); return; }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || document.activeElement === root || !root.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || document.activeElement === root || !root.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  const saved = E.loadState();
  if (saved) state = saved;
  render();
})();
