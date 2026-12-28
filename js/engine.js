/*
 * TOUCHLINE — game engine.
 * Pure local-state logic. Every rule value comes from TL.CONFIG.
 * Attached to window.TL.Engine so both the browser app and Node tests can use it.
 */
(function () {
  'use strict';

  const C = TL.CONFIG;
  const D = TL.DATA;

  // ---------------------------------------------------------------------------
  // Helpers & deterministic randomness
  // ---------------------------------------------------------------------------
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function roundTo(v, step) { return Math.round(v / step) * step; }
  function sum(arr) { return arr.reduce((a, b) => a + b, 0); }

  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }

  // Stateless random factor in [0, 1) derived from the game seed + context.
  function unitRandom() {
    return hash32(Array.prototype.join.call(arguments, '|')) / 4294967296;
  }

  // Stateful random stream (mulberry32 step) used only while generating content.
  function nextRandom(state) {
    state.rngState = (state.rngState + 0x6d2b79f5) >>> 0;
    let t = state.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function randInt(state, min, max) {
    return min + Math.floor(nextRandom(state) * (max - min + 1));
  }

  function pickOne(state, arr) {
    return arr[Math.min(arr.length - 1, Math.floor(nextRandom(state) * arr.length))];
  }

  function pickWeighted(state, items, weightFn) {
    let total = 0;
    for (let i = 0; i < items.length; i++) total += weightFn(items[i]);
    let roll = nextRandom(state) * total;
    for (let i = 0; i < items.length; i++) {
      roll -= weightFn(items[i]);
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  // ---------------------------------------------------------------------------
  // Presentation helpers shared with the UI
  // ---------------------------------------------------------------------------
  function trimNumber(x) {
    if (x >= 100) return Math.round(x).toString();
    if (x >= 10) return x.toFixed(1).replace(/\.0$/, '');
    return x.toFixed(2).replace(/\.?0+$/, '');
  }

  function formatMoney(value) {
    const n = Math.round(Number(value) || 0);
    const sign = n < 0 ? '-' : '';
    const a = Math.abs(n);
    if (a >= 1e9) return sign + '$' + trimNumber(a / 1e9) + 'B';
    if (a >= 1e6) return sign + '$' + trimNumber(a / 1e6) + 'M';
    if (a >= 1e3) return sign + '$' + trimNumber(a / 1e3) + 'K';
    return sign + '$' + a;
  }

  function formatWage(value) {
    return formatMoney(value) + '/wk';
  }

  // ---------------------------------------------------------------------------
  // Calendar & windows
  // ---------------------------------------------------------------------------
  function windowForWeek(week) {
    for (let i = 0; i < C.TRANSFER_WINDOWS.length; i++) {
      const w = C.TRANSFER_WINDOWS[i];
      if (week >= w.startWeek && week <= w.endWeek) return w;
    }
    return null;
  }

  function windowStartingAt(week) {
    for (let i = 0; i < C.TRANSFER_WINDOWS.length; i++) {
      if (C.TRANSFER_WINDOWS[i].startWeek === week) return C.TRANSFER_WINDOWS[i];
    }
    return null;
  }

  function currentWindow(state) {
    return windowForWeek(state.week);
  }

  function windowKey(state, window) {
    return window ? 'S' + state.season + '-' + window.id : null;
  }

  function currentWindowKey(state) {
    return windowKey(state, currentWindow(state));
  }

  function getNextWindowOpening(state) {
    let best = null;
    for (let i = 0; i < C.TRANSFER_WINDOWS.length; i++) {
      const w = C.TRANSFER_WINDOWS[i];
      if (w.startWeek > state.week) {
        const diff = w.startWeek - state.week;
        if (!best || diff < best.weeksAway) {
          best = { season: state.season, week: w.startWeek, window: w, weeksAway: diff };
        }
      }
    }
    const earliest = C.TRANSFER_WINDOWS.slice().sort(function (a, b) { return a.startWeek - b.startWeek; })[0];
    if (earliest) {
      const nextSeasonWeeks = (C.SEASON_WEEKS - state.week) + earliest.startWeek;
      if (!best || nextSeasonWeeks < best.weeksAway) {
        best = { season: state.season + 1, week: earliest.startWeek, window: earliest, weeksAway: nextSeasonWeeks };
      }
    }
    return best;
  }

  function getWindowInfo(state) {
    const window = currentWindow(state);
    if (window) {
      const weeksLeft = window.endWeek - state.week;
      const detail = weeksLeft <= 0
        ? 'Closes after this week (Week ' + window.endWeek + ')'
        : 'Closes after Week ' + window.endWeek + ' · ' + weeksLeft + ' week' + (weeksLeft === 1 ? '' : 's') + ' left';
      return { open: true, window: window, label: window.name + ' open', detail: detail, next: getNextWindowOpening(state) };
    }
    const next = getNextWindowOpening(state);
    const detail = next
      ? 'Opens Season ' + next.season + ' · Week ' + next.week + ' (' + next.window.name + ', in ' + next.weeksAway + ' week' + (next.weeksAway === 1 ? '' : 's') + ')'
      : 'Opens at the start of next season';
    return { open: false, window: null, label: 'Window closed', detail: detail, next: next };
  }

  // ---------------------------------------------------------------------------
  // World building
  // ---------------------------------------------------------------------------
  function getCountry(state) {
    return D.COUNTRIES.find(function (c) { return c.id === state.countryId; }) || D.COUNTRIES[0];
  }

  function getLeagues(state) {
    const country = getCountry(state);
    const result = [];
    for (let li = 0; li < Math.min(state.leagues, country.leagues.length); li++) {
      const league = country.leagues[li];
      const id = country.id + '-l' + (li + 1);
      const clubs = [];
      for (let ci = 0; ci < league.clubs.length; ci++) {
        const club = state.clubs[id + '-c' + (ci + 1)];
        if (club) clubs.push(club);
      }
      result.push({ id: id, name: league.name, shortName: league.shortName || league.name, tier: league.tier || li + 1, clubs: clubs });
    }
    return result;
  }

  function buildClubs(state, country) {
    const groups = Object.keys(C.SQUAD.BASE_TARGETS);
    const leagues = country.leagues.slice(0, C.LEAGUES_COUNT);
    let colorCursor = 0;
    for (let li = 0; li < leagues.length; li++) {
      const league = leagues[li];
      const tier = league.tier || li + 1;
      const leagueId = country.id + '-l' + (li + 1);
      state.leagueIds.push(leagueId);
      const prestigeTable = C.CLUB.PRESTIGE_BY_RANK[tier] || C.CLUB.PRESTIGE_BY_RANK[1];
      const fin = C.CLUB.FINANCES[tier] || C.CLUB.FINANCES[1];
      for (let ci = 0; ci < league.clubs.length; ci++) {
        const id = leagueId + '-c' + (ci + 1);
        const prestige = prestigeTable[Math.min(ci, prestigeTable.length - 1)];
        const transferBudget = roundTo(
          fin.TRANSFER_BASE + (prestige - fin.TRANSFER_PRESTIGE_BASE) * fin.TRANSFER_PER_PRESTIGE + nextRandom(state) * fin.TRANSFER_VARIANCE,
          C.CLUB.FINANCE_ROUNDING
        );
        const wageBudget = roundTo(
          fin.WAGE_BASE + (prestige - fin.WAGE_PRESTIGE_BASE) * fin.WAGE_PER_PRESTIGE + nextRandom(state) * fin.WAGE_VARIANCE,
          C.CLUB.WAGE_ROUNDING
        );

        const squadTargets = {};
        const positionCounts = {};
        for (let g = 0; g < groups.length; g++) {
          const group = groups[g];
          let target = C.SQUAD.BASE_TARGETS[group];
          if (group !== 'GK') target += randInt(state, -C.SQUAD.TARGET_JITTER, C.SQUAD.TARGET_JITTER);
          target = Math.max(1, target);
          squadTargets[group] = target;
          const delta = randInt(state, C.SQUAD.COUNT_DELTA.min, C.SQUAD.COUNT_DELTA.max);
          const floor = group === 'GK' ? 1 : 2;
          positionCounts[group] = Math.max(floor, target + delta);
        }
        let total = sum(groups.map(function (g) { return positionCounts[g]; }));
        while (total > C.SQUAD.MAX_SIZE) {
          const candidates = groups.filter(function (g) { return positionCounts[g] > 1; });
          candidates.sort(function (a, b) { return positionCounts[b] - positionCounts[a]; });
          positionCounts[candidates[0]] -= 1;
          total -= 1;
        }
        while (total < C.SQUAD.MIN_SIZE) {
          const sorted = groups.slice().sort(function (a, b) {
            return (positionCounts[a] - squadTargets[a]) - (positionCounts[b] - squadTargets[b]) || positionCounts[a] - positionCounts[b];
          });
          positionCounts[sorted[0]] += 1;
          total += 1;
        }

        const wageBillRatio = C.CLUB.WAGE_BILL_RATIO.min + nextRandom(state) * (C.CLUB.WAGE_BILL_RATIO.max - C.CLUB.WAGE_BILL_RATIO.min);
        const wageBill = roundTo(wageBudget * wageBillRatio, C.CLUB.WAGE_ROUNDING);
        const colors = D.CLUB_COLORS[colorCursor % D.CLUB_COLORS.length];
        colorCursor += 1;

        state.clubs[id] = {
          id: id,
          name: league.clubs[ci],
          leagueId: leagueId,
          leagueName: league.name,
          leagueTier: tier,
          countryId: country.id,
          prestige: prestige,
          colors: { a: colors.a, b: colors.b },
          transferBudget: transferBudget,
          wageBudget: wageBudget,
          wageBill: wageBill,
          squadSize: total,
          positionCounts: positionCounts,
          squadTargets: squadTargets,
        };
      }
    }
  }

  function clubLevel(club) {
    return C.NEGOTIATION.CLUB_LEVEL_BASE + club.prestige * C.NEGOTIATION.CLUB_LEVEL_PER_PRESTIGE;
  }

  function getSquadNeed(club, group) {
    const count = club.positionCounts[group] || 0;
    const target = club.squadTargets[group] || C.SQUAD.BASE_TARGETS[group] || 0;
    const deficit = target - count;
    const level = deficit >= C.SQUAD.NEED_DEFICIT_HIGH ? 'High' : deficit >= C.SQUAD.NEED_DEFICIT_MEDIUM ? 'Medium' : 'Low';
    return { count: count, target: target, deficit: deficit, level: level };
  }

  function getWageRoom(club) {
    return Math.max(0, club.wageBudget - club.wageBill);
  }

  // ---------------------------------------------------------------------------
  // Player valuation & generation
  // ---------------------------------------------------------------------------
  function calcMarketValue(player) {
    const V = C.PLAYER.VALUE;
    const core = Math.pow(Math.max(0, player.ability - V.ABILITY_BASE), 3) * V.CUBE_MULTIPLIER;
    const gap = Math.max(0, player.potential - player.ability);
    const potentialFactor = V.POTENTIAL_BASE_FACTOR + gap * V.POTENTIAL_FACTOR_PER_GAP;
    let ageFactor = V.AGE_FACTORS[V.AGE_FACTORS.length - 1].factor;
    for (let i = 0; i < V.AGE_FACTORS.length; i++) {
      if (player.age <= V.AGE_FACTORS[i].maxAge) { ageFactor = V.AGE_FACTORS[i].factor; break; }
    }
    const raw = core * potentialFactor * ageFactor;
    const step = raw >= 10e6 ? 100000 : raw >= 1e6 ? 50000 : raw >= 100000 ? 10000 : 1000;
    return Math.max(V.MIN_VALUE, roundTo(raw, step));
  }

  function calcWageDemand(marketValue) {
    return Math.max(C.MONEY.MIN_WAGE, roundTo(marketValue * C.PLAYER.WAGE_RATE, C.MONEY.WAGE_ROUNDING));
  }

  function computeAskingFee(player) {
    const factor = player.currentClubId ? C.MONEY.CONTRACTED_FEE_FACTOR : C.MONEY.FREE_AGENT_FEE_FACTOR;
    return Math.max(C.MONEY.MIN_FEE, roundTo(player.marketValue * factor, C.MONEY.FEE_ROUNDING));
  }

  function computeCommission(fee) {
    return roundTo(fee * C.MONEY.COMMISSION_RATE, 100);
  }

  function contractYears(age) {
    if (age <= C.CONTRACT.YOUNG_AGE) return C.CONTRACT.YOUNG_YEARS;
    if (age >= C.CONTRACT.VETERAN_AGE) return C.CONTRACT.VETERAN_YEARS;
    return C.CONTRACT.DEFAULT_YEARS;
  }

  function buildScoutingSummary(positionCode, age, ability, potential) {
    const S = C.SCOUTING;
    const gap = potential - ability;
    const first = S.POSITION_LINES[positionCode] || '';
    let second;
    if (age <= S.WONDERKID_MAX_AGE && gap >= S.WONDERKID_MIN_GAP) second = S.TRAJECTORIES.WONDERKID;
    else if (gap >= S.HIGH_POTENTIAL_MIN_GAP) second = S.TRAJECTORIES.HIGH_POTENTIAL;
    else if (age <= S.YOUNG_MAX_AGE) second = S.TRAJECTORIES.YOUNG;
    else if (age <= S.PRIME_MAX_AGE) second = S.TRAJECTORIES.PRIME;
    else second = S.TRAJECTORIES.VETERAN;
    return first + ' ' + second;
  }

  function getNationality(code) {
    return D.NATIONALITY_LIST.find(function (n) { return n.code === code; }) || D.NATIONALITY_LIST[0];
  }

  function generatePlayerName(state, nationality) {
    const used = new Set(Object.keys(state.players).map(function (id) { return state.players[id].name; }));
    for (let attempt = 0; attempt < 40; attempt++) {
      const name = pickOne(state, nationality.first) + ' ' + pickOne(state, nationality.last);
      if (!used.has(name)) return name;
    }
    return pickOne(state, nationality.first) + ' ' + pickOne(state, nationality.last) + ' ' + state.nextSeq;
  }

  function makeNewcomer(state) {
    const country = getCountry(state);

    const ageTable = Object.keys(C.PLAYER.AGE_WEIGHTS).map(function (k) {
      return { age: Number(k), weight: C.PLAYER.AGE_WEIGHTS[k] };
    });
    const age = pickWeighted(state, ageTable, function (e) { return e.weight; }).age;
    let band = C.PLAYER.AGE_BANDS[C.PLAYER.AGE_BANDS.length - 1];
    for (let i = 0; i < C.PLAYER.AGE_BANDS.length; i++) {
      if (age <= C.PLAYER.AGE_BANDS[i].maxAge) { band = C.PLAYER.AGE_BANDS[i]; break; }
    }
    const ability = randInt(state, band.abilityMin, band.abilityMax);
    const gap = randInt(state, band.gapMin, band.gapMax);
    const potential = Math.min(C.PLAYER.POTENTIAL_CAP, ability + Math.max(0, gap));
    const position = pickWeighted(state, C.PLAYER.POSITIONS, function (p) { return p.weight; });

    let nationality;
    if (nextRandom(state) < C.PLAYER.DOMESTIC_NATIONALITY_CHANCE) nationality = getNationality(country.nationality);
    else nationality = pickOne(state, D.NATIONALITY_LIST);

    const name = generatePlayerName(state, nationality);
    const fitness = randInt(state, C.PLAYER.FITNESS.min, C.PLAYER.FITNESS.max);
    const marketValue = calcMarketValue({ age: age, ability: ability, potential: potential });
    const wageDemand = calcWageDemand(marketValue);
    const id = 'p' + state.nextSeq++;

    const player = {
      id: id,
      name: name,
      age: age,
      nationalityCode: nationality.code,
      nationalityName: nationality.name,
      position: position.code,
      positionLabel: position.label,
      group: position.group,
      ability: ability,
      potential: potential,
      fitness: fitness,
      marketValue: marketValue,
      wageDemand: wageDemand,
      currentClubId: null,
      contract: { type: 'free' },
      isClient: false,
      signedSeason: null,
      signedWeek: null,
      arrivedSeason: state.season,
      arrivedWeek: state.week,
      arrivedWindowId: null,
      movedInWindow: null,
      rejectedBy: {},
      history: [],
      scouting: buildScoutingSummary(position.code, age, ability, potential),
    };
    state.players[id] = player;
    return player;
  }

  function spawnNewcomers(state, window) {
    const list = [];
    for (let i = 0; i < C.NEWCOMERS_PER_WINDOW; i++) list.push(makeNewcomer(state));
    for (let i = 0; i < list.length; i++) list[i].arrivedWindowId = window ? window.id : null;
    state.search = list.map(function (p) { return p.id; });
    state.searchArrival = { season: state.season, week: state.week, windowId: window ? window.id : null };
    return list;
  }

  // ---------------------------------------------------------------------------
  // Log
  // ---------------------------------------------------------------------------
  function addLog(state, type, text) {
    const entry = { id: 'l' + state.nextLogSeq++, season: state.season, week: state.week, type: type, text: text };
    state.log.unshift(entry);
    if (state.log.length > C.LOG_LIMIT) state.log.length = C.LOG_LIMIT;
    return entry;
  }

  // ---------------------------------------------------------------------------
  // Game creation & weekly loop
  // ---------------------------------------------------------------------------
  function createGame(options) {
    options = options || {};
    const country = D.COUNTRIES.find(function (c) { return c.id === options.countryId; }) || D.COUNTRIES[0];
    const rawName = String(options.agentName == null ? '' : options.agentName).trim().slice(0, C.AGENT_NAME_MAX);
    const agentName = rawName || C.DEFAULT_AGENT_NAME;
    const seed = Number.isFinite(options.seed)
      ? (options.seed >>> 0)
      : ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);

    const state = {
      version: C.VERSION,
      seed: seed,
      rngState: hash32('touchline:' + seed),
      countryId: country.id,
      countryName: country.name,
      countryCode: country.code,
      agentName: agentName,
      leagues: C.LEAGUES_COUNT,
      season: C.START_SEASON,
      week: C.START_WEEK,
      money: C.STARTING_MONEY,
      commissionTotal: 0,
      transfersCompleted: 0,
      clients: [],
      search: [],
      players: {},
      clubs: {},
      leagueIds: [],
      searchArrival: null,
      log: [],
      nextSeq: 1,
      nextLogSeq: 1,
    };

    buildClubs(state, country);
    addLog(state, 'info', agentName + ' opens a new agency in ' + country.name + '.');
    const openingWindow = currentWindow(state);
    if (openingWindow) {
      addLog(state, 'window', openingWindow.name + ' is open (Weeks ' + openingWindow.startWeek + '–' + openingWindow.endWeek + '). Transfers are enabled.');
    }
    // Game start always brings exactly NEWCOMERS_PER_WINDOW newcomers to Player Search.
    const newcomers = spawnNewcomers(state, openingWindow);
    addLog(state, 'arrive', newcomers.length + ' new free agents have arrived in Player Search.');
    return state;
  }

  function startNewSeason(state) {
    addLog(state, 'season', 'Season ' + state.season + ' begins. Players are a year older and club budgets have been refreshed.');
    Object.keys(state.players).forEach(function (id) {
      const p = state.players[id];
      p.age += 1;
      p.marketValue = calcMarketValue(p);
      p.wageDemand = calcWageDemand(p.marketValue);
      if (p.contract && p.contract.type === 'club' && p.contract.untilSeason < state.season) {
        p.contract.untilSeason = state.season + 1; // quiet one-year extension
      }
    });
    Object.keys(state.clubs).forEach(function (id) {
      const club = state.clubs[id];
      club.transferBudget = roundTo(club.transferBudget * (1 + C.CLUB.SEASON_BUDGET_GROWTH), C.CLUB.FINANCE_ROUNDING);
      club.wageBudget = roundTo(club.wageBudget * (1 + C.CLUB.SEASON_BUDGET_GROWTH), C.CLUB.WAGE_ROUNDING);
    });
  }

  // Advances the calendar by exactly one week. Handles season rollover, aging,
  // fitness recovery, window open/close notices and window-opening newcomers.
  function advanceWeek(state) {
    const events = { newSeason: false, windowOpened: null, windowClosed: null, arrivals: [] };
    const previousWindow = currentWindow(state);

    if (state.week >= C.SEASON_WEEKS) {
      state.season += 1;
      state.week = 1;
      events.newSeason = true;
      startNewSeason(state);
    } else {
      state.week += 1;
    }

    Object.keys(state.players).forEach(function (id) {
      const p = state.players[id];
      p.fitness = Math.min(100, p.fitness + C.PLAYER.WEEKLY_RECOVERY);
    });

    const windowNow = currentWindow(state);
    const opening = windowStartingAt(state.week);
    if (opening) {
      addLog(state, 'window', opening.name + ' is open (Weeks ' + opening.startWeek + '–' + opening.endWeek + '). Transfers are enabled.');
      events.windowOpened = opening;
      const newcomers = spawnNewcomers(state, opening);
      events.arrivals = newcomers.map(function (p) { return p.id; });
      addLog(state, 'arrive', newcomers.length + ' new free agents have arrived in Player Search.');
    } else if (windowNow && !previousWindow) {
      addLog(state, 'window', windowNow.name + ' is open (Weeks ' + windowNow.startWeek + '–' + windowNow.endWeek + '). Transfers are enabled.');
      events.windowOpened = windowNow;
    } else if (!windowNow && previousWindow) {
      addLog(state, 'window', previousWindow.name + ' has closed. Transfers are locked until the next window.');
      events.windowClosed = previousWindow;
    }
    return events;
  }

  // ---------------------------------------------------------------------------
  // Player Search actions
  // ---------------------------------------------------------------------------
  function signClient(state, playerId) {
    const idx = state.search.indexOf(playerId);
    if (idx === -1) return { ok: false, reason: 'That player is no longer in Player Search.' };
    const player = state.players[playerId];
    if (!player) return { ok: false, reason: 'Player not found.' };
    state.search.splice(idx, 1);
    player.isClient = true;
    player.signedSeason = state.season;
    player.signedWeek = state.week;
    if (state.clients.indexOf(playerId) === -1) state.clients.push(playerId);
    addLog(state, 'sign', 'Signed ' + player.name + ' (' + player.positionLabel + ', ' + player.age + ') as an agency client.');
    return { ok: true, player: player };
  }

  function skipNewcomer(state, playerId) {
    const idx = state.search.indexOf(playerId);
    if (idx === -1) return { ok: false, reason: 'That player is no longer in Player Search.' };
    const player = state.players[playerId];
    state.search.splice(idx, 1);
    addLog(state, 'skip', 'Passed on ' + player.name + ' — removed from Player Search.');
    return { ok: true, player: player };
  }

  // ---------------------------------------------------------------------------
  // Transfers
  // ---------------------------------------------------------------------------
  function getMoveEligibility(state, player) {
    if (!player.isClient) return { allowed: false, kind: 'not_client', reason: 'Only agency clients can be sent to clubs.' };
    const window = currentWindow(state);
    if (!window) {
      const next = getNextWindowOpening(state);
      return {
        allowed: false,
        kind: 'window',
        reason: 'Transfers are disabled while the window is closed.' + (next ? ' Reopens Season ' + next.season + ', Week ' + next.week + ' (' + next.window.name + ').' : ''),
      };
    }
    if (player.movedInWindow === windowKey(state, window)) {
      return { allowed: false, kind: 'moved', reason: 'This player has already completed a transfer this window. A player can make at most one move per window.' };
    }
    return { allowed: true, kind: 'ok', reason: '', window: window };
  }

  // Evaluates a possible move without mutating state (used by proposeMove and tests).
  function evaluateMove(state, player, club, window) {
    const N = C.NEGOTIATION;
    const groups = C.PLAYER.GROUPS;
    const need = getSquadNeed(club, player.group);
    const fee = computeAskingFee(player);
    const wage = player.wageDemand;
    const commission = computeCommission(fee);
    const base = { fee: fee, wage: wage, commission: commission, need: need };

    // Hard constraints: squad space, transfer budget, wage budget.
    if (club.squadSize >= C.SQUAD.MAX_SIZE) {
      return Object.assign(base, {
        accepted: false, kind: 'squad_full',
        reason: 'Squad is full: ' + club.name + ' already have ' + club.squadSize + '/' + C.SQUAD.MAX_SIZE + ' registered players.',
      });
    }
    if (fee > club.transferBudget) {
      return Object.assign(base, {
        accepted: false, kind: 'budget',
        reason: 'Transfer budget too low: ' + club.name + ' can afford ' + formatMoney(club.transferBudget) + ', but the deal needs a ' + formatMoney(fee) + ' fee.',
      });
    }
    const wageRoom = getWageRoom(club);
    if (wage > wageRoom) {
      return Object.assign(base, {
        accepted: false, kind: 'wage',
        reason: 'Wage budget too low: ' + club.name + ' have ' + formatMoney(wageRoom) + '/wk of wage room, but ' + player.name + ' asks for ' + formatMoney(wage) + '/wk.',
      });
    }

    // Soft club evaluation: budget fit, wage fit, squad need, ability, upside, random factor.
    const budgetFit = N.WEIGHTS.BUDGET_FIT * clamp(1 - fee / Math.max(1, club.transferBudget), 0, 1);
    const wageFit = N.WEIGHTS.WAGE_FIT * clamp(1 - wage / Math.max(1, wageRoom), 0, 1);
    const needPoints = need.level === 'High' ? N.WEIGHTS.NEED_HIGH : need.level === 'Medium' ? N.WEIGHTS.NEED_MEDIUM : N.WEIGHTS.NEED_LOW;
    const level = clubLevel(club);
    const abilityFit = clamp(
      N.WEIGHTS.ABILITY_BASE + (player.ability - level) * N.WEIGHTS.ABILITY_PER_POINT,
      N.WEIGHTS.ABILITY_MIN,
      N.WEIGHTS.ABILITY_MAX
    );
    const gap = player.potential - player.ability;
    const upside = (player.age <= N.UPSIDE_MAX_AGE && gap >= N.UPSIDE_MIN_GAP)
      ? clamp(gap * N.UPSIDE_PER_GAP, 0, N.WEIGHTS.UPSIDE_MAX)
      : 0;
    const baseScore = budgetFit + wageFit + needPoints + abilityFit + upside;
    const clubRoll = unitRandom(state.seed, 'club', state.season, window.id, player.id, club.id) * 2 - 1;
    const score = baseScore + clubRoll * N.RANDOM_SPREAD;
    const components = {
      budgetFit: budgetFit, wageFit: wageFit, needPoints: needPoints, abilityFit: abilityFit,
      upside: upside, baseScore: baseScore, clubRoll: clubRoll, score: score, level: level,
    };

    if (score < N.ACCEPT_THRESHOLD) {
      let kind;
      let reason;
      if (need.level === 'Low' && abilityFit < N.WEIGHTS.NEED_HIGH) {
        kind = 'need';
        reason = 'No squad need: ' + club.name + ' already have ' + need.count + ' ' + groups[player.group].plural +
          ' (target ' + need.target + ') and do not see ' + player.name + ' as an upgrade.';
      } else if (abilityFit < N.REASON_ABILITY_BELOW) {
        kind = 'ability';
        reason = 'Player not at the required level: ' + club.name + ' expect an ability of roughly ' + Math.round(level) +
          ', while ' + player.name + ' is rated ' + player.ability + '.';
      } else if (budgetFit < N.REASON_BUDGET_FIT_BELOW) {
        kind = 'budget';
        reason = 'Fee too high for the budget: ' + formatMoney(fee) + ' would use ' +
          Math.round((fee / Math.max(1, club.transferBudget)) * 100) + '% of ' + club.name + '\'s ' + formatMoney(club.transferBudget) + ' transfer budget.';
      } else if (wageFit < N.REASON_WAGE_FIT_BELOW) {
        kind = 'wage';
        reason = 'Wage demands too high: ' + formatMoney(wage) + '/wk would use ' +
          Math.round((wage / Math.max(1, wageRoom)) * 100) + '% of ' + club.name + '\'s remaining wage room.';
      } else {
        kind = 'value';
        reason = club.name + ' rejected the move: the board were not convinced by the overall package.';
      }
      return Object.assign(base, { accepted: false, kind: kind, reason: reason, components: components });
    }

    // Player consent.
    const P = C.CONSENT;
    const isFreeAgent = !player.currentClubId;
    let ambition = P.AMBITION_BASE + (player.ability - P.AMBITION_ABILITY_BASE) * P.AMBITION_PER_ABILITY;
    if (gap >= P.WONDERKID_GAP) ambition += P.WONDERKID_BONUS;
    let consentScore = P.BASE + (club.prestige - ambition) * P.PER_PRESTIGE_POINT + (isFreeAgent ? P.FREE_AGENT_BONUS : 0);
    const currentClub = player.currentClubId ? state.clubs[player.currentClubId] : null;
    if (currentClub) {
      if (club.prestige >= currentClub.prestige + P.STEP_UP_PRESTIGE_GAP) consentScore += P.STEP_UP_BONUS;
      if (club.leagueTier > currentClub.leagueTier) consentScore += P.STEP_DOWN_PENALTY;
    }
    const playerRoll = unitRandom(state.seed, 'player', state.season, window.id, player.id, club.id) * 2 - 1;
    consentScore += playerRoll * P.RANDOM_SPREAD;

    if (consentScore < P.THRESHOLD) {
      const reason = 'Player declined: ' + player.name + ' is holding out for a bigger club than ' + club.name +
        ' (club prestige ' + club.prestige + ' vs. the player\'s ambition of ' + Math.round(ambition) + ').';
      return Object.assign(base, {
        accepted: false, kind: 'player_consent', reason: reason,
        components: components, consentScore: consentScore, ambition: ambition,
      });
    }

    return Object.assign(base, {
      accepted: true, kind: 'accepted',
      components: components, consentScore: consentScore, ambition: ambition,
    });
  }

  function applyTransfer(state, player, club, window, evaluation) {
    const oldClub = player.currentClubId ? state.clubs[player.currentClubId] : null;
    const fee = evaluation.fee;
    const wage = evaluation.wage;
    const commission = evaluation.commission;

    if (oldClub) {
      oldClub.squadSize = Math.max(0, oldClub.squadSize - 1);
      oldClub.positionCounts[player.group] = Math.max(0, (oldClub.positionCounts[player.group] || 0) - 1);
      const oldWage = player.contract && player.contract.type === 'club' ? player.contract.wage : 0;
      oldClub.wageBill = Math.max(0, oldClub.wageBill - oldWage);
    }
    club.squadSize += 1;
    club.positionCounts[player.group] = (club.positionCounts[player.group] || 0) + 1;
    club.wageBill += wage;
    club.transferBudget = Math.max(0, club.transferBudget - fee);

    const key = windowKey(state, window);
    const years = contractYears(player.age);
    const record = {
      season: state.season,
      week: state.week,
      windowId: window.id,
      fromClubId: oldClub ? oldClub.id : null,
      fromClubName: oldClub ? oldClub.name : null,
      toClubId: club.id,
      toClubName: club.name,
      toClubLeague: club.leagueName,
      fee: fee,
      wage: wage,
      commission: commission,
      contractUntil: state.season + years - 1,
    };

    player.currentClubId = club.id;
    player.movedInWindow = key;
    player.contract = {
      type: 'club',
      wage: wage,
      signedSeason: state.season,
      signedWeek: state.week,
      untilSeason: state.season + years - 1,
    };
    player.history.push(record);

    state.money += commission;
    state.commissionTotal += commission;
    state.transfersCompleted += 1;

    if (oldClub) {
      addLog(state, 'transfer', player.name + ' completed a ' + formatMoney(fee) + ' move from ' + oldClub.name + ' to ' + club.name +
        ' (' + formatMoney(wage) + '/wk). Commission ' + formatMoney(commission) + '.');
    } else {
      addLog(state, 'transfer', club.name + ' signed free agent ' + player.name + ' for a ' + formatMoney(fee) + ' signing-on fee (' +
        formatMoney(wage) + '/wk). Commission ' + formatMoney(commission) + '.');
    }

    return Object.assign({
      accepted: true,
      kind: 'accepted',
      playerId: player.id,
      playerName: player.name,
      newBalance: state.money,
      components: evaluation.components,
      consentScore: evaluation.consentScore,
    }, record);
  }

  function proposeMove(state, playerId, clubId) {
    const player = state.players[playerId];
    const club = state.clubs[clubId];
    if (!player || !club) {
      return { accepted: false, kind: 'error', reason: 'That move is not available.', playerId: playerId, clubId: clubId };
    }
    const fee = computeAskingFee(player);
    const wage = player.wageDemand;
    const commission = computeCommission(fee);
    const base = {
      accepted: false, playerId: player.id, playerName: player.name, clubId: club.id, clubName: club.name,
      fee: fee, wage: wage, commission: commission,
    };

    const window = currentWindow(state);
    if (!window) return Object.assign({}, base, { kind: 'window', reason: 'Transfers are disabled outside an open transfer window.' });
    if (!player.isClient) return Object.assign({}, base, { kind: 'not_client', reason: 'Only agency clients can be sent to clubs.' });
    if (player.currentClubId === club.id) return Object.assign({}, base, { kind: 'same_club', reason: player.name + ' already plays for ' + club.name + '.' });

    const key = windowKey(state, window);
    if (player.movedInWindow === key) {
      return Object.assign({}, base, { kind: 'moved', reason: player.name + ' has already completed a transfer this window (one move per player per window).' });
    }
    const previous = player.rejectedBy[key] && player.rejectedBy[key][club.id];
    if (previous) {
      return Object.assign({}, base, { kind: previous.kind, reason: previous.reason, alreadyRejected: true });
    }

    const evaluation = evaluateMove(state, player, club, window);
    if (!evaluation.accepted) {
      if (!player.rejectedBy[key]) player.rejectedBy[key] = {};
      player.rejectedBy[key][club.id] = { kind: evaluation.kind, reason: evaluation.reason, season: state.season, week: state.week };
      addLog(state, 'reject', club.name + ' rejected ' + player.name + ': ' + evaluation.reason);
      return Object.assign({}, base, {
        kind: evaluation.kind, reason: evaluation.reason,
        fee: evaluation.fee, wage: evaluation.wage, commission: evaluation.commission,
        components: evaluation.components,
      });
    }
    return applyTransfer(state, player, club, window, evaluation);
  }

  // ---------------------------------------------------------------------------
  // Persistence (trivial save/load via localStorage)
  // ---------------------------------------------------------------------------
  function saveState(state) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(C.SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      return false;
    }
  }

  function loadState() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(C.SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== C.VERSION) return null;
      if (!parsed.clubs || !parsed.players || !Array.isArray(parsed.clients) || !Array.isArray(parsed.search)) return null;
      if (!D.COUNTRIES.some(function (c) { return c.id === parsed.countryId; })) return null;
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function clearSavedState() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(C.SAVE_KEY);
    } catch (err) { /* ignore */ }
  }

  TL.formatMoney = formatMoney;
  TL.formatWage = formatWage;

  TL.Engine = {
    // calendar
    windowForWeek: windowForWeek,
    windowStartingAt: windowStartingAt,
    currentWindow: currentWindow,
    currentWindowKey: currentWindowKey,
    windowKey: windowKey,
    getNextWindowOpening: getNextWindowOpening,
    getWindowInfo: getWindowInfo,
    // world
    getCountry: getCountry,
    getLeagues: getLeagues,
    getSquadNeed: getSquadNeed,
    getWageRoom: getWageRoom,
    clubLevel: clubLevel,
    calcMarketValue: calcMarketValue,
    calcWageDemand: calcWageDemand,
    computeAskingFee: computeAskingFee,
    computeCommission: computeCommission,
    getNationality: getNationality,
    // game flow
    createGame: createGame,
    advanceWeek: advanceWeek,
    signClient: signClient,
    skipNewcomer: skipNewcomer,
    getMoveEligibility: getMoveEligibility,
    evaluateMove: evaluateMove,
    proposeMove: proposeMove,
    // persistence
    saveState: saveState,
    loadState: loadState,
    clearSavedState: clearSavedState,
  };
})();
