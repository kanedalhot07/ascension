/* ==========================================================================
   store.js — état persistant : création, validation, sauvegarde, démo.
   Le state est la seule source de vérité. Les totaux ne sont jamais stockés :
   ils sont recalculés par game.js à partir de state.log et state.ledger.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});
  const D = App.data;
  const U = App.utils;
  const G = App.game;

  const KEY = D.STORAGE_KEY;
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const KNOWN_EVENTS = ['habit', 'perfect', 'penalty', 'potion', 'reward', 'rest'];

  let loadError = null;
  function tr(key, params) { return App.i18n ? App.i18n.t(key, params) : key; }

  function isDayKey(value) {
    return typeof value === 'string' && DAY_RE.test(value) &&
      !isNaN(U.parseDay(value).getTime());
  }

  function sortDays(days) {
    return days.slice().sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); });
  }

  function normalizeDays(days) {
    if (!Array.isArray(days)) return [1, 2, 3, 4, 5, 6, 0];
    const clean = [];
    days.forEach(function (d) {
      const n = Number(d);
      if (Number.isInteger(n) && n >= 0 && n <= 6 && clean.indexOf(n) === -1) clean.push(n);
    });
    return clean.length ? sortDays(clean) : [1, 2, 3, 4, 5, 6, 0];
  }

  function makeHabit(input, createdAt) {
    const icon = D.ICONS.indexOf(input.icon) !== -1 ? input.icon : 'flame';
    const difficulty = D.DIFFICULTIES[input.difficulty] ? input.difficulty : 'medium';
    return {
      id: U.uid('habit'),
      name: String(input.name || 'Nouveau rituel').trim().slice(0, 80),
      icon: icon,
      difficulty: difficulty,
      days: normalizeDays(input.days),
      createdAt: createdAt || U.dayKey(),
      archivedAt: null
    };
  }

  function makeReward(input) {
    return {
      id: U.uid('reward'),
      name: String(input.name || 'Récompense').trim().slice(0, 80),
      cost: U.clamp(Math.round(Number(input.cost) || 100), 10, 9999),
      icon: D.ALL_ICONS.indexOf(input.icon) !== -1 ? input.icon : 'bag'
    };
  }

  function createState(options) {
    options = options || {};
    const today = U.dayKey();
    const state = {
      version: D.VERSION,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastProcessedDay: U.addDays(today, -1),
      player: { name: String(options.name || 'Ismail').trim().slice(0, 40) || 'Ismail' },
      habits: [],
      log: {},
      ledger: [],
      rewards: [],
      achievements: {},
      settings: { sound: true },
      ui: { lastDawnReport: today, demo: !!options.demo }
    };
    (options.presets || []).forEach(function (p) {
      state.habits.push(makeHabit(p, today));
    });
    (options.rewards || (App.i18n ? App.i18n.rewardPresets() : D.REWARD_PRESETS)).forEach(function (r) {
      state.rewards.push(makeReward(r));
    });
    return state;
  }

  /* ------------------------------------------------------------------ */
  /* Validation / normalisation                                          */
  /* ------------------------------------------------------------------ */

  function isStateLike(value) {
    return !!value && typeof value === 'object' &&
      Array.isArray(value.habits) &&
      Array.isArray(value.ledger) &&
      value.log && typeof value.log === 'object' &&
      !Array.isArray(value.log);
  }

  /**
   * Nettoie un state importé ou ancien. On ne fait pas confiance au JSON :
   * chaque champ est borné, chaque date vérifiée, chaque identifiant filtré.
   */
  function normalizeState(input) {
    if (!isStateLike(input)) return null;
    const today = U.dayKey();
    const state = {
      version: D.VERSION,
      createdAt: typeof input.createdAt === 'string' ? input.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastProcessedDay: isDayKey(input.lastProcessedDay) ? input.lastProcessedDay : U.addDays(today, -1),
      player: {
        name: String((input.player && input.player.name) || 'Ismail').trim().slice(0, 40) || 'Ismail'
      },
      habits: [],
      log: {},
      ledger: [],
      rewards: [],
      achievements: {},
      settings: { sound: !(input.settings && input.settings.sound === false) },
      ui: {
        lastDawnReport: input.ui && isDayKey(input.ui.lastDawnReport) ? input.ui.lastDawnReport : null,
        demo: !!(input.ui && input.ui.demo)
      }
    };

    const seenHabits = new Set();
    (input.habits || []).forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      let id = typeof raw.id === 'string' && raw.id ? raw.id : U.uid('habit');
      if (seenHabits.has(id)) id = U.uid('habit');
      seenHabits.add(id);
      const createdAt = isDayKey(raw.createdAt) ? raw.createdAt : today;
      state.habits.push({
        id: id,
        name: String(raw.name || 'Rituel').trim().slice(0, 80) || 'Rituel',
        icon: D.ICONS.indexOf(raw.icon) !== -1 ? raw.icon : 'flame',
        difficulty: D.DIFFICULTIES[raw.difficulty] ? raw.difficulty : 'medium',
        days: normalizeDays(raw.days),
        createdAt: createdAt,
        archivedAt: isDayKey(raw.archivedAt) ? raw.archivedAt : null
      });
    });

    const ids = new Set(state.habits.map(function (h) { return h.id; }));
    Object.keys(input.log || {}).forEach(function (day) {
      if (!isDayKey(day)) return;
      const raw = input.log[day];
      if (!raw || typeof raw !== 'object' || !raw.done) return;
      const done = {};
      Object.keys(raw.done).forEach(function (habitId) {
        if (!ids.has(habitId)) return;
        const ts = Number(raw.done[habitId]);
        done[habitId] = Number.isFinite(ts) && ts > 0 ? ts : U.parseDay(day).getTime();
      });
      if (Object.keys(done).length) state.log[day] = { done: done };
    });

    (input.ledger || []).forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      if (KNOWN_EVENTS.indexOf(raw.type) === -1) return;
      if (!isDayKey(raw.day)) return;
      const xp = Number(raw.xp);
      const gold = Number(raw.gold);
      const hp = Number(raw.hp);
      state.ledger.push({
        id: typeof raw.id === 'string' && raw.id ? raw.id : U.uid('ev'),
        type: raw.type,
        day: raw.day,
        at: Number.isFinite(Number(raw.at)) ? Number(raw.at) : U.parseDay(raw.day).getTime(),
        habitId: typeof raw.habitId === 'string' ? raw.habitId : null,
        xp: Number.isFinite(xp) ? Math.round(xp) : 0,
        gold: Number.isFinite(gold) ? Math.round(gold) : 0,
        hp: Number.isFinite(hp) ? Math.round(hp) : 0,
        meta: raw.meta && typeof raw.meta === 'object' ? raw.meta : {}
      });
    });

    const seenRewards = new Set();
    (input.rewards || []).forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      const name = String(raw.name || '').trim().slice(0, 80);
      if (!name) return;
      let id = typeof raw.id === 'string' && raw.id ? raw.id : U.uid('reward');
      if (seenRewards.has(id)) id = U.uid('reward');
      seenRewards.add(id);
      state.rewards.push({
        id: id,
        name: name,
        cost: U.clamp(Math.round(Number(raw.cost) || 100), 10, 9999),
        icon: D.ALL_ICONS.indexOf(raw.icon) !== -1 ? raw.icon : 'bag'
      });
    });
    if (!state.rewards.length) {
      (App.i18n ? App.i18n.rewardPresets() : D.REWARD_PRESETS).forEach(function (r) { state.rewards.push(makeReward(r)); });
    }

    Object.keys(input.achievements || {}).forEach(function (id) {
      if (!D.ACHIEVEMENTS.some(function (a) { return a.id === id; })) return;
      const day = input.achievements[id];
      state.achievements[id] = isDayKey(day) ? day : today;
    });

    return state;
  }

  /* ------------------------------------------------------------------ */
  /* Persistance                                                         */
  /* ------------------------------------------------------------------ */

  function load() {
    loadError = null;
    let raw = null;
    try {
      raw = global.localStorage.getItem(KEY);
    } catch (err) {
      loadError = tr('s_storage_unavailable');
      return null;
    }
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      const state = normalizeState(parsed);
      if (!state) throw new Error('Structure invalide');
      return state;
    } catch (err) {
      loadError = tr('s_save_unreadable');
      try {
        global.localStorage.setItem(KEY + '.backup.' + Date.now(), raw);
      } catch (ignored) { /* quota déjà plein : on n'insiste pas */ }
      return null;
    }
  }

  function save(state) {
    state.updatedAt = new Date().toISOString();
    try {
      global.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      return false;
    }
  }

  function clear() {
    try { global.localStorage.removeItem(KEY); } catch (ignored) { /* noop */ }
  }

  function storageSize(state) {
    try {
      return new Blob([JSON.stringify(state)]).size;
    } catch (err) {
      return 0;
    }
  }

  function exportState(state) {
    return JSON.stringify(state, null, 2);
  }

  function importState(text) {
    if (typeof text !== 'string' || text.length > 5 * 1024 * 1024) {
      return { ok: false, error: tr('s_file_invalid') };
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      return { ok: false, error: tr('s_not_json') };
    }
    const state = normalizeState(parsed);
    if (!state) return { ok: false, error: tr('s_not_backup') };
    return { ok: true, state: state };
  }

  /* ------------------------------------------------------------------ */
  /* Actions métier                                                      */
  /* ------------------------------------------------------------------ */

  function addHabit(state, input) {
    const habit = makeHabit(input, U.dayKey());
    state.habits.push(habit);
    G.reconcilePerfectDay(state, U.dayKey());
    return habit;
  }

  function updateHabit(state, id, patch) {
    const habit = G.habitById(state, id);
    if (!habit) return null;
    if (typeof patch.name === 'string') habit.name = patch.name.trim().slice(0, 80) || habit.name;
    if (D.ICONS.indexOf(patch.icon) !== -1) habit.icon = patch.icon;
    if (D.DIFFICULTIES[patch.difficulty]) habit.difficulty = patch.difficulty;
    if (Array.isArray(patch.days)) habit.days = normalizeDays(patch.days);
    G.reconcilePerfectDay(state, U.dayKey());
    return habit;
  }

  /** Archivage : l'historique et les XP déjà gagnés restent intacts. */
  function archiveHabit(state, id) {
    const habit = G.habitById(state, id);
    if (!habit || habit.archivedAt) return false;
    habit.archivedAt = U.dayKey();
    G.reconcilePerfectDay(state, U.dayKey());
    return true;
  }

  function addReward(state, input) {
    const reward = makeReward(input);
    state.rewards.push(reward);
    return reward;
  }

  function removeReward(state, id) {
    const before = state.rewards.length;
    state.rewards = state.rewards.filter(function (r) { return r.id !== id; });
    return state.rewards.length !== before;
  }

  function buyPotion(state, day) {
    day = day || U.dayKey();
    const totals = G.ledgerTotals(state);
    if (totals.hp >= D.XP.maxHp) return { ok: false, error: tr('s_hp_full') };
    if (totals.gold < D.XP.potion.cost) return { ok: false, error: tr('s_not_enough_gold_potion') };
    state.ledger.push({
      id: U.uid('ev'),
      type: 'potion',
      day: day,
      at: Date.now(),
      gold: -D.XP.potion.cost,
      hp: D.XP.potion.hp,
      meta: { name: 'Potion de vitalité' }
    });
    return { ok: true, gold: D.XP.potion.cost, hp: D.XP.potion.hp };
  }

  function buyReward(state, rewardId, day) {
    day = day || U.dayKey();
    const reward = state.rewards.find(function (r) { return r.id === rewardId; });
    if (!reward) return { ok: false, error: tr('s_reward_gone') };
    const totals = G.ledgerTotals(state);
    if (totals.gold < reward.cost) {
      return { ok: false, error: tr('s_missing_gold', { n: U.formatNumber(reward.cost - totals.gold) }) };
    }
    state.ledger.push({
      id: U.uid('ev'),
      type: 'reward',
      day: day,
      at: Date.now(),
      gold: -reward.cost,
      meta: { rewardId: reward.id, name: reward.name }
    });
    return { ok: true, reward: reward };
  }

  /* ------------------------------------------------------------------ */
  /* Données de démonstration                                            */
  /* ------------------------------------------------------------------ */

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Génère 63 jours (9 semaines) d'historique plausibles, déterministes.
   * Sert uniquement à la démo : aucune donnée réelle n'est inventée.
   */
  function createDemoState() {
    const today = U.dayKey();
    const start = U.addDays(today, -63);
    const state = createState({
      name: 'Ismail',
      presets: (App.i18n ? App.i18n.habitPresets() : D.HABIT_PRESETS).slice(0, 5),
      demo: true
    });
    state.habits.forEach(function (h) { h.createdAt = start; });
    state.lastProcessedDay = U.addDays(start, -1);
    state.ui.lastDawnReport = today;

    const rand = mulberry32(20261122);
    const probabilities = { easy: 0.82, medium: 0.72, hard: 0.56 };

    let day = start;
    while (day < today) {
      const weekend = [0, 6].indexOf(U.weekdayOf(day)) !== -1;
      G.scheduledHabits(state, day).forEach(function (habit) {
        const base = probabilities[habit.difficulty] || 0.7;
        const chance = base - (weekend ? 0.1 : 0);
        if (rand() < chance) {
          const hour = 8 + Math.floor(rand() * 13);
          const midnight = U.parseDay(day).getTime() - 12 * 3600000;
          const at = midnight + hour * 3600000 + Math.floor(rand() * 3600000);
          G.applyCompletion(state, habit.id, day, at);
        }
      });
      day = U.addDays(day, 1);
    }

    // Les pénalités des jours manqués et les bonus parfaits sont calculés
    // par la même règle que le vrai jeu (maxDays élevé pour la démo).
    G.rollover(state, today, Date.now(), 70);
    G.ensureRest(state, today);

    // Aujourd'hui : deux rituels déjà faits, les autres restent à faire.
    const todayScheduled = G.scheduledHabits(state, today);
    todayScheduled.slice(0, Math.min(2, todayScheduled.length)).forEach(function (habit, index) {
      G.applyCompletion(state, habit.id, today, Date.now() - (index + 1) * 3600000);
    });

    state.lastProcessedDay = U.addDays(today, -1);
    G.syncAchievements(state, today);
    return state;
  }

  App.store = {
    KEY: KEY,
    createState: createState,
    makeHabit: makeHabit,
    normalizeState: normalizeState,
    isStateLike: isStateLike,
    load: load,
    save: save,
    clear: clear,
    storageSize: storageSize,
    exportState: exportState,
    importState: importState,
    addHabit: addHabit,
    updateHabit: updateHabit,
    archiveHabit: archiveHabit,
    addReward: addReward,
    removeReward: removeReward,
    buyPotion: buyPotion,
    buyReward: buyReward,
    createDemoState: createDemoState,
    getLoadError: function () { return loadError; }
  };
})(window);
