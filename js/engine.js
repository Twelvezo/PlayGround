/*
 * TOUCHLINE — game engine.
 * Pure local-state logic. Every rule value comes from TL.CONFIG.
 * Attached to window.TL.Engine so both the browser app and Node tests can use it.
 */
(function () {
  'use strict';

  const C = TL.CONFIG;
  const D = TL.DATA;

  function t(key, vars) {
    return typeof TL.t === 'function' ? TL.t(key, vars) : key;
  }
  function tp(key, n, vars) {
    return typeof TL.tp === 'function' ? TL.tp(key, n, vars) : key;
  }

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
    const suffix = typeof TL.t === 'function' ? TL.t('common.perWeek') : '/wk';
    return formatMoney(value) + suffix;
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
    const windowLabel = window ? t('window.' + window.id + '.name') : '';
    if (window) {
      const weeksLeft = window.endWeek - state.week;
      const detail = weeksLeft <= 0
        ? t('window.closesThisWeek', { week: window.endWeek })
        : t('window.closesAfter', { week: window.endWeek, left: tp('unit.weeksLeft', weeksLeft) });
      return { open: true, window: window, label: windowLabel, detail: detail, next: getNextWindowOpening(state) };
    }
    const next = getNextWindowOpening(state);
    const detail = next
      ? t('window.opensAt', {
        season: next.season,
        week: next.week,
        window: t('window.' + next.window.id + '.name'),
        when: tp('unit.inWeeks', next.weeksAway),
      })
      : t('window.opensNextSeason');
    return { open: false, window: null, label: t('window.pillClosed'), detail: detail, next: next };
  }

  // ---------------------------------------------------------------------------
  // Agent career ladder (league access)
  // ---------------------------------------------------------------------------
  function getTierUnlockRequirement(tier) {
    for (let i = 0; i < C.AGENT.TIER_UNLOCKS.length; i++) {
      if (C.AGENT.TIER_UNLOCKS[i].tier === tier) return C.AGENT.TIER_UNLOCKS[i].transfers;
    }
    return null;
  }

  // Lowest tier number the agent can currently work in (1 = top flight).
  function getBestTier(state) {
    let best = C.AGENT.START_TIER;
    for (let i = 0; i < C.AGENT.TIER_UNLOCKS.length; i++) {
      const u = C.AGENT.TIER_UNLOCKS[i];
      if (state.transfersCompleted >= u.transfers && u.tier < best) best = u.tier;
    }
    return best;
  }

  function isTierUnlocked(state, tier) {
    return tier >= getBestTier(state);
  }

  function getUnlockedTiers(state) {
    const best = getBestTier(state);
    const tiers = [];
    for (let tier = best; tier <= C.LEAGUES_COUNT; tier++) tiers.push(tier);
    return tiers;
  }

  function getNextUnlock(state) {
    let next = null;
    for (let i = 0; i < C.AGENT.TIER_UNLOCKS.length; i++) {
      const u = C.AGENT.TIER_UNLOCKS[i];
      if (state.transfersCompleted < u.transfers) {
        if (!next || u.transfers < next.required) {
          next = { tier: u.tier, required: u.transfers, remaining: u.transfers - state.transfersCompleted };
        }
      }
    }
    return next;
  }

  function getAccessInfo(state) {
    return {
      bestTier: getBestTier(state),
      unlockedTiers: getUnlockedTiers(state),
      next: getNextUnlock(state),
    };
  }

  // ---------------------------------------------------------------------------
  // Agency upgrades & client capacity
  // ---------------------------------------------------------------------------
  function upgradeDef(track) {
    if (track === 'office') return C.UPGRADES.OFFICE;
    if (track === 'scouts') return C.UPGRADES.SCOUTS;
    return null;
  }

  function clampLevel(value, maxLevel) {
    const n = Math.floor(Number(value));
    if (!Number.isFinite(n)) return 1;
    return clamp(n, 1, maxLevel);
  }

  function getUpgradeLevel(state, track) {
    const def = upgradeDef(track);
    if (!def) return 1;
    const stored = state && state.upgrades ? state.upgrades[track] : 1;
    return clampLevel(stored, def.MAX_LEVEL);
  }

  function clientCapForLevel(level) {
    const def = C.UPGRADES.OFFICE;
    return def.START_CLIENTS + (clampLevel(level, def.MAX_LEVEL) - 1) * def.CLIENTS_PER_LEVEL;
  }

  function getClientCap(state) {
    return clientCapForLevel(getUpgradeLevel(state, 'office'));
  }

  function getUpgradeCost(state, track) {
    const def = upgradeDef(track);
    if (!def) return null;
    const level = getUpgradeLevel(state, track);
    if (level >= def.MAX_LEVEL) return null;
    return def.COSTS[level - 1];
  }

  function getScoutAbilityShift(level) {
    return (clampLevel(level, C.UPGRADES.SCOUTS.MAX_LEVEL) - 1) * C.UPGRADES.SCOUTS.ABILITY_PER_LEVEL;
  }

  function getScoutAbilityRange(state, levelOverride) {
    const level = levelOverride == null
      ? getUpgradeLevel(state, 'scouts')
      : clampLevel(levelOverride, C.UPGRADES.SCOUTS.MAX_LEVEL);
    const shift = getScoutAbilityShift(level);
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < C.PLAYER.AGE_BANDS.length; i++) {
      const band = C.PLAYER.AGE_BANDS[i];
      min = Math.min(min, band.abilityMin + shift);
      max = Math.max(max, band.abilityMax + shift);
    }
    return {
      min: clamp(min, C.PLAYER.MIN_ABILITY, C.PLAYER.MAX_ABILITY),
      max: clamp(max, C.PLAYER.MIN_ABILITY, C.PLAYER.MAX_ABILITY),
    };
  }

  // Which league tier newcomers from the current scouting network are ready for.
  function getScoutRecommendedTier(state, levelOverride) {
    const level = levelOverride == null
      ? getUpgradeLevel(state, 'scouts')
      : clampLevel(levelOverride, C.UPGRADES.SCOUTS.MAX_LEVEL);
    return clamp(C.AGENT.START_TIER - (level - 1), 1, C.LEAGUES_COUNT);
  }

  function canUpgrade(state, track) {
    const def = upgradeDef(track);
    if (!def) return { allowed: false, kind: 'invalid', reason: t('reason.upgradeInvalid') };
    const level = getUpgradeLevel(state, track);
    if (level >= def.MAX_LEVEL) {
      return {
        allowed: false, kind: 'max', cost: null, level: level, maxLevel: def.MAX_LEVEL,
        reason: t('reason.upgradeMax'),
      };
    }
    const cost = def.COSTS[level - 1];
    if ((state.money || 0) < cost) {
      return {
        allowed: false, kind: 'funds', cost: cost, shortfall: cost - (state.money || 0),
        level: level, nextLevel: level + 1, maxLevel: def.MAX_LEVEL,
        reason: t('reason.upgradeFunds', { cost: formatMoney(cost) }),
      };
    }
    return {
      allowed: true, kind: 'ok', cost: cost, level: level, nextLevel: level + 1, maxLevel: def.MAX_LEVEL,
    };
  }

  function upgradeAgency(state, track) {
    const check = canUpgrade(state, track);
    if (!check.allowed) return Object.assign({ ok: false }, check);
    if (!state.upgrades) state.upgrades = { office: 1, scouts: 1 };
    state.money -= check.cost;
    state.upgrades[track] = check.nextLevel;
    const result = {
      ok: true, track: track, level: check.nextLevel, cost: check.cost, newBalance: state.money,
    };
    if (track === 'office') {
      result.clientCap = getClientCap(state);
      addLog(state, 'upgrade', 'log.officeUpgraded', { level: result.level, cap: result.clientCap });
    } else {
      result.abilityRange = getScoutAbilityRange(state);
      result.recommendedTier = getScoutRecommendedTier(state);
      addLog(state, 'upgrade', 'log.scoutsUpgraded', { level: result.level, tier: result.recommendedTier });
    }
    return result;
  }

  function getUpgradesInfo(state) {
    const officeLevel = getUpgradeLevel(state, 'office');
    const officeMax = C.UPGRADES.OFFICE.MAX_LEVEL;
    const scoutLevel = getUpgradeLevel(state, 'scouts');
    const scoutMax = C.UPGRADES.SCOUTS.MAX_LEVEL;
    const officeCost = getUpgradeCost(state, 'office');
    const scoutCost = getUpgradeCost(state, 'scouts');
    return {
      office: {
        level: officeLevel,
        maxLevel: officeMax,
        maxed: officeLevel >= officeMax,
        cap: getClientCap(state),
        nextCap: officeLevel < officeMax ? clientCapForLevel(officeLevel + 1) : null,
        cost: officeCost,
        canAfford: officeCost != null && state.money >= officeCost,
        canUpgrade: canUpgrade(state, 'office').allowed,
      },
      scouts: {
        level: scoutLevel,
        maxLevel: scoutMax,
        maxed: scoutLevel >= scoutMax,
        range: getScoutAbilityRange(state),
        nextRange: scoutLevel < scoutMax ? getScoutAbilityRange(state, scoutLevel + 1) : null,
        tier: getScoutRecommendedTier(state),
        nextTier: scoutLevel < scoutMax ? getScoutRecommendedTier(state, scoutLevel + 1) : null,
        cost: scoutCost,
        canAfford: scoutCost != null && state.money >= scoutCost,
        canUpgrade: canUpgrade(state, 'scouts').allowed,
      },
    };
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
      result.push({
        id: id,
        name: league.name,
        nameRu: league.nameRu || league.name,
        shortName: league.shortName || league.name,
        shortNameRu: league.shortNameRu || league.shortName || league.name,
        tier: league.tier || li + 1,
        clubs: clubs,
      });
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
          leagueNameRu: league.nameRu || league.name,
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
    let trajectory;
    if (age <= S.WONDERKID_MAX_AGE && gap >= S.WONDERKID_MIN_GAP) trajectory = 'WONDERKID';
    else if (gap >= S.HIGH_POTENTIAL_MIN_GAP) trajectory = 'HIGH_POTENTIAL';
    else if (age <= S.YOUNG_MAX_AGE) trajectory = 'YOUNG';
    else if (age <= S.PRIME_MAX_AGE) trajectory = 'PRIME';
    else trajectory = 'VETERAN';
    return t('scout.line.' + positionCode) + ' ' + t('scout.traj.' + trajectory);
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
    const scoutShift = getScoutAbilityShift(getUpgradeLevel(state, 'scouts'));
    const ability = clamp(
      randInt(state, band.abilityMin, band.abilityMax) + scoutShift,
      C.PLAYER.MIN_ABILITY,
      C.PLAYER.MAX_ABILITY
    );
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
  function addLog(state, type, key, params) {
    const entry = {
      id: 'l' + state.nextLogSeq++,
      season: state.season,
      week: state.week,
      type: type,
      key: key,
      params: params || {},
    };
    state.log.unshift(entry);
    if (state.log.length > C.LOG_LIMIT) state.log.length = C.LOG_LIMIT;
    return entry;
  }

  // Resolves a stored log entry in the currently selected language.
  function logText(entry) {
    if (!entry) return '';
    if (entry.key) return t(entry.key, entry.params);
    return entry.text || '';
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
      upgrades: { office: 1, scouts: 1 },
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
    addLog(state, 'info', 'log.newAgency', { name: agentName, countryId: country.id });
    const openingWindow = currentWindow(state);
    if (openingWindow) {
      addLog(state, 'window', 'log.windowOpen', { windowId: openingWindow.id, start: openingWindow.startWeek, end: openingWindow.endWeek });
    }
    // Game start always brings exactly NEWCOMERS_PER_WINDOW newcomers to Player Search.
    const newcomers = spawnNewcomers(state, openingWindow);
    addLog(state, 'arrive', 'log.arrivals', { count: newcomers.length });
    return state;
  }

  function startNewSeason(state) {
    addLog(state, 'season', 'log.newSeason', { season: state.season });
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
      addLog(state, 'window', 'log.windowOpen', { windowId: opening.id, start: opening.startWeek, end: opening.endWeek });
      events.windowOpened = opening;
      const newcomers = spawnNewcomers(state, opening);
      events.arrivals = newcomers.map(function (p) { return p.id; });
      addLog(state, 'arrive', 'log.arrivals', { count: newcomers.length });
    } else if (windowNow && !previousWindow) {
      addLog(state, 'window', 'log.windowOpen', { windowId: windowNow.id, start: windowNow.startWeek, end: windowNow.endWeek });
      events.windowOpened = windowNow;
    } else if (!windowNow && previousWindow) {
      addLog(state, 'window', 'log.windowClosed', { windowId: previousWindow.id });
      events.windowClosed = previousWindow;
    }
    return events;
  }

  // ---------------------------------------------------------------------------
  // Player Search actions
  // ---------------------------------------------------------------------------
  function signClient(state, playerId) {
    const idx = state.search.indexOf(playerId);
    if (idx === -1) return { ok: false, reason: t('toast.unavailable') };
    const player = state.players[playerId];
    if (!player) return { ok: false, reason: t('toast.unavailable') };
    const cap = getClientCap(state);
    if (state.clients.length >= cap) {
      return {
        ok: false, kind: 'roster_full',
        reason: t('reason.rosterFull', { count: state.clients.length, cap: cap }),
      };
    }
    state.search.splice(idx, 1);
    player.isClient = true;
    player.signedSeason = state.season;
    player.signedWeek = state.week;
    if (state.clients.indexOf(playerId) === -1) state.clients.push(playerId);
    addLog(state, 'sign', 'log.signed', { player: player.name, position: player.position, age: player.age });
    return { ok: true, player: player };
  }

  function skipNewcomer(state, playerId) {
    const idx = state.search.indexOf(playerId);
    if (idx === -1) return { ok: false, reason: t('toast.unavailable') };
    const player = state.players[playerId];
    state.search.splice(idx, 1);
    addLog(state, 'skip', 'log.skipped', { player: player.name });
    return { ok: true, player: player };
  }

  // ---------------------------------------------------------------------------
  // Transfers
  // ---------------------------------------------------------------------------
  function reasonFields(key, params) {
    const p = params || {};
    return { reasonKey: key, reasonParams: p, reason: t(key, p) };
  }

  function getMoveEligibility(state, player) {
    if (!player.isClient) {
      return Object.assign({ allowed: false, kind: 'not_client' }, reasonFields('reason.notClient'));
    }
    const window = currentWindow(state);
    if (!window) {
      const next = getNextWindowOpening(state);
      const params = next ? { season: next.season, week: next.week, windowId: next.window.id } : {};
      return Object.assign({ allowed: false, kind: 'window' }, reasonFields('reason.windowClosed', params));
    }
    if (player.movedInWindow === windowKey(state, window)) {
      return Object.assign({ allowed: false, kind: 'moved' }, reasonFields('reason.moved'));
    }
    return { allowed: true, kind: 'ok', reason: '', window: window };
  }

  // Evaluates a possible move without mutating state (used by proposeMove and tests).
  function evaluateMove(state, player, club, window) {
    const N = C.NEGOTIATION;
    const need = getSquadNeed(club, player.group);
    const fee = computeAskingFee(player);
    const wage = player.wageDemand;
    const commission = computeCommission(fee);
    const base = { fee: fee, wage: wage, commission: commission, need: need };

    if (!isTierUnlocked(state, club.leagueTier)) {
      const required = getTierUnlockRequirement(club.leagueTier) || 0;
      return Object.assign(base, { accepted: false, kind: 'tier_locked' }, reasonFields('reason.tierLocked', { tier: club.leagueTier, required: required }));
    }

    // Hard constraints: squad space, transfer budget, wage budget.
    if (club.squadSize >= C.SQUAD.MAX_SIZE) {
      return Object.assign(base, { accepted: false, kind: 'squad_full' },
        reasonFields('reason.squadFull', { club: club.name, count: club.squadSize, max: C.SQUAD.MAX_SIZE }));
    }
    if (fee > club.transferBudget) {
      return Object.assign(base, { accepted: false, kind: 'budget' },
        reasonFields('reason.budgetHard', { club: club.name, budget: formatMoney(club.transferBudget), fee: formatMoney(fee) }));
    }
    const wageRoom = getWageRoom(club);
    if (wage > wageRoom) {
      return Object.assign(base, { accepted: false, kind: 'wage' },
        reasonFields('reason.wageHard', { club: club.name, room: formatMoney(wageRoom), player: player.name, wage: formatMoney(wage) }));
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
      let fields;
      if (need.level === 'Low' && abilityFit < N.WEIGHTS.NEED_HIGH) {
        kind = 'need';
        fields = reasonFields('reason.noNeed', {
          club: club.name, count: need.count, group: player.group, target: need.target, player: player.name,
        });
      } else if (abilityFit < N.REASON_ABILITY_BELOW) {
        kind = 'ability';
        fields = reasonFields('reason.abilityLow', {
          club: club.name, level: Math.round(level), player: player.name, ability: player.ability,
        });
      } else if (budgetFit < N.REASON_BUDGET_FIT_BELOW) {
        kind = 'budget';
        fields = reasonFields('reason.feeHigh', {
          fee: formatMoney(fee),
          pct: Math.round((fee / Math.max(1, club.transferBudget)) * 100),
          club: club.name,
          budget: formatMoney(club.transferBudget),
        });
      } else if (wageFit < N.REASON_WAGE_FIT_BELOW) {
        kind = 'wage';
        fields = reasonFields('reason.wageHigh', {
          wage: formatMoney(wage),
          pct: Math.round((wage / Math.max(1, wageRoom)) * 100),
          club: club.name,
        });
      } else {
        kind = 'value';
        fields = reasonFields('reason.board', { club: club.name });
      }
      return Object.assign(base, { accepted: false, kind: kind, components: components }, fields);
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
      return Object.assign(base, {
        accepted: false, kind: 'player_consent',
        components: components, consentScore: consentScore, ambition: ambition,
      }, reasonFields('reason.consent', {
        player: player.name, club: club.name, prestige: club.prestige, ambition: Math.round(ambition),
      }));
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

    const beforeBestTier = getBestTier(state);
    state.money += commission;
    state.commissionTotal += commission;
    state.transfersCompleted += 1;

    const afterBestTier = getBestTier(state);
    const unlockedTiers = [];
    if (afterBestTier < beforeBestTier) {
      for (let tier = beforeBestTier - 1; tier >= afterBestTier; tier--) {
        if (getTierUnlockRequirement(tier) != null) unlockedTiers.push(tier);
      }
      for (let i = 0; i < unlockedTiers.length; i++) {
        addLog(state, 'unlock', 'log.unlocked', { tier: unlockedTiers[i] });
      }
    }

    if (oldClub) {
      addLog(state, 'transfer', 'log.transferFrom', {
        player: player.name, fee: formatMoney(fee), from: oldClub.name, to: club.name,
        wage: formatMoney(wage), commission: formatMoney(commission),
      });
    } else {
      addLog(state, 'transfer', 'log.transferFree', {
        club: club.name, player: player.name, fee: formatMoney(fee),
        wage: formatMoney(wage), commission: formatMoney(commission),
      });
    }

    return Object.assign({
      accepted: true,
      kind: 'accepted',
      playerId: player.id,
      playerName: player.name,
      newBalance: state.money,
      components: evaluation.components,
      consentScore: evaluation.consentScore,
      unlockedTiers: unlockedTiers,
    }, record);
  }

  function proposeMove(state, playerId, clubId) {
    const player = state.players[playerId];
    const club = state.clubs[clubId];
    if (!player || !club) {
      return { accepted: false, kind: 'error', reason: t('reason.unavailable'), playerId: playerId, clubId: clubId };
    }
    const fee = computeAskingFee(player);
    const wage = player.wageDemand;
    const commission = computeCommission(fee);
    const base = {
      accepted: false, playerId: player.id, playerName: player.name, clubId: club.id, clubName: club.name,
      fee: fee, wage: wage, commission: commission,
    };

    const window = currentWindow(state);
    if (!window) {
      return Object.assign({}, base, { kind: 'window' }, reasonFields('reason.windowClosed', {}));
    }
    if (!player.isClient) {
      return Object.assign({}, base, { kind: 'not_client' }, reasonFields('reason.notClient'));
    }
    if (player.currentClubId === club.id) {
      return Object.assign({}, base, { kind: 'same_club' }, reasonFields('reason.sameClub', { player: player.name, club: club.name }));
    }

    const key = windowKey(state, window);
    if (player.movedInWindow === key) {
      return Object.assign({}, base, { kind: 'moved' }, reasonFields('reason.moved'));
    }
    if (!isTierUnlocked(state, club.leagueTier)) {
      const required = getTierUnlockRequirement(club.leagueTier) || 0;
      return Object.assign({}, base, { kind: 'tier_locked' },
        reasonFields('reason.tierLocked', { tier: club.leagueTier, required: required }));
    }
    const previous = player.rejectedBy[key] && player.rejectedBy[key][club.id];
    if (previous) {
      const fields = previous.reasonKey
        ? reasonFields(previous.reasonKey, previous.reasonParams)
        : { reason: previous.reason || '' };
      return Object.assign({}, base, { kind: previous.kind, alreadyRejected: true }, fields);
    }

    const evaluation = evaluateMove(state, player, club, window);
    if (!evaluation.accepted) {
      if (!player.rejectedBy[key]) player.rejectedBy[key] = {};
      player.rejectedBy[key][club.id] = {
        kind: evaluation.kind,
        reasonKey: evaluation.reasonKey,
        reasonParams: evaluation.reasonParams,
        season: state.season,
        week: state.week,
      };
      addLog(state, 'reject', 'log.rejected', {
        club: club.name,
        player: player.name,
        reasonKey: evaluation.reasonKey,
        reasonParams: evaluation.reasonParams,
      });
      return Object.assign({}, base, {
        kind: evaluation.kind,
        reason: evaluation.reason,
        reasonKey: evaluation.reasonKey,
        reasonParams: evaluation.reasonParams,
        fee: evaluation.fee,
        wage: evaluation.wage,
        commission: evaluation.commission,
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
      let raw = localStorage.getItem(C.SAVE_KEY);
      let legacyKey = null;
      if (!raw) {
        const legacyKeys = C.LEGACY_SAVE_KEYS || [];
        for (let i = 0; i < legacyKeys.length; i++) {
          const candidate = localStorage.getItem(legacyKeys[i]);
          if (candidate) { raw = candidate; legacyKey = legacyKeys[i]; break; }
        }
      }
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const legacyVersion = legacyKey ? 2 : null;
      if (!parsed || (parsed.version !== C.VERSION && parsed.version !== legacyVersion)) return null;
      if (!parsed.clubs || !parsed.players || !Array.isArray(parsed.clients) || !Array.isArray(parsed.search)) return null;
      if (!D.COUNTRIES.some(function (c) { return c.id === parsed.countryId; })) return null;
      // Older saves predate agency upgrades; they start at Level 1.
      if (!parsed.upgrades || typeof parsed.upgrades !== 'object') parsed.upgrades = {};
      parsed.upgrades.office = clampLevel(parsed.upgrades.office, C.UPGRADES.OFFICE.MAX_LEVEL);
      parsed.upgrades.scouts = clampLevel(parsed.upgrades.scouts, C.UPGRADES.SCOUTS.MAX_LEVEL);
      if (legacyKey) {
        parsed.version = C.VERSION;
        try {
          localStorage.setItem(C.SAVE_KEY, JSON.stringify(parsed));
          localStorage.removeItem(legacyKey);
        } catch (err) { /* keep playing even if write-back fails */ }
      }
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function clearSavedState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(C.SAVE_KEY);
      const legacyKeys = C.LEGACY_SAVE_KEYS || [];
      for (let i = 0; i < legacyKeys.length; i++) localStorage.removeItem(legacyKeys[i]);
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
    // career ladder / league access
    getTierUnlockRequirement: getTierUnlockRequirement,
    getBestTier: getBestTier,
    isTierUnlocked: isTierUnlocked,
    getUnlockedTiers: getUnlockedTiers,
    getNextUnlock: getNextUnlock,
    getAccessInfo: getAccessInfo,
    // agency upgrades
    getUpgradeLevel: getUpgradeLevel,
    getClientCap: getClientCap,
    getUpgradeCost: getUpgradeCost,
    getScoutAbilityShift: getScoutAbilityShift,
    getScoutAbilityRange: getScoutAbilityRange,
    getScoutRecommendedTier: getScoutRecommendedTier,
    canUpgrade: canUpgrade,
    upgradeAgency: upgradeAgency,
    getUpgradesInfo: getUpgradesInfo,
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
    logText: logText,
    // persistence
    saveState: saveState,
    loadState: loadState,
    clearSavedState: clearSavedState,
  };
})();
