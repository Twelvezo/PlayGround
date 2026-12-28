/*
 * TOUCHLINE — localization (English / Russian).
 * All interface strings and engine-generated messages live here.
 */
window.TL = window.TL || {};
(function () {
  'use strict';

  const C = TL.CONFIG || {};
  const SUPPORTED = C.LANGUAGES || ['en', 'ru'];
  const LANG_KEY = C.LANGUAGE_KEY || 'touchline.language.v1';

  const DICTS = {
    // =======================================================================
    // ENGLISH
    // =======================================================================
    en: {
      'meta.title': 'Touchline — Football Agent',
      'meta.description': 'Touchline — a football agent management game. Sign clients and negotiate moves across a 52-week season.',
      'brand.sub': 'FOOTBALL AGENT',

      'common.close': 'Close',
      'common.cancel': 'Cancel',
      'common.done': 'Done',
      'common.skip': 'Skip',
      'common.rules': 'Rules',
      'common.newCareer': 'New career',
      'common.freeAgent': 'Free Agent',
      'common.ovr': 'OVR',
      'common.value': 'Value',
      'common.wage': 'Wage',
      'common.contract': 'Contract',
      'common.unattached': 'Unattached',
      'common.contractEnds': 'Ends S{n}',
      'common.tier': 'Tier {n}',
      'common.langSwitch': 'Switch language to Russian',
      'common.perWeek': '/wk',

      'window.summer.name': 'Summer Window',
      'window.winter.name': 'Winter Window',

      'unit.leagues': { one: '{n} league', other: '{n} leagues' },
      'unit.clubs': { one: '{n} club', other: '{n} clubs' },
      'unit.clients': { one: '{n} client', other: '{n} clients' },
      'unit.newcomers': { one: '{n} newcomer', other: '{n} newcomers' },
      'unit.newFreeAgents': { one: '{n} new free agent', other: '{n} new free agents' },
      'unit.transfers': { one: '{n} transfer', other: '{n} transfers' },
      'unit.moreTransfers': { one: '{n} more transfer', other: '{n} more transfers' },
      'unit.weeks': { one: '{n} week', other: '{n} weeks' },
      'unit.weeksLeft': { one: '{n} week left', other: '{n} weeks left' },
      'unit.inWeeks': { one: 'in {n} week', other: 'in {n} weeks' },
      'unit.age': { one: '{n} yr', other: '{n} yrs' },
      'group.GK': { one: 'goalkeeper', other: 'goalkeepers' },
      'group.DF': { one: 'defender', other: 'defenders' },
      'group.MF': { one: 'midfielder', other: 'midfielders' },
      'group.FW': { one: 'forward', other: 'forwards' },

      'pos.GK': 'Goalkeeper',
      'pos.CB': 'Centre-Back',
      'pos.LB': 'Left-Back',
      'pos.RB': 'Right-Back',
      'pos.DM': 'Defensive Midfielder',
      'pos.CM': 'Central Midfielder',
      'pos.AM': 'Attacking Midfielder',
      'pos.LW': 'Left Winger',
      'pos.RW': 'Right Winger',
      'pos.ST': 'Striker',

      'country.england': 'England',
      'country.spain': 'Spain',
      'country.italy': 'Italy',
      'country.germany': 'Germany',
      'country.france': 'France',
      'country.brazil': 'Brazil',

      'nat.ENG': 'England',
      'nat.ESP': 'Spain',
      'nat.ITA': 'Italy',
      'nat.GER': 'Germany',
      'nat.FRA': 'France',
      'nat.BRA': 'Brazil',
      'nat.POR': 'Portugal',
      'nat.NED': 'Netherlands',
      'nat.ARG': 'Argentina',
      'nat.BEL': 'Belgium',
      'nat.CRO': 'Croatia',
      'nat.NGA': 'Nigeria',
      'nat.SEN': 'Senegal',
      'nat.JPN': 'Japan',
      'nat.USA': 'United States',
      'nat.COL': 'Colombia',
      'nat.MAR': 'Morocco',
      'nat.DEN': 'Denmark',

      // ---------- Setup ----------
      'setup.eyebrow': 'Agent career mode',
      'setup.title1a': 'Own the',
      'setup.title1b': 'window.',
      'setup.title2a': 'Build the',
      'setup.title2b': 'agency.',
      'setup.lead': function (v) {
        return 'Scout free agents, sign them as your clients and negotiate moves to clubs across a ' + v.weeks + '-week season. Start in the bottom division and climb the pyramid.';
      },
      'setup.point1.title': 'Scout & sign',
      'setup.point1.text': 'New free agents arrive when a window opens. Sign them as agency clients.',
      'setup.point2.title': 'Negotiate moves',
      'setup.point2.text': function (v) {
        return 'Pitch clients to clubs and earn a ' + v.rate + '% commission on every agreed deal.';
      },
      'setup.point3.title': 'Climb from the bottom',
      'setup.point3.text': 'You start with access to the bottom division only. Complete transfers to unlock the leagues above.',
      'setup.rulesLink': 'Read the simplified transfer rules',
      'setup.step': 'New career',
      'setup.title': 'Set up your agency',
      'setup.subtitle': function (v) {
        return 'Choose where you want to work and who you represent. You start at Season ' + v.season + ', Week ' + v.week + ' with access to the bottom division.';
      },
      'setup.country': 'Country',
      'setup.agentName': 'Agent name',
      'setup.agentPlaceholder': 'e.g. Alex Morgan',
      'setup.agentError': 'Enter an agent name to start your career.',
      'setup.leagues': 'Number of leagues',
      'setup.fixed': 'Fixed for this version',
      'setup.leaguesHint': function (v) {
        return 'Each country has ' + tp('unit.leagues', v.leagues) + ', from the top flight down to the bottom division. You start with access to ' + v.bottomTier + ' only.';
      },
      'setup.start': 'Start career',
      'setup.saves': 'Progress saves automatically in this browser.',
      'setup.andMore': 'and more',

      // ---------- Dashboard ----------
      'hero.season': 'Season {n}',
      'hero.week': 'Week {n}',
      'window.pillOpen': 'Transfer window OPEN',
      'window.pillClosed': 'Transfer window CLOSED',
      'window.closesThisWeek': 'Closes after this week (Week {week})',
      'window.closesAfter': 'Closes after Week {week} · {left}',
      'window.opensAt': 'Opens Season {season} · Week {week} ({window}, {when})',
      'window.opensNextSeason': 'Opens at the start of next season',
      'hero.windowOpenDetail': function (v) {
        return t('window.' + v.windowId + '.name') + ' · ' + v.detail;
      },
      'btn.search': 'Player Search',
      'btn.next': 'Next Week',
      'preview.base': 'Season {season} · Week {week}',
      'preview.opening': '{base} — {window} opens',
      'preview.windowOpens': '{base} — window opens',
      'preview.windowCloses': '{base} — window closes',
      'preview.newSeason': '{base} — new season',
      'timeline.label': 'Wk {n}',
      'timeline.window': '{window} · Wk {start}–{end}',
      'timeline.current': 'Current week',

      'stats.clients': 'Clients',
      'stats.commission': 'Commission earned',
      'stats.transfers': 'Transfers brokered',
      'stats.newcomers': 'Newcomers in search',

      'access.title': 'League access',
      'access.tierOpen': '{tier} · Open',
      'access.tierLocked': function (v) {
        return t('common.tier', { n: v.n }) + ' · needs ' + tp('unit.transfers', v.required);
      },
      'access.next': 'Next unlock: {tier} — {remaining}',
      'access.all': 'All leagues unlocked',

      // ---------- Agency upgrades ----------
      'upgrades.title': 'Agency upgrades',
      'upgrades.sub': 'Reinvest commission to expand your office and scouting network.',
      'upgrades.level': 'Level {level}/{max}',
      'upgrades.upgrade': 'Upgrade',
      'upgrades.maxed': 'Max level',
      'upgrades.complete': 'Fully upgraded',
      'upgrades.need': 'Need {amount} more',
      'upgrades.office.name': 'Office',
      'upgrades.office.desc': 'Expand the office to represent more clients at once.',
      'upgrades.office.effect': 'Client limit: {cap}',
      'upgrades.office.next': function (v) {
        return 'Next level: ' + tp('unit.clients', v.cap);
      },
      'upgrades.scouts.name': 'Scouts',
      'upgrades.scouts.desc': 'Better scouts uncover stronger free agents in future windows.',
      'upgrades.scouts.effect': 'Newcomers fit Tier {tier} · OVR {min}–{max}',
      'upgrades.scouts.next': 'Next level: Tier {tier} · OVR {min}–{max}',

      // ---------- Activity & footer ----------
      'activity.title': 'Activity',
      'activity.sub': 'Latest moves from your agency.',
      'activity.time': 'S{season} · W{week}',
      'footer.tagline': 'Touchline MVP · Simplified transfer rules',
      'footer.link': 'How transfers work',

      // ---------- Clients ----------
      'clients.title': 'Your Clients',
      'clients.sub': 'Players you represent. Send them to clubs while the transfer window is open.',
      'clients.emptyTitle': 'No clients yet',
      'clients.emptyText': 'Open Player Search, sign a free agent as your client, then send them to a club when the window is open.',
      'clients.openSearch': 'Open Player Search',
      'client.viewAria': 'View {name} details',
      'client.send': 'Send to club',
      'client.moved': 'Moved this window',
      'client.eligible': 'Eligible to move',
      'client.oneMove': 'One move per window',
      'client.windowClosed': 'Window closed',
      'client.meta': '{position} · {age} · {natCode} {natName}',

      // ---------- Search ----------
      'search.title': 'Player Search',
      'search.sub': 'Free agents currently available to sign as clients.',
      'search.newBadge': '{n} new',
      'search.emptyCard': 'No newcomers available until the next transfer window.',
      'search.nextLabel': 'Next arrivals:',
      'search.nextArrivals': '{when} · {window} {inWhen}',
      'drawer.eyebrow': 'Scout desk',
      'drawer.subtitle': {
        one: '{n} newcomer available to sign as an agency client.',
        other: '{n} newcomers available to sign as agency clients.'
      },
      'drawer.subtitleEmpty': 'Current newcomers will appear here.',
      'drawer.closeAria': 'Close Player Search',
      'drawer.note': '“Sign as client” adds a player to your agency roster. It does <strong>not</strong> place them at a club — use <strong>Send to club</strong> during an open transfer window to negotiate a move.',
      'drawer.emptySub': 'Newcomers only arrive at the start of a career and on the opening week of each transfer window.',
      'drawer.roster': 'Clients: {count}/{cap}',
      'drawer.rosterFull': 'Client roster is full ({count}/{cap}). Upgrade the Office on the dashboard to sign more newcomers.',
      'teaser.highCeiling': 'High ceiling',
      'teaser.room': 'Room to grow',
      'teaser.prospect': 'Prospect',
      'teaser.ready': 'Ready now',
      'teaser.meta': '{teaser} · Value {value}',

      // ---------- Player modal ----------
      'player.eyebrowNewcomer': 'Newcomer · Free agent',
      'player.eyebrowClient': 'Client · {where}',
      'player.closeAria': 'Close player details',
      'player.currentClub': 'Current club',
      'player.contractStatus': 'Contract status',
      'player.contractUntil': 'Under contract until end of Season {season} · {wage}',
      'player.freeUnattached': 'Free Agent — unattached',
      'player.ability': 'Ability',
      'player.ratingElite': 'Elite',
      'player.ratingVeryGood': 'Very good',
      'player.ratingSolid': 'Solid',
      'player.ratingDeveloping': 'Developing',
      'player.potential': 'Potential',
      'player.growthRoom': '+{gap} growth room',
      'player.atCeiling': 'At ceiling',
      'player.fitness': 'Fitness',
      'player.matchSharp': 'Match sharp',
      'player.goodCondition': 'Good condition',
      'player.building': 'Building minutes',
      'player.marketValue': 'Market value',
      'player.marketValueSub': 'Open market estimate',
      'player.wageDemand': 'Wage demand',
      'player.wageAskSub': 'Weekly wage ask',
      'player.askingFee': 'Asking fee',
      'player.askFeeClub': 'Transfer fee to the club',
      'player.askFeeFree': 'Signing-on fee as free agent',
      'player.scoutHead': 'Scouting summary',
      'player.statusEligible': 'Eligible to move',
      'player.statusEligibleClub': 'The window is open. Send {player} to a club other than {club} to negotiate a move.',
      'player.statusEligibleFree': 'Free agent and available to clubs. Choose a club to open negotiations.',
      'player.statusMoved': 'Moved this window',
      'player.statusMovedLast': '{player} joined {club} in Season {season} · Week {week}. ',
      'player.statusMovedRule': 'A player can make at most one transfer per window.',
      'player.statusLocked': 'Transfers locked',
      'player.footSignNote': 'Signing makes {player} your client. It does not place him at a club.',
      'player.sign': 'Sign as client',
      'player.rosterFullTitle': 'Client roster full',
      'player.rosterFullText': 'Your agency can represent {count}/{cap} clients. Upgrade the Office to hire more players.',
      'player.rosterFullBtn': 'Client limit reached',
      'player.footRosterFull': 'Roster full — upgrade the Office from the dashboard to sign {player}.',
      'player.footAllowed': 'Window open — {player} can be offered to clubs.',

      // ---------- Scouting ----------
      'scout.line.GK': 'Commanding shot-stopper who dominates his box and starts attacks calmly.',
      'scout.line.CB': 'Composed ball-playing centre-back who reads danger early and wins his duels.',
      'scout.line.LB': 'Energetic left-back who overlaps relentlessly and delivers early crosses.',
      'scout.line.RB': 'Energetic right-back who overlaps relentlessly and delivers early crosses.',
      'scout.line.DM': 'Disciplined screen in front of the back line who breaks up play and keeps possession ticking.',
      'scout.line.CM': 'Box-to-box engine with a wide range of passing and a real appetite for the press.',
      'scout.line.AM': 'Creative spark between the lines, always looking for the killer pass.',
      'scout.line.LW': 'Direct left winger with quick feet, capable of beating his man on either side.',
      'scout.line.RW': 'Direct right winger with quick feet, capable of beating his man on either side.',
      'scout.line.ST': 'Instinctive striker who lives on the shoulder of the last defender and finishes sharply.',
      'scout.traj.WONDERKID': 'A genuine wonderkid — raw, but with a ceiling few can match.',
      'scout.traj.HIGH_POTENTIAL': 'Has the tools to develop into a starting-calibre player with the right move.',
      'scout.traj.YOUNG': 'Still learning the senior game; a patient club will be rewarded.',
      'scout.traj.PRIME': 'Approaching his peak years and ready to make an immediate impact.',
      'scout.traj.VETERAN': 'An experienced head who brings leadership and composure to a dressing room.',

      // ---------- Negotiation ----------
      'nego.closeAria': 'Close negotiation',
      'nego.title': 'Negotiate a move',
      'nego.sub': "Choose a club for {player}. Each club weighs its budget, squad need, the player's ability and the deal terms — and the player must agree to the move.",
      'nego.askingFee': 'Asking fee',
      'nego.wageDemand': 'Wage demand',
      'nego.yourCommission': 'Your commission',
      'nego.bannerTitle': 'Move rejected by {club}',
      'nego.bannerStays': 'No transfer was completed. {player} stays at {club}.',
      'nego.bannerFree': 'No transfer was completed. {player} remains a free agent.',
      'nego.rulesStrong': 'Simplified transfer rules:',
      'nego.rulesText': 'one move per player per window; the player and club must both consent; the club needs budget, wage room and squad space; a rejected club ends talks for this player this window.',
      'nego.groupCount': '{n} clubs',
      'nego.lockedTitle': 'League locked',
      'nego.lockedText': function (v) {
        return 'Complete ' + tp('unit.transfers', v.required != null ? v.required : v.count) + ' to unlock this league.';
      },
      'nego.prestige': 'Prestige {n}',
      'nego.need': 'Need: {level} · {count} {group} (target {target})',
      'need.high': 'High',
      'need.medium': 'Medium',
      'need.low': 'Low',
      'nego.budget': 'Budget',
      'nego.wageRoom': 'Wage room',
      'nego.squad': 'Squad',
      'nego.warnSquad': 'Squad full',
      'nego.warnFee': 'Fee above budget',
      'nego.warnWage': 'Wage room short',
      'nego.currentClub': 'Current club',
      'nego.rejected': 'Rejected',
      'nego.propose': 'Propose move',
      'nego.talksEnded': 'Talks ended this window',
      'nego.footOpen': '{window} is open — {detail}.',
      'nego.footClosed': 'The transfer window is closed.',

      // ---------- Success modal ----------
      'success.eyebrow': 'Transfer agreed',
      'success.title': 'Deal done!',
      'success.lead': '<strong>{player}</strong> has joined <strong>{club}</strong>.',
      'success.fee': 'Transfer fee',
      'success.signingFee': 'Signing-on fee',
      'success.wage': 'Weekly wage',
      'success.commission': 'Your commission ({rate}%)',
      'success.contract': 'Contract until',
      'success.contractValue': 'End of Season {season}',
      'success.noteFrom': '{player} has moved from {from} to {to}. The commission has been added to your balance. One move per player per window.',
      'success.noteFree': '{player} has moved from free agency to {to}. The commission has been added to your balance. One move per player per window.',
      'success.unlocked': 'New league unlocked: {tier}',
      'success.done': 'Done',

      // ---------- Rules modal ----------
      'rules.closeAria': 'Close rules',
      'rules.eyebrow': 'How it works',
      'rules.title': 'Simplified transfer rules',
      'rules.lead': 'This version uses a simplified take on real-world transfer rules. No loans, international clearance, release clauses or complex contract law.',
      'rules.1.title': 'Sign clients, not transfers',
      'rules.1.text': 'Free-agent newcomers appear in Player Search. “Sign as client” adds a player to your agency roster — it does not register them to a club.',
      'rules.2.title': 'Newcomers arrive on a schedule',
      'rules.2.text': function (v) {
        return 'Exactly ' + v.count + ' appear at career start and on the opening week of each transfer window. Nobody new arrives at any other time.';
      },
      'rules.3.title': 'Only move players in an open window',
      'rules.3.text': 'A player can only move during an open transfer window. Transfers are disabled while the window is closed.',
      'rules.4.title': 'The player must consent',
      'rules.4.text': 'A player can decline a move that does not match their ambition, even if the club is interested.',
      'rules.5.title': 'The club must consent',
      'rules.5.text': "The club weighs its transfer budget, wage room, squad space, squad need, the player's ability and the fee/wage — plus a random negotiation factor.",
      'rules.6.title': 'One move per player per window',
      'rules.6.text': 'Once a player completes a transfer, they cannot move again until a later transfer window.',
      'rules.7.title': 'One club at a time',
      'rules.7.text': 'A player cannot be registered to two clubs at once. Moving from a club removes them from that squad and adds them to the new one.',
      'rules.8.title': 'Start at the bottom',
      'rules.8.text': function (v) {
        return 'You begin with access to the bottom division only. Complete transfers to unlock higher leagues: ' + v.tiers + '.';
      },
      'rules.9.title': 'Commission',
      'rules.9.text': function (v) {
        return 'On a completed move the agency earns ' + v.rate + '% of the agreed fee. Free agents command a signing-on fee of ' + v.free + '% of market value; contracted players cost their full market value.';
      },
      'rules.10.title': 'Upgrade your agency',
      'rules.10.text': function (v) {
        return 'Spend commission on two upgrades: the Office raises your client limit (you start with ' + tp('unit.clients', v.officeStart) + '), and the Scouts improve future free agents. Scout Level 1 newcomers are ready for the bottom division; each level up prepares them for a higher tier.';
      },
      'rules.windowsTitle': 'Transfer windows (each season lasts {weeks})',
      'rules.windowItem': '{window}: Weeks {start}–{end} (transfers enabled)',
      'rules.windowsNote': 'Rejected clubs end talks for that player for the rest of the window — you can still try another club.',
      'rules.foot': 'Each season is {weeks} long. When Week {last} ends, the next season starts at Week {start} and the {window} reopens.',
      'rules.gotIt': 'Got it',

      // ---------- New career confirm ----------
      'confirm.closeAria': 'Close',
      'confirm.title': 'Start a new career?',
      'confirm.body': 'This will discard your current agency, clients, transfers, upgrades and commission, and return you to the setup screen.',
      'confirm.start': 'Start new career',

      // ---------- Toasts ----------
      'toast.welcome': function (v) {
        return 'Welcome, ' + v.name + '. Waiting in Player Search: ' + v.agents + '.';
      },
      'toast.signed': '{player} is now your client. Send the player to a club while the window is open.',
      'toast.skipped': 'Skipped {player}.',
      'toast.unavailable': 'That player is no longer available.',
      'toast.transfer': 'Transfer completed — {commission} commission earned.',
      'toast.transferUnlock': 'Transfer completed — {commission} commission earned. {tier} unlocked!',
      'toast.upgradedOffice': 'Office upgraded to Level {level} — client limit is now {cap}.',
      'toast.upgradedScouts': 'Scouts upgraded to Level {level} — newcomers now fit Tier {tier} (OVR {min}–{max}).',
      'toast.arrivals': 'Player Search updated: {count}.',
      'toast.season': 'Season {season} begins.',
      'toast.windowOpen': '{window} is now open. Transfers are enabled.',
      'toast.windowClosed': '{window} has closed. Transfers are locked.',

      // ---------- Engine log ----------
      'log.newAgency': function (v) {
        return v.name + ' opens a new agency in ' + t('country.' + v.countryId) + '.';
      },
      'log.windowOpen': function (v) {
        return t('window.' + v.windowId + '.name') + ' is open (Weeks ' + v.start + '–' + v.end + '). Transfers are enabled.';
      },
      'log.arrivals': function (v) {
        return tp('unit.newcomers', v.count) + ' ' + (v.count === 1 ? 'has' : 'have') + ' arrived in Player Search.';
      },
      'log.newSeason': 'Season {season} begins. Players are a year older and club budgets have been refreshed.',
      'log.signed': function (v) {
        return 'Signed ' + v.player + ' (' + t('pos.' + v.position) + ', ' + tp('unit.age', v.age) + ') as an agency client.';
      },
      'log.skipped': 'Passed on {player} — removed from Player Search.',
      'log.officeUpgraded': 'Office upgraded to Level {level} — client limit is now {cap}.',
      'log.scoutsUpgraded': 'Scouts upgraded to Level {level} — newcomers now fit Tier {tier}.',
      'log.unlocked': function (v) {
        return 'New league access unlocked: ' + t('common.tier', { n: v.tier }) + '.';
      },
      'log.transferFrom': '{player} completed a {fee} move from {from} to {to} ({wage}/wk). Commission {commission}.',
      'log.transferFree': '{club} signed free agent {player} for a {fee} signing-on fee ({wage}/wk). Commission {commission}.',
      'log.rejected': function (v) {
        return v.club + ' rejected ' + v.player + ': ' + t(v.reasonKey, v.reasonParams);
      },
      'log.windowClosed': function (v) {
        return t('window.' + v.windowId + '.name') + ' has closed. Transfers are locked until the next window.';
      },

      // ---------- Engine reasons ----------
      'reason.notClient': 'Only agency clients can be sent to clubs.',
      'reason.unavailable': 'That move is not available.',
      'reason.rosterFull': 'Client roster is full ({count}/{cap}). Upgrade the Office to sign more players.',
      'reason.upgradeFunds': 'Not enough commission: this upgrade costs {cost}.',
      'reason.upgradeMax': 'This upgrade is already at max level.',
      'reason.upgradeInvalid': 'That upgrade is not available.',
      'reason.windowClosed': function (v) {
        const base = 'Transfers are disabled while the window is closed.';
        if (!v.season) return base;
        return base + ' Reopens Season ' + v.season + ', Week ' + v.week + ' (' + t('window.' + v.windowId + '.name') + ').';
      },
      'reason.moved': 'This player has already completed a transfer this window. A player can make at most one move per window.',
      'reason.tierLocked': function (v) {
        return t('common.tier', { n: v.tier }) + ' is locked. Complete ' + tp('unit.transfers', v.required) + ' to unlock this league.';
      },
      'reason.sameClub': '{player} already plays for {club}.',
      'reason.squadFull': 'Squad is full: {club} already have {count}/{max} registered players.',
      'reason.budgetHard': 'Transfer budget too low: {club} can afford {budget}, but the deal needs a {fee} fee.',
      'reason.wageHard': 'Wage budget too low: {club} have {room}/wk of wage room, but {player} asks for {wage}/wk.',
      'reason.noNeed': function (v) {
        return 'No squad need: ' + v.club + ' already have ' + v.count + ' ' + tp('group.' + v.group, v.count) + ' (target ' + v.target + ') and do not see ' + v.player + ' as an upgrade.';
      },
      'reason.abilityLow': 'Player not at the required level: {club} expect an ability of roughly {level}, while {player} is rated {ability}.',
      'reason.feeHigh': 'Fee too high for the budget: {fee} would use {pct}% of {club}\'s {budget} transfer budget.',
      'reason.wageHigh': 'Wage demands too high: {wage}/wk would use {pct}% of {club}\'s remaining wage room.',
      'reason.board': '{club} rejected the move: the board were not convinced by the overall package.',
      'reason.consent': 'Player declined: {player} is holding out for a bigger club than {club} (club prestige {prestige} vs. the player\'s ambition of {ambition}).',
    },

    // =======================================================================
    // РУССКИЙ
    // =======================================================================
    ru: {
      'meta.title': 'Touchline — Футбольный агент',
      'meta.description': 'Touchline — игра о футбольном агенте. Подписывай клиентов и проводи трансферы на протяжении 52-недельного сезона.',
      'brand.sub': 'ФУТБОЛЬНЫЙ АГЕНТ',

      'common.close': 'Закрыть',
      'common.cancel': 'Отмена',
      'common.done': 'Готово',
      'common.skip': 'Пропустить',
      'common.rules': 'Правила',
      'common.newCareer': 'Новая карьера',
      'common.freeAgent': 'Свободный агент',
      'common.ovr': 'ОВР',
      'common.value': 'Стоимость',
      'common.wage': 'Зарплата',
      'common.contract': 'Контракт',
      'common.unattached': 'Без клуба',
      'common.contractEnds': 'До конца S{n}',
      'common.tier': 'Дивизион {n}',
      'common.langSwitch': 'Сменить язык на английский',
      'common.perWeek': '/нед.',

      'window.summer.name': 'Летнее окно',
      'window.winter.name': 'Зимнее окно',

      'unit.leagues': { one: '{n} лига', few: '{n} лиги', many: '{n} лиг' },
      'unit.clubs': { one: '{n} клуб', few: '{n} клуба', many: '{n} клубов' },
      'unit.clients': { one: '{n} клиент', few: '{n} клиента', many: '{n} клиентов' },
      'unit.newcomers': { one: '{n} новичок', few: '{n} новичка', many: '{n} новичков' },
      'unit.newFreeAgents': { one: '{n} новый свободный агент', few: '{n} новых свободных агента', many: '{n} новых свободных агентов' },
      'unit.transfers': { one: '{n} трансфер', few: '{n} трансфера', many: '{n} трансферов' },
      'unit.moreTransfers': { one: 'ещё {n} трансфер', few: 'ещё {n} трансфера', many: 'ещё {n} трансферов' },
      'unit.weeks': { one: '{n} неделя', few: '{n} недели', many: '{n} недель' },
      'unit.weeksLeft': { one: 'осталась {n} неделя', few: 'осталось {n} недели', many: 'осталось {n} недель' },
      'unit.inWeeks': { one: 'через {n} неделю', few: 'через {n} недели', many: 'через {n} недель' },
      'unit.age': { one: '{n} год', few: '{n} года', many: '{n} лет' },
      'group.GK': { one: 'вратарь', few: 'вратаря', many: 'вратарей' },
      'group.DF': { one: 'защитник', few: 'защитника', many: 'защитников' },
      'group.MF': { one: 'полузащитник', few: 'полузащитника', many: 'полузащитников' },
      'group.FW': { one: 'нападающий', few: 'нападающих', many: 'нападающих' },

      'pos.GK': 'Вратарь',
      'pos.CB': 'Центральный защитник',
      'pos.LB': 'Левый защитник',
      'pos.RB': 'Правый защитник',
      'pos.DM': 'Опорный полузащитник',
      'pos.CM': 'Центральный полузащитник',
      'pos.AM': 'Атакующий полузащитник',
      'pos.LW': 'Левый вингер',
      'pos.RW': 'Правый вингер',
      'pos.ST': 'Нападающий',

      'country.england': 'Англия',
      'country.spain': 'Испания',
      'country.italy': 'Италия',
      'country.germany': 'Германия',
      'country.france': 'Франция',
      'country.brazil': 'Бразилия',

      'nat.ENG': 'Англия',
      'nat.ESP': 'Испания',
      'nat.ITA': 'Италия',
      'nat.GER': 'Германия',
      'nat.FRA': 'Франция',
      'nat.BRA': 'Бразилия',
      'nat.POR': 'Португалия',
      'nat.NED': 'Нидерланды',
      'nat.ARG': 'Аргентина',
      'nat.BEL': 'Бельгия',
      'nat.CRO': 'Хорватия',
      'nat.NGA': 'Нигерия',
      'nat.SEN': 'Сенегал',
      'nat.JPN': 'Япония',
      'nat.USA': 'США',
      'nat.COL': 'Колумбия',
      'nat.MAR': 'Марокко',
      'nat.DEN': 'Дания',

      // ---------- Setup ----------
      'setup.eyebrow': 'Карьера футбольного агента',
      'setup.title1a': 'Владей',
      'setup.title1b': 'окном.',
      'setup.title2a': 'Создай',
      'setup.title2b': 'агентство.',
      'setup.lead': function (v) {
        return 'Ищи свободных агентов, подписывай их как клиентов и проводи переходы в клубы на протяжении сезона из ' + v.weeks + ' недель. Начни с нижнего дивизиона и поднимайся по пирамиде.';
      },
      'setup.point1.title': 'Ищи и подписывай',
      'setup.point1.text': 'Новые свободные агенты появляются с открытием окна. Подписывай их как клиентов агентства.',
      'setup.point2.title': 'Веди переговоры',
      'setup.point2.text': function (v) {
        return 'Предлагай клиентов клубам и получай ' + v.rate + '% комиссии с каждой согласованной сделки.';
      },
      'setup.point3.title': 'Начни с нижнего дивизиона',
      'setup.point3.text': 'Сначала тебе доступен только нижний дивизион. Завершай переходы, чтобы открывать лиги выше.',
      'setup.rulesLink': 'Прочитать упрощённые правила трансферов',
      'setup.step': 'Новая карьера',
      'setup.title': 'Настрой своё агентство',
      'setup.subtitle': function (v) {
        return 'Выбери страну и имя, под которым будешь работать. Старт — Сезон ' + v.season + ', Неделя ' + v.week + ', доступен только нижний дивизион.';
      },
      'setup.country': 'Страна',
      'setup.agentName': 'Имя агента',
      'setup.agentPlaceholder': 'например, Алексей Морозов',
      'setup.agentError': 'Введи имя агента, чтобы начать карьеру.',
      'setup.leagues': 'Количество лиг',
      'setup.fixed': 'Фиксировано в этой версии',
      'setup.leaguesHint': function (v) {
        return 'В каждой стране ' + tp('unit.leagues', v.leagues) + ' — от высшего дивизиона до нижнего. На старте доступен только ' + v.bottomTier + '.';
      },
      'setup.start': 'Начать карьеру',
      'setup.saves': 'Прогресс автоматически сохраняется в этом браузере.',
      'setup.andMore': 'и другие',

      // ---------- Dashboard ----------
      'hero.season': 'Сезон {n}',
      'hero.week': 'Неделя {n}',
      'window.pillOpen': 'Трансферное окно ОТКРЫТО',
      'window.pillClosed': 'Трансферное окно ЗАКРЫТО',
      'window.closesThisWeek': 'Закроется после этой недели (Неделя {week})',
      'window.closesAfter': 'Закроется после Недели {week} · {left}',
      'window.opensAt': 'Откроется: Сезон {season} · Неделя {week} ({window}, {when})',
      'window.opensNextSeason': 'Откроется в начале следующего сезона',
      'hero.windowOpenDetail': function (v) {
        return t('window.' + v.windowId + '.name') + ' · ' + v.detail;
      },
      'btn.search': 'Поиск игроков',
      'btn.next': 'Следующая неделя',
      'preview.base': 'Сезон {season} · Неделя {week}',
      'preview.opening': '{base} — открывается {window}',
      'preview.windowOpens': '{base} — открывается окно',
      'preview.windowCloses': '{base} — окно закрывается',
      'preview.newSeason': '{base} — новый сезон',
      'timeline.label': 'Нед. {n}',
      'timeline.window': '{window} · нед. {start}–{end}',
      'timeline.current': 'Текущая неделя',

      'stats.clients': 'Клиенты',
      'stats.commission': 'Комиссионный доход',
      'stats.transfers': 'Проведено трансферов',
      'stats.newcomers': 'Новичков в поиске',

      'access.title': 'Доступ к лигам',
      'access.tierOpen': '{tier} · Открыт',
      'access.tierLocked': function (v) {
        return t('common.tier', { n: v.n }) + ' · нужно ' + tp('unit.transfers', v.required);
      },
      'access.next': 'Следующее открытие: {tier} — {remaining}',
      'access.all': 'Все лиги открыты',

      // ---------- Agency upgrades ----------
      'upgrades.title': 'Улучшения агентства',
      'upgrades.sub': 'Вкладывай комиссию в развитие офиса и скаутской сети.',
      'upgrades.level': 'Уровень {level}/{max}',
      'upgrades.upgrade': 'Улучшить',
      'upgrades.maxed': 'Макс. уровень',
      'upgrades.complete': 'Максимум',
      'upgrades.need': 'Не хватает {amount}',
      'upgrades.office.name': 'Офис',
      'upgrades.office.desc': 'Расширяй офис, чтобы вести больше клиентов одновременно.',
      'upgrades.office.effect': 'Лимит клиентов: {cap}',
      'upgrades.office.next': function (v) {
        return 'Следующий уровень: ' + tp('unit.clients', v.cap);
      },
      'upgrades.scouts.name': 'Скауты',
      'upgrades.scouts.desc': 'Лучшие скауты находят более сильных свободных агентов в будущих окнах.',
      'upgrades.scouts.effect': 'Новички для Дивизиона {tier} · ОВР {min}–{max}',
      'upgrades.scouts.next': 'Следующий уровень: Дивизион {tier} · ОВР {min}–{max}',

      // ---------- Activity & footer ----------
      'activity.title': 'Активность',
      'activity.sub': 'Последние события твоего агентства.',
      'activity.time': 'С{season} · Н{week}',
      'footer.tagline': 'Touchline MVP · Упрощённые правила трансферов',
      'footer.link': 'Как работают трансферы',

      // ---------- Clients ----------
      'clients.title': 'Твои клиенты',
      'clients.sub': 'Игроки, которых ты представляешь. Отправляй их в клубы, пока открыто трансферное окно.',
      'clients.emptyTitle': 'Клиентов пока нет',
      'clients.emptyText': 'Открой поиск игроков, подпиши свободного агента как клиента, а затем отправь его в клуб при открытом окне.',
      'clients.openSearch': 'Открыть поиск игроков',
      'client.viewAria': 'Открыть профиль: {name}',
      'client.send': 'Отправить в клуб',
      'client.moved': 'Перешёл в этом окне',
      'client.eligible': 'Можно отправить',
      'client.oneMove': 'Один переход за окно',
      'client.windowClosed': 'Окно закрыто',
      'client.meta': '{position} · {age} · {natCode} {natName}',

      // ---------- Search ----------
      'search.title': 'Поиск игроков',
      'search.sub': 'Свободные агенты, доступные для подписания в качестве клиентов.',
      'search.newBadge': '{n} новых',
      'search.emptyCard': 'Новички появятся только к следующему трансферному окну.',
      'search.nextLabel': 'Следующее пополнение:',
      'search.nextArrivals': '{when} · {window} {inWhen}',
      'drawer.eyebrow': 'Скаутский отдел',
      'drawer.subtitle': {
        one: '{n} новичок доступен для подписания в качестве клиента агентства.',
        few: '{n} новичка доступны для подписания в качестве клиентов агентства.',
        many: '{n} новичков доступны для подписания в качестве клиентов агентства.'
      },
      'drawer.subtitleEmpty': 'Здесь появятся доступные новички.',
      'drawer.closeAria': 'Закрыть поиск игроков',
      'drawer.note': '«Подписать клиентом» добавляет игрока в состав агентства. Это <strong>не</strong> устраивает его в клуб — используй <strong>Отправить в клуб</strong> при открытом трансферном окне, чтобы начать переговоры.',
      'drawer.emptySub': 'Новички появляются только в начале карьеры и на неделе открытия каждого трансферного окна.',
      'drawer.roster': 'Клиенты: {count}/{cap}',
      'drawer.rosterFull': 'Состав клиентов заполнен ({count}/{cap}). Улучши офис на панели, чтобы подписывать больше новичков.',
      'teaser.highCeiling': 'Высокий потолок',
      'teaser.room': 'Есть куда расти',
      'teaser.prospect': 'Перспективный',
      'teaser.ready': 'Готов сейчас',
      'teaser.meta': '{teaser} · Стоимость {value}',

      // ---------- Player modal ----------
      'player.eyebrowNewcomer': 'Новичок · Свободный агент',
      'player.eyebrowClient': 'Клиент · {where}',
      'player.closeAria': 'Закрыть профиль игрока',
      'player.currentClub': 'Текущий клуб',
      'player.contractStatus': 'Статус контракта',
      'player.contractUntil': 'Контракт до конца Сезона {season} · {wage}',
      'player.freeUnattached': 'Свободный агент — без клуба',
      'player.ability': 'Рейтинг',
      'player.ratingElite': 'Элита',
      'player.ratingVeryGood': 'Очень хороший',
      'player.ratingSolid': 'Крепкий',
      'player.ratingDeveloping': 'Растущий',
      'player.potential': 'Потенциал',
      'player.growthRoom': '+{gap} запас роста',
      'player.atCeiling': 'На пике',
      'player.fitness': 'Форма',
      'player.matchSharp': 'Игровая форма',
      'player.goodCondition': 'Хорошая форма',
      'player.building': 'Набирает форму',
      'player.marketValue': 'Рыночная стоимость',
      'player.marketValueSub': 'Оценка открытого рынка',
      'player.wageDemand': 'Запрос по зарплате',
      'player.wageAskSub': 'Пожелания по зарплате',
      'player.askingFee': 'Сумма сделки',
      'player.askFeeClub': 'Трансферная сумма для клуба',
      'player.askFeeFree': 'Подъёмные свободного агента',
      'player.scoutHead': 'Отчёт скаута',
      'player.statusEligible': 'Можно отправить в клуб',
      'player.statusEligibleClub': 'Окно открыто. Предложи {player} любой клуб, кроме {club}, чтобы начать переговоры.',
      'player.statusEligibleFree': 'Свободный агент, доступный клубам. Выбери клуб, чтобы начать переговоры.',
      'player.statusMoved': 'Перешёл в этом окне',
      'player.statusMovedLast': '{player} перешёл в {club} в Сезоне {season} · Неделя {week}. ',
      'player.statusMovedRule': 'Игрок может совершить не более одного перехода за окно.',
      'player.statusLocked': 'Переходы заблокированы',
      'player.footSignNote': 'Подписание делает {player} твоим клиентом. Это не устраивает его в клуб.',
      'player.sign': 'Подписать клиентом',
      'player.rosterFullTitle': 'Состав клиентов заполнен',
      'player.rosterFullText': 'Твоё агентство может вести {count}/{cap} клиентов. Улучши офис, чтобы нанимать больше игроков.',
      'player.rosterFullBtn': 'Лимит клиентов',
      'player.footRosterFull': 'Состав заполнен — улучши офис на панели, чтобы подписать {player}.',
      'player.footAllowed': 'Окно открыто — {player} можно предложить клубам.',

      // ---------- Scouting ----------
      'scout.line.GK': 'Уверенный вратарь, который доминирует в штрафной и спокойно начинает атаки.',
      'scout.line.CB': 'Хладнокровный центральный защитник, который рано читает игру и выигрывает единоборства.',
      'scout.line.LB': 'Энергичный левый защитник, который неустанно подключается к атакам и рано простреливает.',
      'scout.line.RB': 'Энергичный правый защитник, который неустанно подключается к атакам и рано простреливает.',
      'scout.line.DM': 'Дисциплинированный опорник, который разрушает атаки соперника и сохраняет владение.',
      'scout.line.CM': 'Мотор от штрафной до штрафной с широким набором передач и любовью к прессингу.',
      'scout.line.AM': 'Креативная искра между линиями, которая всегда ищет решающий пас.',
      'scout.line.LW': 'Прямолинейный левый вингер с быстрыми ногами, способный обыграть соперника с любой стороны.',
      'scout.line.RW': 'Прямолинейный правый вингер с быстрыми ногами, способный обыграть соперника с любой стороны.',
      'scout.line.ST': 'Инстинктивный форвард, который живёт на плече последнего защитника и остро завершает атаки.',
      'scout.traj.WONDERKID': 'Настоящий вундеркинд — сырой, но с потенциалом, который мало кто может повторить.',
      'scout.traj.HIGH_POTENTIAL': 'У него есть всё, чтобы при правильном переходе вырасти в игрока стартового состава.',
      'scout.traj.YOUNG': 'Ещё учится взрослому футболу; терпеливый клуб будет вознаграждён.',
      'scout.traj.PRIME': 'Приближается к пику карьеры и готов сразу приносить пользу.',
      'scout.traj.VETERAN': 'Опытный игрок, который добавит раздевалке лидерства и хладнокровия.',

      // ---------- Negotiation ----------
      'nego.closeAria': 'Закрыть переговоры',
      'nego.title': 'Переговоры о переходе',
      'nego.sub': 'Выбери клуб для игрока {player}. Каждый клуб оценивает бюджет, кадровые потребности, уровень игрока и условия сделки, а сам игрок должен согласиться на переход.',
      'nego.askingFee': 'Сумма сделки',
      'nego.wageDemand': 'Запрос по зарплате',
      'nego.yourCommission': 'Твоя комиссия',
      'nego.bannerTitle': 'Переход отклонён: {club}',
      'nego.bannerStays': 'Переход не состоялся. {player} остаётся в клубе {club}.',
      'nego.bannerFree': 'Переход не состоялся. {player} остаётся свободным агентом.',
      'nego.rulesStrong': 'Упрощённые правила трансферов:',
      'nego.rulesText': 'один переход на игрока за окно; игрок и клуб должны оба согласиться; клубу нужны бюджет, зарплатный запас и место в составе; отказавший клуб прекращает переговоры по этому игроку до конца окна.',
      'nego.groupCount': '{n} клубов',
      'nego.lockedTitle': 'Лига закрыта',
      'nego.lockedText': function (v) {
        return 'Нужно ' + tp('unit.transfers', v.required) + ', чтобы открыть эту лигу.';
      },
      'nego.prestige': 'Престиж {n}',
      'nego.need': 'Нужда: {level} · {count} {group} (цель {target})',
      'need.high': 'Высокая',
      'need.medium': 'Средняя',
      'need.low': 'Низкая',
      'nego.budget': 'Бюджет',
      'nego.wageRoom': 'Запас зарплат',
      'nego.squad': 'Состав',
      'nego.warnSquad': 'Состав заполнен',
      'nego.warnFee': 'Сумма выше бюджета',
      'nego.warnWage': 'Не хватает запаса зарплат',
      'nego.currentClub': 'Текущий клуб',
      'nego.rejected': 'Отклонено',
      'nego.propose': 'Предложить переход',
      'nego.talksEnded': 'Переговоры прекращены до конца окна',
      'nego.footOpen': '{window} открыто — {detail}.',
      'nego.footClosed': 'Трансферное окно закрыто.',

      // ---------- Success modal ----------
      'success.eyebrow': 'Трансфер согласован',
      'success.title': 'Сделка завершена!',
      'success.lead': '<strong>{player}</strong> перешёл в <strong>{club}</strong>.',
      'success.fee': 'Сумма трансфера',
      'success.signingFee': 'Подъёмные',
      'success.wage': 'Зарплата в неделю',
      'success.commission': 'Твоя комиссия ({rate}%)',
      'success.contract': 'Контракт до',
      'success.contractValue': 'Конца Сезона {season}',
      'success.noteFrom': '{player} перешёл из {from} в {to}. Комиссия зачислена на баланс. Один переход на игрока за окно.',
      'success.noteFree': '{player} перешёл из статуса свободного агента в {to}. Комиссия зачислена на баланс. Один переход на игрока за окно.',
      'success.unlocked': 'Открыт новый дивизион: {tier}',
      'success.done': 'Готово',

      // ---------- Rules modal ----------
      'rules.closeAria': 'Закрыть правила',
      'rules.eyebrow': 'Как это работает',
      'rules.title': 'Упрощённые правила трансферов',
      'rules.lead': 'В этой версии используются упрощённые правила трансферов. Без аренд, международных допусков, отступных и сложного контрактного права.',
      'rules.1.title': 'Подписывай клиентов, а не трансферы',
      'rules.1.text': 'Новые свободные агенты появляются в поиске игроков. «Подписать клиентом» добавляет игрока в состав агентства — это не регистрирует его в клубе.',
      'rules.2.title': 'Новички появляются по расписанию',
      'rules.2.text': function (v) {
        return 'Старт карьеры и неделя открытия каждого трансферного окна: ровно ' + tp('unit.newcomers', v.count) + '. В остальное время новички не появляются.';
      },
      'rules.3.title': 'Переходы только в открытое окно',
      'rules.3.text': 'Игрока можно отправить в другой клуб только при открытом трансферном окне. Пока окно закрыто, переходы недоступны.',
      'rules.4.title': 'Игрок должен согласиться',
      'rules.4.text': 'Игрок может отклонить переход, который не соответствует его амбициям, даже если клуб заинтересован.',
      'rules.5.title': 'Клуб должен согласиться',
      'rules.5.text': 'Клуб оценивает трансферный бюджет, зарплатный запас, размер состава, кадровую потребность, уровень игрока и условия сделки — плюс случайный фактор переговоров.',
      'rules.6.title': 'Один переход на игрока за окно',
      'rules.6.text': 'После завершённого перехода игрок не может снова сменить клуб до следующего трансферного окна.',
      'rules.7.title': 'Один клуб за раз',
      'rules.7.text': 'Игрок не может быть зарегистрирован в двух клубах одновременно. При переходе он снимается со старого состава и добавляется в новый.',
      'rules.8.title': 'Стартуй с нижнего дивизиона',
      'rules.8.text': function (v) {
        return 'Ты начинаешь с доступом только к нижнему дивизиону. Завершай переходы, чтобы открывать лиги выше: ' + v.tiers + '.';
      },
      'rules.9.title': 'Комиссия',
      'rules.9.text': function (v) {
        return 'С завершённого перехода агентство получает ' + v.rate + '% от согласованной суммы. Свободные агенты обходятся в подъёмные в размере ' + v.free + '% рыночной стоимости; за игроков с контрактом платится полная рыночная стоимость.';
      },
      'rules.10.title': 'Улучшай агентство',
      'rules.10.text': function (v) {
        return 'Улучшения покупаются за комиссию: «Офис» увеличивает лимит клиентов (на старте — ' + tp('unit.clients', v.officeStart) + '), а «Скауты» повышают качество будущих свободных агентов. На 1 уровне скаутов новички готовы к нижнему дивизиону, а каждый следующий уровень готовит их к более высокой лиге.';
      },
      'rules.windowsTitle': 'Трансферные окна (каждый сезон длится {weeks})',
      'rules.windowItem': '{window}: недели {start}–{end} (переходы разрешены)',
      'rules.windowsNote': 'Отказавший клуб прекращает переговоры по этому игроку до конца окна — можно попробовать другой клуб.',
      'rules.foot': 'Каждый сезон длится {weeks}. Когда заканчивается Неделя {last}, начинается новый сезон с Недели {start} и снова открывается {window}.',
      'rules.gotIt': 'Понятно',

      // ---------- New career confirm ----------
      'confirm.closeAria': 'Закрыть',
      'confirm.title': 'Начать новую карьеру?',
      'confirm.body': 'Текущее агентство, клиенты, трансферы, улучшения и комиссия будут удалены. Ты вернёшься к экрану настройки.',
      'confirm.start': 'Начать заново',

      // ---------- Toasts ----------
      'toast.welcome': function (v) {
        return 'Добро пожаловать, ' + v.name + '. В поиске игроков тебя ждут: ' + v.agents + '.';
      },
      'toast.signed': 'Теперь {player} — твой клиент. Отправь игрока в клуб, пока открыто трансферное окно.',
      'toast.skipped': 'Игрок {player} пропущен.',
      'toast.unavailable': 'Этот игрок больше недоступен.',
      'toast.transfer': 'Трансфер завершён — комиссия {commission} зачислена.',
      'toast.transferUnlock': 'Трансфер завершён — комиссия {commission} зачислена. Открыт {tier}!',
      'toast.upgradedOffice': 'Офис улучшен до уровня {level} — лимит клиентов теперь {cap}.',
      'toast.upgradedScouts': 'Скауты улучшены до уровня {level} — новички теперь для Дивизиона {tier} (ОВР {min}–{max}).',
      'toast.arrivals': 'Поиск игроков обновлён: {count}.',
      'toast.season': 'Начинается Сезон {season}.',
      'toast.windowOpen': '{window} открыто. Переходы разрешены.',
      'toast.windowClosed': '{window} закрыто. Переходы заблокированы.',

      // ---------- Engine log ----------
      'log.newAgency': function (v) {
        return v.name + ' открывает новое агентство: ' + t('country.' + v.countryId) + '.';
      },
      'log.windowOpen': function (v) {
        return t('window.' + v.windowId + '.name') + ' открыто (недели ' + v.start + '–' + v.end + '). Переходы разрешены.';
      },
      'log.arrivals': function (v) {
        return tp('unit.newcomers', v.count) + ' в поиске игроков.';
      },
      'log.newSeason': 'Начинается Сезон {season}. Игроки стали на год старше, а бюджеты клубов обновлены.',
      'log.signed': function (v) {
        return 'Подписан клиент: ' + v.player + ' (' + t('pos.' + v.position) + ', ' + tp('unit.age', v.age) + ').';
      },
      'log.skipped': 'Игрок {player} пропущен и удалён из поиска.',
      'log.officeUpgraded': 'Офис улучшен до уровня {level} — лимит клиентов теперь {cap}.',
      'log.scoutsUpgraded': 'Скауты улучшены до уровня {level} — новички теперь для Дивизиона {tier}.',
      'log.unlocked': function (v) {
        return 'Открыт доступ к новому дивизиону: ' + t('common.tier', { n: v.tier }) + '.';
      },
      'log.transferFrom': '{player} завершил переход за {fee} из {from} в {to} ({wage} в неделю). Комиссия: {commission}.',
      'log.transferFree': '{club} подписал свободного агента {player} с подъёмными {fee} ({wage} в неделю). Комиссия: {commission}.',
      'log.rejected': function (v) {
        return v.club + ' отклонил переход игрока ' + v.player + ': ' + t(v.reasonKey, v.reasonParams);
      },
      'log.windowClosed': function (v) {
        return t('window.' + v.windowId + '.name') + ' закрыто. Переходы заблокированы до следующего окна.';
      },

      // ---------- Engine reasons ----------
      'reason.notClient': 'В клубы можно отправлять только клиентов агентства.',
      'reason.unavailable': 'Этот переход недоступен.',
      'reason.rosterFull': 'Состав клиентов заполнен ({count}/{cap}). Улучши офис, чтобы подписывать больше игроков.',
      'reason.upgradeFunds': 'Недостаточно комиссии: улучшение стоит {cost}.',
      'reason.upgradeMax': 'Это улучшение уже максимального уровня.',
      'reason.upgradeInvalid': 'Это улучшение недоступно.',
      'reason.windowClosed': function (v) {
        const base = 'Переходы недоступны, пока окно закрыто.';
        if (!v.season) return base;
        return base + ' Откроется: Сезон ' + v.season + ', Неделя ' + v.week + ' (' + t('window.' + v.windowId + '.name') + ').';
      },
      'reason.moved': 'Этот игрок уже совершил переход в этом окне. За одно окно игрок может сменить клуб только один раз.',
      'reason.tierLocked': function (v) {
        return t('common.tier', { n: v.tier }) + ' закрыт. Нужно ' + tp('unit.transfers', v.required) + ', чтобы открыть эту лигу.';
      },
      'reason.sameClub': '{player} уже выступает за {club}.',
      'reason.squadFull': 'Состав заполнен: в {club} уже {count}/{max} зарегистрированных игроков.',
      'reason.budgetHard': 'Слишком мал трансферный бюджет: {club} может позволить себе {budget}, а сделка требует {fee}.',
      'reason.wageHard': 'Слишком мал зарплатный бюджет: у {club} свободно {room} в неделю, а {player} просит {wage} в неделю.',
      'reason.noNeed': function (v) {
        return 'Нет кадровой потребности: в ' + v.club + ' уже ' + v.count + ' ' + tp('group.' + v.group, v.count) + ' (цель — ' + v.target + '), и ' + v.player + ' не считается усилением.';
      },
      'reason.abilityLow': 'Игрок не дотягивает до нужного уровня: {club} ожидает рейтинг около {level}, а рейтинг {player} — {ability}.',
      'reason.feeHigh': 'Сумма слишком велика для бюджета: {fee} — это {pct}% трансферного бюджета {club} ({budget}).',
      'reason.wageHigh': 'Слишком высокие запросы по зарплате: {wage} в неделю — это {pct}% оставшегося зарплатного запаса {club}.',
      'reason.board': '{club} отклонил переход: руководство не убедили общие условия сделки.',
      'reason.consent': 'Игрок отказался: {player} рассчитывает на клуб крупнее, чем {club} (престиж клуба {prestige} против амбиций игрока {ambition}).',
    },
  };

  function pluralCategory(lang, n) {
    n = Math.abs(Number(n) || 0);
    if (lang === 'ru') {
      const a = n % 100;
      const b = n % 10;
      if (a > 10 && a < 20) return 'many';
      if (b > 1 && b < 5) return 'few';
      if (b === 1) return 'one';
      return 'many';
    }
    return n === 1 ? 'one' : 'other';
  }

  function interpolate(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (m, key) {
      return vars && vars[key] != null ? String(vars[key]) : m;
    });
  }

  function raw(lang, key, vars, n) {
    let entry = DICTS[lang] ? DICTS[lang][key] : undefined;
    if (entry == null) entry = DICTS.en[key];
    if (entry == null) return key;
    if (typeof entry === 'object') {
      const cat = pluralCategory(lang, n == null ? 2 : n);
      entry = entry[cat] != null ? entry[cat] : (entry.other != null ? entry.other : (entry.many != null ? entry.many : entry.one));
    }
    if (typeof entry === 'function') return entry(vars || {});
    return interpolate(entry, vars);
  }

  const api = {
    lang: 'en',
    supported: SUPPORTED,
    t: function (key, vars) {
      return raw(api.lang, key, vars, vars && vars.n != null ? vars.n : undefined);
    },
    tp: function (key, n, vars) {
      const merged = Object.assign({}, vars || {}, { n: n });
      return raw(api.lang, key, merged, n);
    },
    setLang: function (lang) {
      if (SUPPORTED.indexOf(lang) === -1) return false;
      api.lang = lang;
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_KEY, lang);
      } catch (err) { /* ignore */ }
      api.applyDocument();
      return true;
    },
    toggle: function () {
      return api.setLang(api.lang === 'en' ? 'ru' : 'en');
    },
    getLang: function () { return api.lang; },
    applyDocument: function () {
      if (typeof document === 'undefined') return;
      document.documentElement.lang = api.lang;
      document.title = api.t('meta.title');
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', api.t('meta.description'));
    }
  };

  function t(key, vars) { return api.t(key, vars); }
  function tp(key, n, vars) { return api.tp(key, n, vars); }

  let initial = C.DEFAULT_LANGUAGE || 'en';
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(LANG_KEY);
      if (stored && SUPPORTED.indexOf(stored) !== -1) initial = stored;
    }
  } catch (err) { /* ignore */ }
  api.lang = initial;
  api.applyDocument();

  TL.I18N = api;
  TL.t = api.t;
  TL.tp = api.tp;
})();
