/*
 * TOUCHLINE — UI layer.
 * Plain local state + full re-render. No framework, no backend.
 */
(function () {
  'use strict';

  const C = TL.CONFIG;
  const D = TL.DATA;
  const E = TL.Engine;
  const I18N = TL.I18N;
  const t = TL.t;
  const tp = TL.tp;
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
  // Localization helpers
  // ---------------------------------------------------------------------------
  function isRu() { return I18N.getLang() === 'ru'; }

  function windowName(w) { return t('window.' + w.id + '.name'); }

  function countryName(country) {
    const key = 'country.' + country.id;
    const translated = t(key);
    return translated === key ? country.name : translated;
  }

  function countryNameById(id) {
    const key = 'country.' + id;
    const translated = t(key);
    if (translated !== key) return translated;
    const country = D.COUNTRIES.find(function (c) { return c.id === id; });
    return country ? country.name : id;
  }

  function leagueName(league) {
    return isRu() ? (league.nameRu || league.name) : league.name;
  }

  function clubLeagueName(club) {
    return isRu() ? (club.leagueNameRu || club.leagueName) : club.leagueName;
  }

  function nationalityName(p) {
    const key = 'nat.' + p.nationalityCode;
    const translated = t(key);
    return translated === key ? p.nationalityName : translated;
  }

  function positionName(p) {
    const key = 'pos.' + p.position;
    const translated = t(key);
    return translated === key ? p.positionLabel : translated;
  }

  function playerScouting(p) {
    const S = C.SCOUTING;
    const gap = p.potential - p.ability;
    let trajectory;
    if (p.age <= S.WONDERKID_MAX_AGE && gap >= S.WONDERKID_MIN_GAP) trajectory = 'WONDERKID';
    else if (gap >= S.HIGH_POTENTIAL_MIN_GAP) trajectory = 'HIGH_POTENTIAL';
    else if (p.age <= S.YOUNG_MAX_AGE) trajectory = 'YOUNG';
    else if (p.age <= S.PRIME_MAX_AGE) trajectory = 'PRIME';
    else trajectory = 'VETERAN';
    return t('scout.line.' + p.position) + ' ' + t('scout.traj.' + trajectory);
  }

  function rejectionText(rejection) {
    if (!rejection) return '';
    if (rejection.reasonKey) return t(rejection.reasonKey, rejection.reasonParams);
    return rejection.reason || '';
  }

  function unlockTiersLabel(tiers) {
    return tiers.map(function (n) { return t('common.tier', { n: n }); }).join(', ');
  }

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
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>',
    'arrow-up': '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
    'trending-up': '<path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  };

  const LOG_ICONS = {
    info: 'info', window: 'calendar', arrive: 'sparkles', sign: 'user-plus',
    skip: 'user-x', transfer: 'check-circle', reject: 'x-circle', season: 'flag',
    unlock: 'unlock', upgrade: 'trending-up',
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
    return '<div class="brand">' + brandMark() + '<div class="brand-text"><span class="brand-name">TOUCHLINE</span><span class="brand-sub">' + esc(t('brand.sub')) + '</span></div></div>';
  }

  function langSwitchButton() {
    const ru = isRu();
    const label = esc(t('common.langSwitch'));
    return '<button type="button" class="lang-switch" data-action="toggle-language" data-testid="lang-switch" aria-label="' + label + '" title="' + label + '">' +
      icon('globe') +
      '<span class="lang-opt' + (!ru ? ' is-active' : '') + '">EN</span>' +
      '<span class="lang-divider" aria-hidden="true">/</span>' +
      '<span class="lang-opt' + (ru ? ' is-active' : '') + '">RU</span>' +
    '</button>';
  }

  function ratingBadge(value, size) {
    const tier = value >= 78 ? 'elite' : value >= 68 ? 'great' : value >= 58 ? 'good' : 'base';
    const small = size === 'sm' || size === 'xs' ? '' : '<small>' + esc(t('common.ovr')) + '</small>';
    return '<span class="rating rating-' + size + ' tier-' + tier + '" aria-label="' + esc(t('player.ability')) + ' ' + value + '">' + value + small + '</span>';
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
    const base = t('preview.base', { season: s, week: w });
    const opening = E.windowStartingAt(w);
    if (opening) return t('preview.opening', { base: base, window: windowName(opening) });
    const nextWin = E.windowForWeek(w);
    const prevWin = E.windowForWeek(state.week);
    if (nextWin && !prevWin) return t('preview.windowOpens', { base: base });
    if (!nextWin && prevWin) return t('preview.windowCloses', { base: base });
    if (w === 1) return t('preview.newSeason', { base: base });
    return base;
  }

  // ---------------------------------------------------------------------------
  // Setup screen
  // ---------------------------------------------------------------------------
  function renderSetup() {
    const country = D.COUNTRIES.find(function (c) { return c.id === ui.setup.countryId; }) || D.COUNTRIES[0];
    const options = D.COUNTRIES.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === country.id ? ' selected' : '') + '>' + esc(countryName(c)) + '</option>';
    }).join('');
    const countryLeagues = country.leagues.slice(0, C.LEAGUES_COUNT);
    const leagueRows = countryLeagues.map(function (l, i) {
      const tier = l.tier || i + 1;
      const isStart = tier === C.AGENT.START_TIER;
      return '<div class="preview-league' + (isStart ? ' is-start-tier' : '') + '">' +
        '<span class="tier-tag">' + esc(t('common.tier', { n: tier })) + '</span>' +
        '<span class="preview-league-name">' + esc(leagueName(l)) + '</span>' +
        '<span class="preview-count">' + esc(tp('unit.clubs', l.clubs.length)) + '</span>' +
      '</div>';
    }).join('');
    const startLeague = countryLeagues[countryLeagues.length - 1] || countryLeagues[0];
    const featureClubs = startLeague.clubs.slice(0, 3).map(esc).join(', ');
    const totalClubs = countryLeagues.reduce(function (n, l) { return n + l.clubs.length; }, 0);
    const nameValue = ui.setup.agentName;
    const errorText = ui.setup.error ? t(ui.setup.error) : '';
    const points = [
      { icon: 'sparkles', title: t('setup.point1.title'), text: t('setup.point1.text') },
      { icon: 'send', title: t('setup.point2.title'), text: t('setup.point2.text', { rate: Math.round(C.MONEY.COMMISSION_RATE * 100) }) },
      { icon: 'trophy', title: t('setup.point3.title'), text: t('setup.point3.text') },
    ].map(function (p) {
      return '<li class="setup-point"><span class="point-icon">' + icon(p.icon) + '</span><div><strong>' + esc(p.title) + '</strong><span>' + esc(p.text) + '</span></div></li>';
    }).join('');
    const bottomTierLabel = t('common.tier', { n: C.AGENT.START_TIER });

    app.innerHTML =
      '<div class="setup" data-testid="setup-screen">' +
        '<div class="pitch-deco" aria-hidden="true"><span class="pitch-half"></span><span class="pitch-circle"></span></div>' +
        '<div class="setup-shell">' +
          '<section class="setup-hero">' +
            '<div class="setup-topline">' + brand() + langSwitchButton() + '</div>' +
            '<p class="eyebrow hero-eyebrow">' + esc(t('setup.eyebrow')) + '</p>' +
            '<h1>' + esc(t('setup.title1a')) + ' <span class="hl">' + esc(t('setup.title1b')) + '</span><br>' + esc(t('setup.title2a')) + ' <span class="hl-gold">' + esc(t('setup.title2b')) + '</span></h1>' +
            '<p class="lead">' + esc(t('setup.lead', { weeks: C.SEASON_WEEKS })) + '</p>' +
            '<ul class="setup-points">' + points + '</ul>' +
            '<button type="button" class="text-link" id="setup-rules-link" data-action="open-rules" data-testid="setup-rules-link">' + icon('book') + ' ' + esc(t('setup.rulesLink')) + '</button>' +
          '</section>' +
          '<section class="setup-card" aria-labelledby="setup-title">' +
            '<div class="setup-card-head">' +
              '<span class="step-pill">' + icon('briefcase') + ' ' + esc(t('setup.step')) + '</span>' +
              '<h2 id="setup-title">' + esc(t('setup.title')) + '</h2>' +
              '<p>' + esc(t('setup.subtitle', { season: C.START_SEASON, week: C.START_WEEK })) + '</p>' +
            '</div>' +
            '<form id="setup-form" novalidate autocomplete="off">' +
              '<div class="field">' +
                '<label class="field-label" for="country-select">' + esc(t('setup.country')) + '</label>' +
                '<div class="select-wrap">' +
                  '<select id="country-select" data-testid="country-select" aria-describedby="country-preview">' + options + '</select>' + icon('chevron-down') +
                '</div>' +
                '<div class="country-preview" id="country-preview" data-testid="country-preview">' +
                  '<div class="preview-top"><span class="country-code">' + esc(country.code) + '</span><div><strong>' + esc(countryName(country)) + '</strong><p>' + esc(isRu() && country.flavorRu ? country.flavorRu : country.flavor) + '</p></div></div>' +
                  '<div class="preview-leagues">' + leagueRows + '</div>' +
                  '<p class="preview-clubs"><strong>' + esc(tp('unit.clubs', totalClubs)) + '</strong> · ' + featureClubs + ' ' + esc(t('setup.andMore')) + '</p>' +
                '</div>' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="agent-name">' + esc(t('setup.agentName')) + '</label>' +
                '<input id="agent-name" data-testid="agent-name" class="' + (ui.setup.error ? 'is-invalid' : '') + '" type="text" maxlength="' + C.AGENT_NAME_MAX + '" value="' + esc(nameValue) + '" placeholder="' + esc(t('setup.agentPlaceholder')) + '" spellcheck="false" />' +
                '<p class="field-error' + (ui.setup.error ? ' show' : '') + '" id="agent-name-error">' + esc(errorText) + '</p>' +
              '</div>' +
              '<div class="field">' +
                '<div class="field-label-row"><label class="field-label" for="leagues-select">' + esc(t('setup.leagues')) + '</label><span class="lock-chip">' + icon('lock') + ' ' + esc(t('setup.fixed')) + '</span></div>' +
                '<div class="select-wrap is-locked">' +
                  '<select id="leagues-select" data-testid="leagues-select" disabled aria-describedby="leagues-hint"><option value="' + C.LEAGUES_COUNT + '" selected>' + esc(tp('unit.leagues', C.LEAGUES_COUNT)) + '</option></select>' + icon('chevron-down') +
                '</div>' +
                '<p class="field-hint" id="leagues-hint">' + esc(t('setup.leaguesHint', { leagues: C.LEAGUES_COUNT, bottomTier: bottomTierLabel })) + '</p>' +
              '</div>' +
              '<button type="submit" class="btn btn-primary btn-lg btn-block" data-testid="start-game">' + icon('arrow-right') + ' ' + esc(t('setup.start')) + '</button>' +
            '</form>' +
            '<p class="setup-foot">' + icon('check-circle') + ' ' + esc(t('setup.saves')) + '</p>' +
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
    const access = E.getAccessInfo(state);
    const win = pageWindowInfo();
    const newcomers = state.search.map(function (id) { return state.players[id]; }).filter(Boolean);
    const clients = state.clients.map(function (id) { return state.players[id]; }).filter(Boolean);
    const upgrades = E.getUpgradesInfo(state);
    const cap = upgrades.office.cap;
    const unlockedLeagues = leagues.filter(function (l) { return access.unlockedTiers.indexOf(l.tier) !== -1; });
    const leagueNames = unlockedLeagues.map(leagueName).join(' · ');
    const countryLabel = countryName(country);

    app.innerHTML =
      '<header class="topbar">' +
        '<div class="topbar-inner">' +
          brand() +
          '<div class="topbar-actions">' +
            langSwitchButton() +
            '<button type="button" class="btn btn-ghost btn-sm topbar-btn" data-action="open-rules" data-testid="btn-rules" aria-label="' + esc(t('rules.title')) + '">' + icon('book') + '<span>' + esc(t('common.rules')) + '</span></button>' +
            '<button type="button" class="btn btn-ghost btn-sm topbar-btn" data-action="new-career" data-testid="btn-new-career" aria-label="' + esc(t('confirm.title')) + '">' + icon('refresh') + '<span>' + esc(t('common.newCareer')) + '</span></button>' +
            '<div class="agent-chip" data-testid="agent-chip" title="' + esc(state.agentName + ' · ' + countryLabel) + '">' +
              '<span class="agent-avatar">' + esc(initials(state.agentName)) + '</span>' +
              '<span class="agent-chip-text"><span class="agent-chip-name" data-testid="agent-name-display">' + esc(state.agentName) + '</span><span class="agent-chip-sub">' + esc(countryLabel) + ' · ' + esc(tp('unit.leagues', state.leagues)) + '</span></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<main class="dash" data-testid="dashboard">' +
        '<section class="hero" aria-label="' + esc(t('hero.season', { n: state.season })) + '">' +
          '<div class="hero-top">' +
            '<div class="hero-cal">' +
              '<p class="hero-eyebrow"><span class="dot-live"></span> ' + esc(countryLabel) + ' · ' + esc(leagueNames) + '</p>' +
              '<h1 class="hero-title" data-testid="season-week">' + esc(t('hero.season', { n: state.season })) + ' <span class="sep">·</span> ' + esc(t('hero.week', { n: state.week })) + '</h1>' +
              '<div class="hero-status">' +
                '<span class="window-pill ' + (win.open ? 'is-open' : 'is-closed') + '" data-testid="window-status" data-open="' + win.open + '">' + icon(win.open ? 'unlock' : 'lock') + ' ' + esc(t(win.open ? 'window.pillOpen' : 'window.pillClosed')) + '</span>' +
                '<span class="hero-status-text" data-testid="window-detail">' + esc(win.open ? t('hero.windowOpenDetail', { windowId: win.window.id, detail: win.detail }) : win.detail) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="hero-actions">' +
              '<button type="button" class="btn btn-search" data-action="open-search" id="btn-player-search" data-testid="btn-player-search" aria-label="' + esc(t('search.title')) + '">' + icon('search') + '<span>' + esc(t('btn.search')) + '</span>' + (newcomers.length ? '<span class="badge" data-testid="search-badge">' + newcomers.length + '</span>' : '') + '</button>' +
              '<button type="button" class="btn btn-primary btn-next" data-action="next-week" data-testid="btn-next-week"><span class="btn-next-text"><span class="btn-next-label">' + esc(t('btn.next')) + '</span><span class="btn-next-sub">' + esc(nextWeekPreview()) + '</span></span>' + icon('chevrons-right') + '</button>' +
            '</div>' +
          '</div>' +
          renderTimeline() +
          '<div class="hero-stats">' +
            '<div class="stat"><span class="stat-label">' + icon('users') + ' ' + esc(t('stats.clients')) + '</span><strong class="stat-value" data-testid="client-count">' + clients.length + '<span class="stat-cap">/' + cap + '</span></strong></div>' +
            '<div class="stat stat-gold"><span class="stat-label">' + icon('banknote') + ' ' + esc(t('stats.commission')) + '</span><strong class="stat-value gold" data-testid="agent-money">' + fmtMoney(state.money) + '</strong></div>' +
            '<div class="stat"><span class="stat-label">' + icon('send') + ' ' + esc(t('stats.transfers')) + '</span><strong class="stat-value">' + state.transfersCompleted + '</strong></div>' +
            '<div class="stat"><span class="stat-label">' + icon('sparkles') + ' ' + esc(t('stats.newcomers')) + '</span><strong class="stat-value">' + newcomers.length + '</strong></div>' +
          '</div>' +
        '</section>' +
        '<div class="dash-grid">' +
          '<div class="dash-main">' +
            renderClientsCard(clients, cap) +
            renderUpgradesCard(upgrades) +
          '</div>' +
          '<div class="dash-side">' +
            renderAccessCard(leagues, access) +
            renderSearchCard(newcomers) +
            renderActivityCard() +
          '</div>' +
        '</div>' +
        '<footer class="dash-footer">' +
          '<span>' + esc(t('footer.tagline')) + '</span>' +
          '<button type="button" class="text-link" data-action="open-rules">' + icon('book') + ' ' + esc(t('footer.link')) + '</button>' +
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
      const tip = t('hero.week', { n: w }) + (win ? ' · ' + windowName(win) : '');
      ticks.push('<span class="' + cls + '" title="' + esc(tip) + '"></span>');
    }
    const labelWeeks = [1, Math.round(C.SEASON_WEEKS / 4), Math.round(C.SEASON_WEEKS / 2), Math.round(C.SEASON_WEEKS * 3 / 4), C.SEASON_WEEKS]
      .filter(function (w, i, arr) { return arr.indexOf(w) === i; });
    const labels = labelWeeks.map(function (w) { return '<span>' + esc(t('timeline.label', { n: w })) + '</span>'; }).join('');
    const legend = C.TRANSFER_WINDOWS.map(function (w) {
      return '<span class="legend-item"><span class="legend-swatch win-' + w.id + '"></span>' + esc(t('timeline.window', { window: windowName(w), start: w.startWeek, end: w.endWeek })) + '</span>';
    }).join('') + '<span class="legend-item"><span class="legend-swatch current"></span>' + esc(t('timeline.current')) + '</span>';
    return '<div class="timeline-wrap" aria-hidden="true">' +
      '<div class="timeline-track">' + ticks.join('') + '</div>' +
      '<div class="timeline-labels">' + labels + '</div>' +
      '<div class="timeline-legend">' + legend + '</div>' +
    '</div>';
  }

  function renderAccessCard(leagues, access) {
    const rows = leagues.map(function (league) {
      const open = access.unlockedTiers.indexOf(league.tier) !== -1;
      const stateText = open
        ? t('access.tierOpen', { tier: t('common.tier', { n: league.tier }) })
        : t('access.tierLocked', { n: league.tier, required: E.getTierUnlockRequirement(league.tier) || 0 });
      return '<li class="access-row ' + (open ? 'is-open' : 'is-locked') + '" data-testid="access-tier-' + league.tier + '" data-open="' + open + '">' +
        '<span class="access-dot">' + icon(open ? 'check' : 'lock') + '</span>' +
        '<span class="access-name">' + esc(leagueName(league)) + '</span>' +
        '<span class="access-state">' + esc(stateText) + '</span>' +
      '</li>';
    }).join('');
    let nextHtml;
    if (access.next) {
      const nextTierLabel = t('common.tier', { n: access.next.tier });
      const pct = Math.min(100, Math.round((state.transfersCompleted / Math.max(1, access.next.required)) * 100));
      nextHtml = '<div class="access-next" data-testid="access-next">' +
        '<p>' + icon('sparkles') + ' <span>' + esc(t('access.next', { tier: nextTierLabel, remaining: tp('unit.moreTransfers', access.next.remaining) })) + '</span></p>' +
        meter(pct, 'tier-good') +
      '</div>';
    } else {
      nextHtml = '<div class="access-next is-complete" data-testid="access-next"><p>' + icon('trophy') + ' <span>' + esc(t('access.all')) + '</span></p></div>';
    }
    return '<section class="card access-card" aria-labelledby="access-title">' +
      '<div class="card-head">' +
        '<div><div class="card-title-row"><h2 id="access-title">' + esc(t('access.title')) + '</h2></div></div>' +
        '<span class="head-icon">' + icon('trophy') + '</span>' +
      '</div>' +
      '<ul class="access-list">' + rows + '</ul>' +
      nextHtml +
    '</section>';
  }

  function renderClientsCard(clients, cap) {
    const full = clients.length >= cap;
    let body;
    if (!clients.length) {
      body = '<div class="empty-state" data-testid="empty-clients">' +
        '<div class="empty-art">' + icon('users') + '</div>' +
        '<h3>' + esc(t('clients.emptyTitle')) + '</h3>' +
        '<p>' + esc(t('clients.emptyText')) + '</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="open-search">' + icon('search') + ' ' + esc(t('clients.openSearch')) + '</button>' +
      '</div>';
    } else {
      body = '<div class="client-list" data-testid="client-list">' + clients.map(renderClientRow).join('') + '</div>';
    }
    return '<section class="card clients-card" aria-labelledby="clients-title">' +
      '<div class="card-head">' +
        '<div><div class="card-title-row"><h2 id="clients-title">' + esc(t('clients.title')) + '</h2><span class="count-pill' + (full ? ' is-full' : '') + '" data-testid="client-cap" title="' + esc(t('upgrades.office.effect', { cap: cap })) + '">' + clients.length + '/' + cap + '</span></div>' +
        '<p class="card-sub">' + esc(t('clients.sub')) + '</p></div>' +
        '<span class="head-icon">' + icon('briefcase') + '</span>' +
      '</div>' + body +
    '</section>';
  }

  function upgradePips(level, maxLevel) {
    let pips = '';
    for (let i = 1; i <= maxLevel; i++) pips += '<span' + (i <= level ? ' class="is-on"' : '') + '></span>';
    return '<span class="upgrade-pips" aria-hidden="true">' + pips + '</span>';
  }

  function renderUpgradeRow(track, info, iconName) {
    const prefix = 'upgrades.' + track + '.';
    let effect;
    let next;
    if (track === 'office') {
      effect = t('upgrades.office.effect', { cap: info.cap });
      next = info.maxed ? '' : t('upgrades.office.next', { cap: info.nextCap });
    } else {
      effect = t('upgrades.scouts.effect', { tier: info.tier, min: info.range.min, max: info.range.max });
      next = info.maxed ? '' : t('upgrades.scouts.next', { tier: info.nextTier, min: info.nextRange.min, max: info.nextRange.max });
    }

    let actionHtml;
    if (info.maxed) {
      actionHtml = '<button type="button" class="btn btn-done btn-sm" disabled data-testid="btn-upgrade-' + track + '">' + icon('check') + ' ' + esc(t('upgrades.maxed')) + '</button>' +
        '<span class="upgrade-max">' + esc(t('upgrades.complete')) + '</span>';
    } else {
      const canAfford = info.canAfford;
      const shortfall = Math.max(0, info.cost - state.money);
      actionHtml = '<button type="button" class="btn btn-secondary btn-sm" data-action="upgrade" data-track="' + track + '" data-testid="btn-upgrade-' + track + '"' +
        (canAfford ? '' : ' disabled aria-disabled="true"') + '>' + icon('arrow-up') + ' ' + esc(t('upgrades.upgrade')) + '</button>' +
        '<span class="upgrade-cost' + (canAfford ? '' : ' is-short') + '">' + fmtMoney(info.cost) + '</span>' +
        (canAfford ? '' : '<span class="upgrade-short">' + esc(t('upgrades.need', { amount: fmtMoney(shortfall) })) + '</span>');
    }

    return '<article class="upgrade-row" data-track="' + track + '" data-testid="upgrade-' + track + '" data-level="' + info.level + '">' +
      '<span class="upgrade-icon">' + icon(iconName) + '</span>' +
      '<div class="upgrade-main">' +
        '<div class="upgrade-title-line">' +
          '<strong class="upgrade-name">' + esc(t(prefix + 'name')) + '</strong>' +
          '<span class="level-pill">' + esc(t('upgrades.level', { level: info.level, max: info.maxLevel })) + '</span>' +
        '</div>' +
        '<p class="upgrade-desc">' + esc(t(prefix + 'desc')) + '</p>' +
        '<p class="upgrade-effect" data-testid="' + track + '-effect">' + esc(effect) + '</p>' +
        (next ? '<p class="upgrade-next" data-testid="' + track + '-next">' + esc(next) + '</p>' : '') +
        upgradePips(info.level, info.maxLevel) +
      '</div>' +
      '<div class="upgrade-action">' + actionHtml + '</div>' +
    '</article>';
  }

  function renderUpgradesCard(upgrades) {
    return '<section class="card upgrades-card" aria-labelledby="upgrades-title">' +
      '<div class="card-head">' +
        '<div><div class="card-title-row"><h2 id="upgrades-title">' + esc(t('upgrades.title')) + '</h2></div>' +
        '<p class="card-sub">' + esc(t('upgrades.sub')) + '</p></div>' +
        '<span class="head-icon">' + icon('trending-up') + '</span>' +
      '</div>' +
      '<div class="upgrade-list">' +
        renderUpgradeRow('office', upgrades.office, 'briefcase') +
        renderUpgradeRow('scouts', upgrades.scouts, 'search') +
      '</div>' +
    '</section>';
  }

  function renderClientRow(p) {
    const club = p.currentClubId ? state.clubs[p.currentClubId] : null;
    const elig = E.getMoveEligibility(state, p);
    let actionBtn;
    if (elig.allowed) {
      actionBtn = '<button type="button" class="btn btn-primary btn-sm" data-action="send-to-club" data-player-id="' + p.id + '" data-testid="btn-send-' + p.id + '">' + icon('send') + ' ' + esc(t('client.send')) + '</button>';
    } else if (elig.kind === 'moved') {
      actionBtn = '<button type="button" class="btn btn-done btn-sm" disabled data-testid="btn-send-' + p.id + '" title="' + esc(elig.reason) + '">' + icon('check') + ' ' + esc(t('client.moved')) + '</button>';
    } else {
      actionBtn = '<button type="button" class="btn btn-locked btn-sm" disabled data-testid="btn-send-' + p.id + '" title="' + esc(elig.reason) + '">' + icon('lock') + ' ' + esc(t('client.send')) + '</button>';
    }
    let note;
    if (elig.allowed) note = '<span class="client-action-note ok">' + icon('check') + ' ' + esc(t('client.eligible')) + '</span>';
    else if (elig.kind === 'moved') note = '<span class="client-action-note">' + icon('clock') + ' ' + esc(t('client.oneMove')) + '</span>';
    else note = '<span class="client-action-note">' + icon('lock') + ' ' + esc(t('client.windowClosed')) + '</span>';

    const clubLine = club
      ? '<span class="club-inline">' + clubBadge(club, 'xs') + '<span class="club-inline-name">' + esc(club.name) + '</span><span class="club-inline-league">' + esc(clubLeagueName(club)) + '</span></span>'
      : '<span class="fa-pill">' + esc(t('common.freeAgent')) + '</span>';
    const contractLine = club ? t('common.contractEnds', { n: p.contract.untilSeason }) : t('common.unattached');
    const meta = t('client.meta', {
      position: positionName(p),
      age: tp('unit.age', p.age),
      natCode: p.nationalityCode,
      natName: nationalityName(p),
    });

    return '<article class="client-row" data-testid="client-row-' + p.id + '">' +
      '<button type="button" class="client-info" data-action="open-client" data-player-id="' + p.id + '" aria-label="' + esc(t('client.viewAria', { name: p.name })) + '">' +
        ratingBadge(p.ability, 'md') +
        '<span class="client-main">' +
          '<span class="client-name-line"><span class="client-name">' + esc(p.name) + '</span>' + posPill(p) + '</span>' +
          '<span class="client-meta">' + esc(meta) + '</span>' +
          '<span class="client-club-line">' + clubLine + '</span>' +
        '</span>' +
        '<span class="client-numbers">' +
          '<span class="mini-stat"><span class="mini-stat-label">' + esc(t('common.value')) + '</span><span class="mini-stat-value">' + fmtMoney(p.marketValue) + '</span></span>' +
          '<span class="mini-stat"><span class="mini-stat-label">' + esc(t('common.wage')) + '</span><span class="mini-stat-value">' + fmtWage(p.wageDemand) + '</span></span>' +
          '<span class="mini-stat"><span class="mini-stat-label">' + esc(t('common.contract')) + '</span><span class="mini-stat-value small">' + esc(contractLine) + '</span></span>' +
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
          '<span class="search-mini-main"><span class="search-mini-name">' + esc(p.name) + '</span><span class="search-mini-meta">' + esc(positionName(p)) + ' · ' + esc(tp('unit.age', p.age)) + ' · ' + esc(p.nationalityCode) + '</span></span>' +
          '<span class="search-mini-right"><span>' + fmtMoney(p.marketValue) + '</span>' + icon('chevron-right') + '</span>' +
        '</button>';
      }).join('');
      return '<section class="card search-card" aria-labelledby="search-card-title">' +
        '<div class="card-head"><div><div class="card-title-row"><h2 id="search-card-title">' + esc(t('search.title')) + '</h2><span class="count-pill green">' + esc(t('search.newBadge', { n: newcomers.length })) + '</span></div>' +
        '<p class="card-sub">' + esc(t('search.sub')) + '</p></div><span class="head-icon">' + icon('search') + '</span></div>' +
        '<div class="search-mini-list">' + rows + '</div>' +
        '<div class="card-cta"><button type="button" class="btn btn-secondary btn-block" data-action="open-search" data-testid="btn-open-search-card">' + icon('search') + ' ' + esc(t('clients.openSearch')) + '</button></div>' +
      '</section>';
    }
    const nextLine = next
      ? '<p class="empty-search-sub">' + esc(t('search.nextLabel')) + ' <strong>' + esc(t('search.nextArrivals', {
        when: t('preview.base', { season: next.season, week: next.week }),
        window: windowName(next.window),
        inWhen: tp('unit.inWeeks', next.weeksAway),
      })) + '</strong></p>'
      : '';
    return '<section class="card search-card" aria-labelledby="search-card-title">' +
      '<div class="card-head"><div><div class="card-title-row"><h2 id="search-card-title">' + esc(t('search.title')) + '</h2><span class="count-pill">0</span></div></div><span class="head-icon">' + icon('user-plus') + '</span></div>' +
      '<div class="empty-search" data-testid="empty-newcomers-card">' +
        '<div class="empty-search-icon">' + icon('user-plus') + '</div>' +
        '<p class="empty-search-title">' + esc(t('search.emptyCard')) + '</p>' +
        nextLine +
      '</div>' +
      '<div class="card-cta"><button type="button" class="btn btn-ghost btn-block btn-sm" data-action="open-search">' + icon('search') + ' ' + esc(t('clients.openSearch')) + '</button></div>' +
    '</section>';
  }

  function renderActivityCard() {
    const items = state.log.slice(0, 14).map(function (entry) {
      const ic = LOG_ICONS[entry.type] || 'info';
      return '<li class="activity-item type-' + entry.type + '">' +
        '<span class="activity-dot">' + icon(ic) + '</span>' +
        '<div class="activity-body"><p class="activity-text">' + esc(E.logText(entry)) + '</p><span class="activity-time">' + esc(t('activity.time', { season: entry.season, week: entry.week })) + '</span></div>' +
      '</li>';
    }).join('');
    return '<section class="card activity-card" aria-labelledby="activity-title">' +
      '<div class="card-head"><div><div class="card-title-row"><h2 id="activity-title">' + esc(t('activity.title')) + '</h2></div>' +
      '<p class="card-sub">' + esc(t('activity.sub')) + '</p></div><span class="head-icon">' + icon('pulse') + '</span></div>' +
      '<ol class="activity-list" data-testid="activity-log">' + items + '</ol>' +
    '</section>';
  }

  // ---------------------------------------------------------------------------
  // Player Search drawer
  // ---------------------------------------------------------------------------
  function newcomerTeaser(p) {
    const gap = p.potential - p.ability;
    const key = gap >= 12 ? 'teaser.highCeiling' : gap >= 7 ? 'teaser.room' : p.age <= 22 ? 'teaser.prospect' : 'teaser.ready';
    return t('teaser.meta', { teaser: t(key), value: fmtMoney(p.marketValue) });
  }

  function renderNewcomerCard(p) {
    return '<button type="button" class="newcomer-card" data-action="open-newcomer" data-player-id="' + p.id + '" data-testid="newcomer-' + p.id + '">' +
      ratingBadge(p.ability, 'md') +
      '<span class="newcomer-main">' +
        '<span class="newcomer-name">' + esc(p.name) + '</span>' +
        '<span class="newcomer-meta">' + posPill(p) + ' ' + esc(tp('unit.age', p.age)) + ' · ' + esc(p.nationalityCode) + ' · <span class="fa-pill subtle">' + esc(t('common.freeAgent')) + '</span></span>' +
        '<span class="newcomer-teaser">' + esc(newcomerTeaser(p)) + '</span>' +
      '</span>' +
      '<span class="newcomer-cta">' + icon('chevron-right') + '</span>' +
    '</button>';
  }

  function renderDrawer() {
    if (!ui.drawer || !state) { drawerRoot.innerHTML = ''; return; }
    if (ui.drawer !== 'search') { drawerRoot.innerHTML = ''; return; }
    const newcomers = state.search.map(function (id) { return state.players[id]; }).filter(Boolean);
    const next = E.getNextWindowOpening(state);
    const cap = E.getClientCap(state);
    const rosterFull = state.clients.length >= cap;
    let body;
    if (newcomers.length) {
      const note = rosterFull
        ? '<p class="drawer-note is-warn" data-testid="drawer-roster-warn">' + icon('alert') + '<span>' + esc(t('drawer.rosterFull', { count: state.clients.length, cap: cap })) + '</span></p>'
        : '<p class="drawer-note">' + icon('info') + '<span>' + t('drawer.note') + '</span></p>';
      body = '<div class="newcomer-list" data-testid="newcomer-list">' + newcomers.map(renderNewcomerCard).join('') + '</div>' + note;
    } else {
      const nextLine = next
        ? '<p>' + esc(t('search.nextLabel')) + ' <strong>' + esc(t('preview.base', { season: next.season, week: next.week })) + '</strong><br>' + esc(windowName(next.window)) + ' · ' + esc(tp('unit.inWeeks', next.weeksAway)) + '</p>'
        : '';
      body = '<div class="empty-state drawer-empty" data-testid="empty-newcomers">' +
        '<div class="empty-art">' + icon('user-plus') + '</div>' +
        '<h3>' + esc(t('search.emptyCard')) + '</h3>' +
        nextLine +
        '<p class="empty-sub">' + esc(t('drawer.emptySub')) + '</p>' +
      '</div>';
    }
    const sub = newcomers.length ? tp('drawer.subtitle', newcomers.length) : t('drawer.subtitleEmpty');
    drawerRoot.innerHTML =
      '<div class="drawer-layer" data-testid="search-drawer">' +
        '<div class="scrim" data-action="close-drawer"></div>' +
        '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabindex="-1">' +
          '<header class="drawer-head">' +
            '<div><p class="eyebrow">' + esc(t('drawer.eyebrow')) + '</p><h2 id="drawer-title">' + esc(t('search.title')) + '</h2>' +
            '<p class="drawer-sub">' + esc(sub) + '</p>' +
            '<span class="roster-chip' + (rosterFull ? ' is-full' : '') + '" data-testid="drawer-roster">' + icon('users') + '<span>' + esc(t('drawer.roster', { count: state.clients.length, cap: cap })) + '</span></span></div>' +
            '<button type="button" class="icon-btn" data-action="close-drawer" aria-label="' + esc(t('drawer.closeAria')) + '">' + icon('x') + '</button>' +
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
    const abilityLabel = t(p.ability >= 80 ? 'player.ratingElite' : p.ability >= 70 ? 'player.ratingVeryGood' : p.ability >= 60 ? 'player.ratingSolid' : 'player.ratingDeveloping');
    const cap = E.getClientCap(state);
    const rosterFull = isNewcomer && state.clients.length >= cap;

    let footer;
    let statusStrip = '';
    if (isNewcomer && rosterFull) {
      statusStrip = '<div class="status-strip warn" data-testid="player-roster-status">' +
        '<span class="status-icon">' + icon('alert') + '</span>' +
        '<div><strong>' + esc(t('player.rosterFullTitle')) + '</strong><span>' + esc(t('player.rosterFullText', { count: state.clients.length, cap: cap })) + '</span></div>' +
      '</div>';
      footer = '<div class="modal-foot split">' +
        '<p class="foot-note warn">' + icon('lock') + '<span>' + esc(t('player.footRosterFull', { player: p.name, cap: cap })) + '</span></p>' +
        '<div class="foot-actions">' +
          '<button type="button" class="btn btn-ghost" data-action="skip-player" data-player-id="' + p.id + '" data-testid="btn-skip-player" data-autofocus>' + icon('x') + ' ' + esc(t('common.skip')) + '</button>' +
          '<button type="button" class="btn btn-locked" disabled data-testid="btn-sign-player" title="' + esc(t('reason.rosterFull', { count: state.clients.length, cap: cap })) + '">' + icon('lock') + ' ' + esc(t('player.rosterFullBtn')) + '</button>' +
        '</div></div>';
    } else if (isNewcomer) {
      footer = '<div class="modal-foot split">' +
        '<p class="foot-note">' + icon('info') + '<span>' + esc(t('player.footSignNote', { player: p.name })) + '</span></p>' +
        '<div class="foot-actions">' +
          '<button type="button" class="btn btn-ghost" data-action="skip-player" data-player-id="' + p.id + '" data-testid="btn-skip-player">' + icon('x') + ' ' + esc(t('common.skip')) + '</button>' +
          '<button type="button" class="btn btn-primary" data-action="sign-player" data-player-id="' + p.id + '" data-testid="btn-sign-player" data-autofocus>' + icon('user-plus') + ' ' + esc(t('player.sign')) + '</button>' +
        '</div></div>';
    } else {
      const lastMove = p.history.length ? p.history[p.history.length - 1] : null;
      let title, detail, tone;
      if (elig.allowed) {
        tone = 'ok';
        title = t('player.statusEligible');
        detail = p.currentClubId
          ? t('player.statusEligibleClub', { player: p.name, club: state.clubs[p.currentClubId].name })
          : t('player.statusEligibleFree');
      } else if (elig.kind === 'moved') {
        tone = 'neutral';
        title = t('player.statusMoved');
        detail = (lastMove ? t('player.statusMovedLast', { player: p.name, club: lastMove.toClubName, season: lastMove.season, week: lastMove.week }) : '') + t('player.statusMovedRule');
      } else {
        tone = 'neutral';
        title = t('player.statusLocked');
        detail = elig.reason;
      }
      const statusIcon = tone === 'ok' ? 'check-circle' : elig.kind === 'moved' ? 'clock' : 'lock';
      statusStrip = '<div class="status-strip ' + tone + '" data-testid="player-transfer-status">' +
        '<span class="status-icon">' + icon(statusIcon) + '</span>' +
        '<div><strong>' + esc(title) + '</strong><span>' + esc(detail) + '</span></div>' +
      '</div>';
      const actionBtn = elig.allowed
        ? '<button type="button" class="btn btn-primary" data-action="send-to-club-modal" data-player-id="' + p.id + '" data-testid="btn-modal-send" data-autofocus>' + icon('send') + ' ' + esc(t('client.send')) + '</button>'
        : '<button type="button" class="btn btn-locked" disabled data-testid="btn-modal-send" title="' + esc(elig.reason) + '">' + icon('lock') + ' ' + esc(t('client.send')) + '</button>';
      footer = '<div class="modal-foot split">' +
        '<p class="foot-note">' + icon(elig.allowed ? 'check-circle' : 'info') + '<span>' + esc(elig.allowed ? t('player.footAllowed', { player: p.name }) : elig.reason) + '</span></p>' +
        '<div class="foot-actions">' +
          '<button type="button" class="btn btn-ghost" data-action="close-modal" data-testid="btn-close-player">' + esc(t('common.close')) + '</button>' +
          actionBtn +
        '</div></div>';
    }

    const clubFact = club
      ? '<span class="fact-club">' + clubBadge(club, 'xs') + ' ' + esc(club.name) + ' <em>' + esc(clubLeagueName(club)) + '</em></span>'
      : '<span class="fa-pill">' + esc(t('common.freeAgent')) + '</span>';
    const contractFact = club
      ? t('player.contractUntil', { season: p.contract.untilSeason, wage: fmtWage(p.contract.wage) })
      : t('player.freeUnattached');
    const eyebrow = isNewcomer
      ? t('player.eyebrowNewcomer')
      : t('player.eyebrowClient', { where: club ? clubLeagueName(club) : t('common.freeAgent') });

    const body =
      '<div class="player-hero-top">' +
        '<div class="player-id">' +
          ratingBadge(p.ability, 'xl') +
          '<div class="player-id-text">' +
            '<p class="eyebrow">' + esc(eyebrow) + '</p>' +
            '<h2 id="modal-title" data-testid="player-modal-name">' + esc(p.name) + '</h2>' +
            '<div class="player-meta">' +
              '<span class="pos-label">' + posPill(p) + ' ' + esc(positionName(p)) + '</span>' +
              '<span class="meta-dot">' + esc(tp('unit.age', p.age)) + '</span>' +
              '<span class="meta-dot"><span class="nat-code">' + esc(p.nationalityCode) + '</span> ' + esc(nationalityName(p)) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="player-facts">' +
        '<div class="fact"><span class="fact-label">' + esc(t('player.currentClub')) + '</span><span class="fact-value">' + clubFact + '</span></div>' +
        '<div class="fact"><span class="fact-label">' + esc(t('player.contractStatus')) + '</span><span class="fact-value" data-testid="player-contract">' + esc(contractFact) + '</span></div>' +
      '</div>' +
      '<div class="stat-grid">' +
        '<div class="stat-tile"><span class="stat-tile-label">' + esc(t('player.ability')) + ' <em>' + esc(abilityLabel) + '</em></span><span class="stat-tile-value">' + p.ability + '</span>' + meter(p.ability, 'tier-' + (p.ability >= 78 ? 'elite' : p.ability >= 68 ? 'great' : p.ability >= 58 ? 'good' : 'base')) + '</div>' +
        '<div class="stat-tile"><span class="stat-tile-label">' + esc(t('player.potential')) + '</span><span class="stat-tile-value">' + p.potential + '</span>' + meter(p.potential, 'tier-great') + '<span class="stat-tile-sub">' + esc(gap > 0 ? t('player.growthRoom', { gap: gap }) : t('player.atCeiling')) + '</span></div>' +
        '<div class="stat-tile"><span class="stat-tile-label">' + esc(t('player.fitness')) + '</span><span class="stat-tile-value">' + p.fitness + '<small>/100</small></span>' + meter(p.fitness, 'tier-good') + '<span class="stat-tile-sub">' + esc(p.fitness >= 96 ? t('player.matchSharp') : p.fitness >= 90 ? t('player.goodCondition') : t('player.building')) + '</span></div>' +
        '<div class="stat-tile"><span class="stat-tile-label">' + esc(t('player.marketValue')) + '</span><span class="stat-tile-value">' + fmtMoney(p.marketValue) + '</span><span class="stat-tile-sub">' + esc(t('player.marketValueSub')) + '</span></div>' +
        '<div class="stat-tile"><span class="stat-tile-label">' + esc(t('player.wageDemand')) + '</span><span class="stat-tile-value">' + fmtMoney(p.wageDemand) + '<small>' + esc(t('common.perWeek')) + '</small></span><span class="stat-tile-sub">' + esc(t('player.wageAskSub')) + '</span></div>' +
        '<div class="stat-tile gold"><span class="stat-tile-label">' + esc(t('player.askingFee')) + '</span><span class="stat-tile-value">' + fmtMoney(fee) + '</span><span class="stat-tile-sub">' + esc(club ? t('player.askFeeClub') : t('player.askFeeFree')) + '</span></div>' +
      '</div>' +
      '<div class="scout-box">' +
        '<div class="scout-head">' + icon('clipboard') + ' ' + esc(t('player.scoutHead')) + '</div>' +
        '<p data-testid="player-scouting">' + esc(playerScouting(p)) + '</p>' +
      '</div>' +
      statusStrip;

    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card player-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="player" data-testid="player-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="' + esc(t('player.closeAria')) + '">' + icon('x') + '</button>' +
        '<div class="modal-body">' + body + '</div>' +
        footer +
      '</div>' +
    '</div>';
  }

  function renderClubRow(club, p, fee, wage, rejection, isCurrent) {
    const need = E.getSquadNeed(club, p.group);
    const room = E.getWageRoom(club);
    const needTone = need.level === 'High' ? 'need-high' : need.level === 'Medium' ? 'need-med' : 'need-low';
    const warnings = [];
    if (club.squadSize >= C.SQUAD.MAX_SIZE) warnings.push(t('nego.warnSquad'));
    if (fee > club.transferBudget) warnings.push(t('nego.warnFee'));
    if (wage > room) warnings.push(t('nego.warnWage'));
    const rejected = !!rejection;

    let actionHtml;
    if (isCurrent) actionHtml = '<span class="club-status-tag">' + esc(t('nego.currentClub')) + '</span>';
    else if (rejected) actionHtml = '<button type="button" class="btn btn-rejected btn-sm" disabled data-testid="btn-propose-' + club.id + '">' + icon('x') + ' ' + esc(t('nego.rejected')) + '</button>';
    else actionHtml = '<button type="button" class="btn btn-primary btn-sm" data-action="propose-move" data-club-id="' + club.id + '" data-testid="btn-propose-' + club.id + '">' + icon('send') + ' ' + esc(t('nego.propose')) + '</button>';

    const needText = t('nego.need', {
      level: t('need.' + need.level.toLowerCase()),
      count: need.count,
      group: tp('group.' + p.group, need.count),
      target: need.target,
    });

    return '<article class="club-row' + (rejected ? ' is-rejected' : '') + (isCurrent ? ' is-current' : '') + '" data-testid="club-row-' + club.id + '">' +
      '<div class="club-row-top">' +
        '<div class="club-row-main">' +
          clubBadge(club, 'md') +
          '<div class="club-row-title">' +
            '<strong class="club-name">' + esc(club.name) + '</strong>' +
            '<div class="club-row-tags">' +
              '<span class="prestige-tag">' + icon('star') + ' ' + esc(t('nego.prestige', { n: club.prestige })) + '</span>' +
              '<span class="need-tag ' + needTone + '">' + esc(needText) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="club-row-stats">' +
          '<span class="club-stat"><span class="club-stat-label">' + esc(t('nego.budget')) + '</span><span class="club-stat-value' + (fee > club.transferBudget ? ' neg' : '') + '">' + fmtMoney(club.transferBudget) + '</span></span>' +
          '<span class="club-stat"><span class="club-stat-label">' + esc(t('nego.wageRoom')) + '</span><span class="club-stat-value' + (wage > room ? ' neg' : '') + '">' + fmtMoney(room) + '<small>' + esc(t('common.perWeek')) + '</small></span></span>' +
          '<span class="club-stat"><span class="club-stat-label">' + esc(t('nego.squad')) + '</span><span class="club-stat-value' + (club.squadSize >= C.SQUAD.MAX_SIZE ? ' neg' : '') + '">' + club.squadSize + '/' + C.SQUAD.MAX_SIZE + '</span></span>' +
        '</div>' +
        '<div class="club-row-action">' + actionHtml + '</div>' +
      '</div>' +
      (warnings.length && !rejected ? '<div class="club-warnings">' + warnings.map(function (w) { return '<span class="warn-chip">' + icon('alert') + ' ' + esc(w) + '</span>'; }).join('') + '</div>' : '') +
      (rejected ? '<div class="club-reject-reason">' + icon('x-circle') + '<div><strong>' + esc(t('nego.talksEnded')) + '</strong><span>' + esc(rejectionText(rejection)) + '</span></div></div>' : '') +
    '</article>';
  }

  function negotiationModalHTML(modal) {
    const p = state.players[modal.playerId];
    if (!p) return '';
    const result = modal.result;

    if (result && result.accepted) {
      const club = state.clubs[result.toClubId];
      const unlockedNote = result.unlockedTiers && result.unlockedTiers.length
        ? '<div class="success-unlock" data-testid="transfer-unlock">' + icon('unlock') + '<span>' + esc(t('success.unlocked', { tier: unlockTiersLabel(result.unlockedTiers) })) + '</span></div>'
        : '';
      return '<div class="modal-layer" data-testid="modal-layer">' +
        '<div class="scrim" data-action="close-modal"></div>' +
        '<div class="modal-card success-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="negotiation" data-testid="negotiation-modal">' +
          '<div class="modal-body success-body" data-testid="transfer-success">' +
            '<div class="success-burst">' + icon('check') + '</div>' +
            '<p class="eyebrow">' + esc(t('success.eyebrow')) + '</p>' +
            '<h2 id="modal-title">' + esc(t('success.title')) + '</h2>' +
            '<p class="success-lead">' + clubBadge(club, 'md') + '<span>' + t('success.lead', { player: esc(result.playerName), club: esc(result.toClubName) }) + '</span></p>' +
            '<div class="success-grid">' +
              '<div><span>' + esc(t(result.fromClubId ? 'success.fee' : 'success.signingFee')) + '</span><strong>' + fmtMoney(result.fee) + '</strong></div>' +
              '<div><span>' + esc(t('success.wage')) + '</span><strong>' + fmtWage(result.wage) + '</strong></div>' +
              '<div class="highlight"><span>' + esc(t('success.commission', { rate: Math.round(C.MONEY.COMMISSION_RATE * 100) })) + '</span><strong data-testid="transfer-commission">+' + fmtMoney(result.commission) + '</strong></div>' +
              '<div><span>' + esc(t('success.contract')) + '</span><strong>' + esc(t('success.contractValue', { season: result.contractUntil })) + '</strong></div>' +
            '</div>' +
            unlockedNote +
            '<p class="success-note">' + icon('info') + '<span>' + esc(t(result.fromClubId ? 'success.noteFrom' : 'success.noteFree', {
              player: result.playerName,
              from: result.fromClubName || '',
              to: result.toClubName,
            })) + '</span></p>' +
            '<button type="button" class="btn btn-primary btn-lg btn-block" data-action="close-modal" data-testid="btn-transfer-done" data-autofocus>' + esc(t('success.done')) + '</button>' +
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
      const bannerSub = p.currentClubId
        ? t('nego.bannerStays', { player: p.name, club: state.clubs[p.currentClubId].name })
        : t('nego.bannerFree', { player: p.name });
      banner = '<div class="neg-banner rejected" role="alert" data-testid="negotiation-result">' +
        '<span class="banner-icon">' + icon('x-circle') + '</span>' +
        '<div><strong>' + esc(t('nego.bannerTitle', { club: modal.banner.clubName })) + '</strong>' +
        '<p data-testid="rejection-reason">' + esc(modal.banner.reason) + '</p>' +
        '<span class="banner-sub">' + esc(bannerSub) + '</span></div>' +
      '</div>';
    }

    const orderedLeagues = leagues.slice().sort(function (a, b) {
      const ua = E.isTierUnlocked(state, a.tier) ? 0 : 1;
      const ub = E.isTierUnlocked(state, b.tier) ? 0 : 1;
      if (ua !== ub) return ua - ub;
      return a.tier - b.tier;
    });

    const groups = orderedLeagues.map(function (league) {
      const groupHead = '<div class="club-group-head"><span class="tier-tag">' + esc(t('common.tier', { n: league.tier })) + '</span><h3>' + esc(leagueName(league)) + '</h3><span class="group-count">' + esc(tp('unit.clubs', league.clubs.length)) + '</span></div>';
      if (!E.isTierUnlocked(state, league.tier)) {
        const required = E.getTierUnlockRequirement(league.tier) || 0;
        return '<div class="club-group is-locked" data-testid="locked-league-' + league.id + '">' + groupHead +
          '<div class="locked-league-panel">' +
            '<span class="locked-league-icon">' + icon('lock') + '</span>' +
            '<div><strong>' + esc(t('nego.lockedTitle')) + '</strong><p>' + esc(t('nego.lockedText', { required: required, count: required, remaining: Math.max(0, required - state.transfersCompleted) })) + '</p></div>' +
          '</div>' +
        '</div>';
      }
      return '<div class="club-group">' + groupHead +
        '<div class="club-list">' + league.clubs.map(function (club) {
          return renderClubRow(club, p, fee, wage, rejectedFor[club.id], club.id === p.currentClubId);
        }).join('') + '</div>' +
      '</div>';
    }).join('');

    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card negotiation-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="negotiation" data-testid="negotiation-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="' + esc(t('nego.closeAria')) + '">' + icon('x') + '</button>' +
        '<div class="modal-body">' +
          '<p class="eyebrow">' + esc(t('client.send')) + '</p>' +
          '<h2 id="modal-title">' + esc(t('nego.title')) + '</h2>' +
          '<p class="neg-sub">' + esc(t('nego.sub', { player: p.name })) + '</p>' +
          '<div class="neg-player">' +
            ratingBadge(p.ability, 'md') +
            '<div class="neg-player-main"><strong>' + esc(p.name) + '</strong><span>' + esc(positionName(p)) + ' · ' + esc(tp('unit.age', p.age)) + ' · ' + esc(nationalityName(p)) + ' · ' + esc(p.currentClubId ? state.clubs[p.currentClubId].name : t('common.freeAgent')) + '</span></div>' +
            '<div class="neg-terms">' +
              '<div><span>' + esc(t('nego.askingFee')) + '</span><strong>' + fmtMoney(fee) + '</strong></div>' +
              '<div><span>' + esc(t('nego.wageDemand')) + '</span><strong>' + fmtWage(wage) + '</strong></div>' +
              '<div><span>' + esc(t('nego.yourCommission')) + '</span><strong class="gold">' + fmtMoney(commission) + '</strong></div>' +
            '</div>' +
          '</div>' +
          banner +
          '<div class="rules-chip">' + icon('info') + '<span><strong>' + esc(t('nego.rulesStrong')) + '</strong> ' + esc(t('nego.rulesText')) + '</span></div>' +
          groups +
        '</div>' +
        '<div class="modal-foot">' +
          '<p class="foot-note">' + icon(win.open ? 'check-circle' : 'lock') + '<span>' + esc(win.open ? t('nego.footOpen', { window: windowName(win.window), detail: win.detail }) : t('nego.footClosed')) + '</span></p>' +
          '<button type="button" class="btn btn-dark" data-action="close-modal">' + esc(t('common.close')) + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function unlockedTiersRuleText() {
    const unlocks = C.AGENT.TIER_UNLOCKS.slice().sort(function (a, b) { return a.transfers - b.transfers; });
    return unlocks.map(function (u) {
      return t('common.tier', { n: u.tier }) + ' (' + tp('unit.transfers', u.transfers) + ')';
    }).join(', ');
  }

  function rulesModalHTML() {
    const wins = C.TRANSFER_WINDOWS.map(function (w) {
      return '<li>' + esc(t('rules.windowItem', { window: windowName(w), start: w.startWeek, end: w.endWeek })) + '</li>';
    }).join('');
    const rules = [
      { title: t('rules.1.title'), text: t('rules.1.text') },
      { title: t('rules.2.title'), text: t('rules.2.text', { count: C.NEWCOMERS_PER_WINDOW }) },
      { title: t('rules.3.title'), text: t('rules.3.text') },
      { title: t('rules.4.title'), text: t('rules.4.text') },
      { title: t('rules.5.title'), text: t('rules.5.text') },
      { title: t('rules.6.title'), text: t('rules.6.text') },
      { title: t('rules.7.title'), text: t('rules.7.text') },
      { title: t('rules.8.title'), text: t('rules.8.text', { tiers: unlockedTiersRuleText() }) },
      { title: t('rules.9.title'), text: t('rules.9.text', {
        rate: Math.round(C.MONEY.COMMISSION_RATE * 100),
        free: Math.round(C.MONEY.FREE_AGENT_FEE_FACTOR * 100),
      }) },
      { title: t('rules.10.title'), text: t('rules.10.text', {
        officeStart: C.UPGRADES.OFFICE.START_CLIENTS,
      }) },
    ].map(function (r, i) {
      return '<li><span class="rule-num">' + (i + 1) + '</span><div><strong>' + esc(r.title) + '</strong><p>' + esc(r.text) + '</p></div></li>';
    }).join('');
    const foot = t('rules.foot', {
      weeks: C.SEASON_WEEKS,
      last: C.SEASON_WEEKS,
      start: C.START_WEEK,
      window: windowName(C.TRANSFER_WINDOWS[0]),
    });

    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card rules-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="rules" data-testid="rules-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="' + esc(t('rules.closeAria')) + '">' + icon('x') + '</button>' +
        '<div class="modal-body">' +
          '<p class="eyebrow">' + esc(t('rules.eyebrow')) + '</p>' +
          '<h2 id="modal-title">' + esc(t('rules.title')) + '</h2>' +
          '<p class="rules-lead">' + esc(t('rules.lead')) + '</p>' +
          '<ol class="rules-list">' + rules + '</ol>' +
          '<div class="rules-windows"><strong>' + esc(t('rules.windowsTitle', { weeks: C.SEASON_WEEKS })) + '</strong><ul>' + wins + '</ul><p>' + esc(t('rules.windowsNote')) + '</p></div>' +
        '</div>' +
        '<div class="modal-foot"><p class="foot-note">' + icon('info') + '<span>' + esc(foot) + '</span></p><button type="button" class="btn btn-primary" data-action="close-modal" data-autofocus>' + esc(t('rules.gotIt')) + '</button></div>' +
      '</div>' +
    '</div>';
  }

  function newCareerModalHTML() {
    return '<div class="modal-layer" data-testid="modal-layer">' +
      '<div class="scrim" data-action="close-modal"></div>' +
      '<div class="modal-card confirm-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1" data-modal-type="new-career" data-testid="new-career-modal">' +
        '<button type="button" class="icon-btn modal-x" data-action="close-modal" aria-label="' + esc(t('confirm.closeAria')) + '">' + icon('x') + '</button>' +
        '<div class="modal-body confirm-body">' +
          '<div class="confirm-art">' + icon('refresh') + '</div>' +
          '<h2 id="modal-title">' + esc(t('confirm.title')) + '</h2>' +
          '<p>' + esc(t('confirm.body')) + '</p>' +
        '</div>' +
        '<div class="modal-foot confirm-foot">' +
          '<button type="button" class="btn btn-dark" data-action="close-modal">' + esc(t('common.cancel')) + '</button>' +
          '<button type="button" class="btn btn-danger" data-action="confirm-new-career" data-testid="confirm-new-career" data-autofocus>' + esc(t('confirm.start')) + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderModal() {
    if (!ui.modal || (!state && ui.modal.type !== 'rules')) {
      modalRoot.innerHTML = '';
      ui.modalKey = null;
      return;
    }
    let html = '';
    let key = '';
    const modal = ui.modal;
    const langKey = I18N.getLang();
    if (modal.type === 'player') {
      key = 'player:' + modal.playerId + ':' + modal.source + ':' + langKey;
      html = playerModalHTML(modal);
    } else if (modal.type === 'negotiation') {
      key = 'negotiation:' + modal.playerId + (modal.result && modal.result.accepted ? ':success' : '') + ':' + langKey;
      html = negotiationModalHTML(modal);
    } else if (modal.type === 'rules') {
      key = 'rules:' + langKey;
      html = rulesModalHTML();
    } else if (modal.type === 'new-career') {
      key = 'new-career:' + langKey;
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

  function clearToast() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    ui.toast = null;
  }

  function openModal(modal, returnFocus) {
    if (!ui.modal) ui.returnFocus = returnFocus || null;
    ui.modal = modal;
    clearToast();
    render();
  }

  function closeModal() {
    const rf = ui.returnFocus;
    const pending = ui.modal && ui.modal.pendingToast;
    ui.modal = null;
    ui.modalKey = null;
    ui.returnFocus = null;
    render();
    if (pending) showToast(t(pending.key, pending.params), pending.kind);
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
    clearToast();
    render();
  }

  function openNegotiation(playerId) {
    ui.modal = { type: 'negotiation', playerId: playerId, result: null, banner: null };
    clearToast();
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
      ui.setup.error = 'setup.agentError';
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
    showToast(t('toast.welcome', { name: state.agentName, agents: tp('unit.newcomers', C.NEWCOMERS_PER_WINDOW) }), 'success');
  }

  function handleAction(action, el) {
    if (!action) return;

    if (action === 'open-rules') {
      const returnFocus = el.closest('.topbar') ? { elementId: 'btn-rules' } : (el.id ? { elementId: el.id } : null);
      openModal({ type: 'rules' }, returnFocus);
      return;
    }
    if (action === 'toggle-language') {
      I18N.toggle();
      clearToast();
      render();
      const btn = document.querySelector('[data-testid="lang-switch"]');
      if (btn) btn.focus({ preventScroll: true });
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
    if (action === 'upgrade') {
      const track = el.getAttribute('data-track');
      const res = E.upgradeAgency(state, track);
      if (!res.ok) { showToast(res.reason || t('reason.upgradeInvalid'), 'info'); return; }
      E.saveState(state);
      render();
      if (res.track === 'office') {
        showToast(t('toast.upgradedOffice', { level: res.level, cap: res.clientCap }), 'success');
      } else {
        showToast(t('toast.upgradedScouts', {
          level: res.level,
          tier: res.recommendedTier,
          min: res.abilityRange.min,
          max: res.abilityRange.max,
        }), 'success');
      }
      const btn = document.querySelector('[data-action="upgrade"][data-track="' + track + '"]');
      if (btn && !btn.disabled) btn.focus({ preventScroll: true });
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
      if (!res.ok) { showToast(res.reason || t('toast.unavailable'), 'info'); return; }
      ui.modal = null;
      ui.modalKey = null;
      ui.returnFocus = null;
      E.saveState(state);
      render();
      focusAfterSearchChange();
      showToast(t('toast.signed', { player: res.player.name }), 'success');
      return;
    }
    if (action === 'skip-player') {
      const id = el.getAttribute('data-player-id');
      const res = E.skipNewcomer(state, id);
      if (!res.ok) { showToast(res.reason || t('toast.unavailable'), 'info'); return; }
      ui.modal = null;
      ui.modalKey = null;
      ui.returnFocus = null;
      E.saveState(state);
      render();
      focusAfterSearchChange();
      showToast(t('toast.skipped', { player: res.player.name }), 'info');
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
        const commission = fmtMoney(res.commission);
        ui.modal.result = res;
        ui.modal.banner = null;
        // The success modal reports the deal; the toast confirms it once dismissed.
        ui.modal.pendingToast = (res.unlockedTiers && res.unlockedTiers.length)
          ? { key: 'toast.transferUnlock', params: { commission: commission, tier: unlockTiersLabel(res.unlockedTiers) }, kind: 'success' }
          : { key: 'toast.transfer', params: { commission: commission }, kind: 'success' };
        E.saveState(state);
        render();
      } else {
        ui.modal.banner = {
          type: 'rejected',
          clubId: res.clubId || clubId,
          clubName: res.clubName || '',
          reason: res.reason || t('reason.unavailable'),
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
        showToast(t('toast.arrivals', { count: tp('unit.newcomers', events.arrivals.length) }), 'success');
      } else if (events.newSeason) {
        showToast(t('toast.season', { season: state.season }), 'info');
      } else if (events.windowOpened) {
        showToast(t('toast.windowOpen', { window: windowName(events.windowOpened) }), 'info');
      } else if (events.windowClosed) {
        showToast(t('toast.windowClosed', { window: windowName(events.windowClosed) }), 'info');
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
