/*
 * TOUCHLINE — single source of truth for every game rule and tunable value.
 * Data (countries, leagues, clubs, names) lives in js/data.js.
 */
window.TL = window.TL || {};

TL.CONFIG = {
  VERSION: 3,
  SAVE_KEY: 'touchline.career.v3',
  LEGACY_SAVE_KEYS: ['touchline.career.v2'],
  LANGUAGE_KEY: 'touchline.language.v1',
  DEFAULT_LANGUAGE: 'en',
  LANGUAGES: ['en', 'ru'],
  LOG_LIMIT: 60,

  // ---------- Setup / calendar ----------
  SEASON_WEEKS: 52,
  LEAGUES_COUNT: 4, // four-tier pyramid: top flight down to the bottom division
  START_SEASON: 1,
  START_WEEK: 1,
  DEFAULT_AGENT_NAME: 'Alex Morgan',
  AGENT_NAME_MAX: 28,
  STARTING_MONEY: 0,

  // ---------- Agent career ladder ----------
  // The agent starts with access only to the bottom division (highest tier
  // number). Completing transfers unlocks the leagues above.
  AGENT: {
    START_TIER: 4,
    TIER_UNLOCKS: [
      { tier: 3, transfers: 1 },
      { tier: 2, transfers: 3 },
      { tier: 1, transfers: 6 },
    ],
  },

  // ---------- Agency upgrades ----------
  // Both tracks are paid for with earned commission. Costs list the price of
  // each step up: COSTS[0] takes level 1 to level 2, and so on.
  UPGRADES: {
    OFFICE: {
      MAX_LEVEL: 5,
      START_CLIENTS: 3, // client roster at Level 1
      CLIENTS_PER_LEVEL: 2, // each Office level adds this many client slots
      COSTS: [40000, 110000, 280000, 650000],
    },
    SCOUTS: {
      MAX_LEVEL: 4,
      ABILITY_PER_LEVEL: 7, // newcomer ability shift above Level 1
      COSTS: [50000, 150000, 400000],
    },
  },

  // Transfer windows repeat every season. Opening weeks are derived from startWeek.
  TRANSFER_WINDOWS: [
    { id: 'summer', name: 'Summer Window', shortName: 'Summer', startWeek: 1, endWeek: 4 },
    { id: 'winter', name: 'Winter Window', shortName: 'Winter', startWeek: 26, endWeek: 28 },
  ],
  NEWCOMERS_PER_WINDOW: 2,

  // ---------- Money / fees ----------
  MONEY: {
    COMMISSION_RATE: 0.1, // agent earns 10% of the agreed fee
    FREE_AGENT_FEE_FACTOR: 0.35, // signing-on fee = 35% of market value for free agents
    CONTRACTED_FEE_FACTOR: 1.0, // asking fee = 100% of market value for contracted players
    FEE_ROUNDING: 1000,
    WAGE_ROUNDING: 500,
    MIN_WAGE: 1500,
    MIN_FEE: 1000,
  },

  // ---------- Squads ----------
  SQUAD: {
    MAX_SIZE: 25,
    MIN_SIZE: 16,
    BASE_TARGETS: { GK: 2, DF: 6, MF: 7, FW: 4 },
    TARGET_JITTER: 1, // per-club target for outfield groups varies by ±1
    COUNT_DELTA: { min: -3, max: 2 }, // initial squad count vs target
    NEED_DEFICIT_HIGH: 2,
    NEED_DEFICIT_MEDIUM: 1,
  },

  // ---------- Clubs ----------
  CLUB: {
    PRESTIGE_BY_RANK: {
      1: [90, 87, 83, 80, 77, 74, 70, 67],
      2: [63, 60, 57, 55, 52, 49, 46, 44],
      3: [40, 38, 36, 34, 32, 30, 28, 26],
      4: [24, 22, 20, 18, 16, 14, 12, 10],
    },
    FINANCES: {
      1: {
        TRANSFER_BASE: 18e6, TRANSFER_PER_PRESTIGE: 1.2e6, TRANSFER_PRESTIGE_BASE: 67, TRANSFER_VARIANCE: 8e6,
        WAGE_BASE: 620e3, WAGE_PER_PRESTIGE: 32e3, WAGE_PRESTIGE_BASE: 67, WAGE_VARIANCE: 180e3,
      },
      2: {
        TRANSFER_BASE: 3e6, TRANSFER_PER_PRESTIGE: 0.28e6, TRANSFER_PRESTIGE_BASE: 44, TRANSFER_VARIANCE: 2.5e6,
        WAGE_BASE: 130e3, WAGE_PER_PRESTIGE: 7e3, WAGE_PRESTIGE_BASE: 44, WAGE_VARIANCE: 60e3,
      },
      3: {
        TRANSFER_BASE: 2.2e6, TRANSFER_PER_PRESTIGE: 0.16e6, TRANSFER_PRESTIGE_BASE: 28, TRANSFER_VARIANCE: 1.3e6,
        WAGE_BASE: 80e3, WAGE_PER_PRESTIGE: 3e3, WAGE_PRESTIGE_BASE: 28, WAGE_VARIANCE: 30e3,
      },
      4: {
        TRANSFER_BASE: 700e3, TRANSFER_PER_PRESTIGE: 0.06e6, TRANSFER_PRESTIGE_BASE: 16, TRANSFER_VARIANCE: 500e3,
        WAGE_BASE: 26e3, WAGE_PER_PRESTIGE: 0.8e3, WAGE_PRESTIGE_BASE: 16, WAGE_VARIANCE: 10e3,
      },
    },
    FINANCE_ROUNDING: 10000,
    WAGE_ROUNDING: 1000,
    WAGE_BILL_RATIO: { min: 0.52, max: 0.8 },
    SEASON_BUDGET_GROWTH: 0.06,
  },

  // ---------- Players ----------
  PLAYER: {
    AGE_WEIGHTS: {
      17: 3, 18: 5, 19: 7, 20: 8, 21: 8, 22: 7, 23: 7, 24: 6,
      25: 6, 26: 5, 27: 5, 28: 4, 29: 4, 30: 3, 31: 2, 32: 1,
    },
    // Base bands at Scout Level 1 — calibrated to the bottom division.
    // Higher Scout levels shift every roll up by ABILITY_PER_LEVEL.
    AGE_BANDS: [
      { maxAge: 20, abilityMin: 40, abilityMax: 54, gapMin: 10, gapMax: 24 },
      { maxAge: 24, abilityMin: 43, abilityMax: 56, gapMin: 6, gapMax: 18 },
      { maxAge: 29, abilityMin: 45, abilityMax: 58, gapMin: 2, gapMax: 8 },
      { maxAge: 99, abilityMin: 44, abilityMax: 57, gapMin: 0, gapMax: 3 },
    ],
    POTENTIAL_CAP: 94,
    MIN_ABILITY: 34,
    MAX_ABILITY: 90,
    FITNESS: { min: 86, max: 100 },
    WEEKLY_RECOVERY: 2,
    DOMESTIC_NATIONALITY_CHANCE: 0.5,
    VALUE: {
      ABILITY_BASE: 30,
      CUBE_MULTIPLIER: 150,
      POTENTIAL_BASE_FACTOR: 0.85,
      POTENTIAL_FACTOR_PER_GAP: 0.025,
      AGE_FACTORS: [
        { maxAge: 20, factor: 1.15 },
        { maxAge: 24, factor: 1.08 },
        { maxAge: 28, factor: 1.0 },
        { maxAge: 31, factor: 0.82 },
        { maxAge: 99, factor: 0.62 },
      ],
      MIN_VALUE: 50000,
    },
    WAGE_RATE: 0.003, // weekly wage demand as a share of market value
    POSITIONS: [
      { code: 'GK', group: 'GK', label: 'Goalkeeper', weight: 10 },
      { code: 'CB', group: 'DF', label: 'Centre-Back', weight: 14 },
      { code: 'LB', group: 'DF', label: 'Left-Back', weight: 7 },
      { code: 'RB', group: 'DF', label: 'Right-Back', weight: 7 },
      { code: 'DM', group: 'MF', label: 'Defensive Midfielder', weight: 8 },
      { code: 'CM', group: 'MF', label: 'Central Midfielder', weight: 14 },
      { code: 'AM', group: 'MF', label: 'Attacking Midfielder', weight: 8 },
      { code: 'LW', group: 'FW', label: 'Left Winger', weight: 7 },
      { code: 'RW', group: 'FW', label: 'Right Winger', weight: 7 },
      { code: 'ST', group: 'FW', label: 'Striker', weight: 18 },
    ],
    GROUPS: {
      GK: { label: 'Goalkeeper', plural: 'goalkeepers' },
      DF: { label: 'Defender', plural: 'defenders' },
      MF: { label: 'Midfielder', plural: 'midfielders' },
      FW: { label: 'Forward', plural: 'forwards' },
    },
  },

  // ---------- Contracts ----------
  CONTRACT: {
    YOUNG_AGE: 23,
    YOUNG_YEARS: 4,
    DEFAULT_YEARS: 3,
    VETERAN_AGE: 30,
    VETERAN_YEARS: 2,
  },

  // ---------- Transfer negotiation ----------
  NEGOTIATION: {
    ACCEPT_THRESHOLD: 46,
    RANDOM_SPREAD: 14, // deterministic "random negotiation factor" of ±14 points
    CLUB_LEVEL_BASE: 42,
    CLUB_LEVEL_PER_PRESTIGE: 0.42,
    WEIGHTS: {
      BUDGET_FIT: 15,
      WAGE_FIT: 10,
      NEED_HIGH: 20,
      NEED_MEDIUM: 14,
      NEED_LOW: 8,
      ABILITY_BASE: 14,
      ABILITY_PER_POINT: 1.1,
      ABILITY_MIN: 0,
      ABILITY_MAX: 26,
      UPSIDE_MAX: 8,
    },
    UPSIDE_MAX_AGE: 23,
    UPSIDE_MIN_GAP: 6,
    UPSIDE_PER_GAP: 0.5,
    // Thresholds used to pick a clear rejection reason when the score falls short
    REASON_ABILITY_BELOW: 12,
    REASON_BUDGET_FIT_BELOW: 4,
    REASON_WAGE_FIT_BELOW: 3,
  },

  // ---------- Player consent ----------
  CONSENT: {
    BASE: 50,
    THRESHOLD: 45,
    RANDOM_SPREAD: 8,
    AMBITION_BASE: 24,
    AMBITION_ABILITY_BASE: 45,
    AMBITION_PER_ABILITY: 0.5,
    FREE_AGENT_BONUS: 15,
    PER_PRESTIGE_POINT: 1.3,
    STEP_UP_PRESTIGE_GAP: 3,
    STEP_UP_BONUS: 6,
    STEP_DOWN_PENALTY: -14,
    WONDERKID_GAP: 10,
    WONDERKID_BONUS: 5,
  },

  // ---------- Scouting summaries ----------
  SCOUTING: {
    WONDERKID_MAX_AGE: 20,
    WONDERKID_MIN_GAP: 14,
    HIGH_POTENTIAL_MIN_GAP: 8,
    YOUNG_MAX_AGE: 22,
    PRIME_MAX_AGE: 28,
    POSITION_LINES: {
      GK: 'Commanding shot-stopper who dominates his box and starts attacks calmly.',
      CB: 'Composed ball-playing centre-back who reads danger early and wins his duels.',
      LB: 'Energetic left-back who overlaps relentlessly and delivers early crosses.',
      RB: 'Energetic right-back who overlaps relentlessly and delivers early crosses.',
      DM: 'Disciplined screen in front of the back line who breaks up play and keeps possession ticking.',
      CM: 'Box-to-box engine with a wide range of passing and a real appetite for the press.',
      AM: 'Creative spark between the lines, always looking for the killer pass.',
      LW: 'Direct left winger with quick feet, capable of beating his man on either side.',
      RW: 'Direct right winger with quick feet, capable of beating his man on either side.',
      ST: 'Instinctive striker who lives on the shoulder of the last defender and finishes sharply.',
    },
    TRAJECTORIES: {
      WONDERKID: 'A genuine wonderkid — raw, but with a ceiling few can match.',
      HIGH_POTENTIAL: 'Has the tools to develop into a starting-calibre player with the right move.',
      YOUNG: 'Still learning the senior game; a patient club will be rewarded.',
      PRIME: 'Approaching his peak years and ready to make an immediate impact.',
      VETERAN: 'An experienced head who brings leadership and composure to a dressing room.',
    },
  },
};
