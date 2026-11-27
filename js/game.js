/* ==========================================================================
   game.js — règles pures du jeu (XP, niveaux, PV, séries, journées parfaites).
   Ce fichier ne touche JAMAIS au DOM ni au localStorage : il est testable seul.
   Toutes les statistiques sont dérivées du journal `state.log` et du grand
   livre `state.ledger`, ce qui évite les compteurs qui dérivent.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});
  const D = App.data;
  const U = App.utils;

  /* ------------------------------------------------------------------ */
  /* Accès de base                                                       */
  /* ------------------------------------------------------------------ */

  function habitById(state, id) {
    return (state.habits || []).find(function (h) { return h.id === id; }) || null;
  }

  /** Un rituel existe-t-il à cette date ? (créé avant, pas encore archivé) */
  function isHabitActiveOn(habit, day) {
    if (!habit || !day) return false;
    if (habit.createdAt && day < habit.createdAt) return false;
    if (habit.archivedAt && day >= habit.archivedAt) return false;
    return true;
  }

  function isScheduledOn(habit, day) {
    return isHabitActiveOn(habit, day) &&
      Array.isArray(habit.days) && habit.days.indexOf(U.weekdayOf(day)) !== -1;
  }

  function scheduledHabits(state, day) {
    return (state.habits || []).filter(function (h) { return isScheduledOn(h, day); });
  }

  function ensureLog(state, day) {
    if (!state.log[day] || typeof state.log[day] !== 'object') state.log[day] = {};
    if (!state.log[day].done || typeof state.log[day].done !== 'object') state.log[day].done = {};
    return state.log[day];
  }

  function isDone(state, habitId, day) {
    const entry = state.log && state.log[day];
    return !!(entry && entry.done && entry.done[habitId]);
  }

  function completionAt(state, habitId, day) {
    const entry = state.log && state.log[day];
    return entry && entry.done ? entry.done[habitId] || null : null;
  }

  function hasAnyCompletion(state, day) {
    const entry = state.log && state.log[day];
    return !!(entry && entry.done && Object.keys(entry.done).length > 0);
  }

  function dayStats(state, day) {
    const scheduled = scheduledHabits(state, day);
    const done = scheduled.filter(function (h) { return isDone(state, h.id, day); });
    const missing = scheduled.filter(function (h) { return !isDone(state, h.id, day); });
    const total = scheduled.length;
    return {
      day: day,
      scheduled: scheduled,
      done: done,
      missing: missing,
      total: total,
      count: done.length,
      ratio: total ? done.length / total : 0,
      isPerfect: total > 0 && done.length === total
    };
  }

  /* ------------------------------------------------------------------ */
  /* Séries                                                              */
  /* ------------------------------------------------------------------ */

  /** Jour programmé précédent (ou null si l'on remonte avant la création). */
  function previousScheduledDay(habit, fromDay) {
    let d = fromDay;
    for (let i = 0; i < 800; i++) {
      d = U.addDays(d, -1);
      if (habit.createdAt && d < habit.createdAt) return null;
      if (isScheduledOn(habit, d)) return d;
    }
    return null;
  }

  /**
   * Série courante d'un rituel.
   * Si le rituel est prévu aujourd'hui mais pas encore coché, on part d'hier :
   * la série n'est pas cassée tant que la journée n'est pas terminée.
   */
  function habitStreak(state, habit, today) {
    today = today || U.dayKey();
    if (!habit) return 0;
    let cursor = today;
    if (!isScheduledOn(habit, today) || !isDone(state, habit.id, today)) {
      cursor = previousScheduledDay(habit, today);
    }
    let streak = 0;
    let guard = 0;
    while (cursor && guard++ < 800) {
      if (!isDone(state, habit.id, cursor)) break;
      streak++;
      cursor = previousScheduledDay(habit, cursor);
    }
    return streak;
  }

  /** Meilleure série historique d'un rituel (calculée jour par jour). */
  function bestHabitStreak(state, habit, today) {
    today = today || U.dayKey();
    if (!habit) return 0;
    const start = habit.createdAt || today;
    const end = habit.archivedAt ? U.addDays(habit.archivedAt, -1) : today;
    if (start > end) return 0;
    let day = start;
    let run = 0;
    let best = 0;
    let guard = 0;
    while (day <= end && guard++ < 4000) {
      if (isScheduledOn(habit, day)) {
        if (isDone(state, habit.id, day)) {
          run++;
          if (run > best) best = run;
        } else {
          run = 0;
        }
      }
      day = U.addDays(day, 1);
    }
    return best;
  }

  function bestStreak(state, today) {
    today = today || U.dayKey();
    return (state.habits || []).reduce(function (best, habit) {
      return Math.max(best, bestHabitStreak(state, habit, today));
    }, 0);
  }

  /** Jours consécutifs avec au moins un rituel accompli. */
  function globalStreak(state, today) {
    today = today || U.dayKey();
    let day = hasAnyCompletion(state, today) ? today : U.addDays(today, -1);
    let streak = 0;
    let guard = 0;
    while (guard++ < 4000) {
      if (!hasAnyCompletion(state, day)) break;
      streak++;
      day = U.addDays(day, -1);
    }
    return streak;
  }

  /* ------------------------------------------------------------------ */
  /* Statistiques dérivées                                               */
  /* ------------------------------------------------------------------ */

  function earliestDay(state) {
    const candidates = [];
    (state.habits || []).forEach(function (h) {
      if (h.createdAt) candidates.push(h.createdAt);
      if (h.archivedAt) candidates.push(h.archivedAt);
    });
    Object.keys(state.log || {}).forEach(function (d) { candidates.push(d); });
    (state.ledger || []).forEach(function (e) { if (e.day) candidates.push(e.day); });
    if (!candidates.length) return U.dayKey();
    candidates.sort();
    return candidates[0];
  }

  function perfectDayCount(state, today) {
    today = today || U.dayKey();
    let day = earliestDay(state);
    let count = 0;
    let guard = 0;
    while (day <= today && guard++ < 4000) {
      if (dayStats(state, day).isPerfect) count++;
      day = U.addDays(day, 1);
    }
    return count;
  }

  function totalCompletions(state) {
    return Object.keys(state.log || {}).reduce(function (total, day) {
      const done = state.log[day] && state.log[day].done;
      return total + (done ? Object.keys(done).length : 0);
    }, 0);
  }

  /**
   * Somme du grand livre. L'XP et l'or ne peuvent pas devenir négatifs.
   * Les PV sont repliés dans l'ordre chronologique et bornés à chaque étape :
   * un soin à 100 PV ne peut pas « déborder » et masquer une blessure future.
   * Le repos nocturne est un événement comme un autre (`rest_<jour>`), ajouté
   * au début de chaque journée traitée : l'historique reste ainsi auditable.
   */
  function ledgerTotals(state) {
    let xp = 0;
    let gold = D.XP.startGold;
    let hp = D.XP.maxHp;
    const events = (state.ledger || []).slice().sort(function (a, b) {
      const dayA = a.day || '';
      const dayB = b.day || '';
      if (dayA !== dayB) return dayA < dayB ? -1 : 1;
      return (Number(a.at) || 0) - (Number(b.at) || 0);
    });
    events.forEach(function (e) {
      if (Number.isFinite(e.xp)) xp += e.xp;
      if (Number.isFinite(e.gold)) gold += e.gold;
      if (Number.isFinite(e.hp)) hp = U.clamp(hp + e.hp, 0, D.XP.maxHp);
    });
    return {
      xp: Math.max(0, Math.round(xp)),
      gold: Math.max(0, Math.round(gold)),
      hp: Math.round(hp),
      hpDelta: Math.round(hp - D.XP.maxHp)
    };
  }

  function totalRewardsBought(state) {
    return (state.ledger || []).filter(function (e) { return e.type === 'reward'; }).length;
  }

  function completionRate(state, days, today) {
    days = days || 30;
    today = today || U.dayKey();
    let scheduled = 0;
    let done = 0;
    for (let i = 0; i < days; i++) {
      const stats = dayStats(state, U.addDays(today, -i));
      scheduled += stats.total;
      done += stats.count;
    }
    return scheduled ? done / scheduled : 0;
  }

  function dailyXP(state, day) {
    return (state.ledger || []).reduce(function (sum, e) {
      return e.day === day && e.type !== 'penalty' ? sum + (e.xp || 0) : sum;
    }, 0);
  }

  /** Vue de la semaine en cours (lundi → dimanche), pour le graphique. */
  function weekOverview(state, today) {
    today = today || U.dayKey();
    const start = U.startOfWeek(today);
    const days = [];
    let total = 0;
    for (let i = 0; i < 7; i++) {
      const day = U.addDays(start, i);
      const xp = dailyXP(state, day);
      const stats = dayStats(state, day);
      if (day <= today) total += xp;
      days.push({
        day: day,
        label: U.getWeekdayLetter(U.weekdayOf(day)),
        xp: xp,
        done: stats.count,
        total: stats.total,
        isToday: day === today,
        isFuture: day > today
      });
    }
    return { start: start, days: days, total: total };
  }

  /** Résumé d'une journée, utilisé par la modale de la carte de chaleur. */
  function daySummary(state, day) {
    const stats = dayStats(state, day);
    const xp = dailyXP(state, day);
    const penalties = (state.ledger || []).filter(function (e) {
      return e.type === 'penalty' && e.day === day;
    });
    return {
      day: day,
      stats: stats,
      xp: xp,
      perfect: stats.isPerfect,
      penalties: penalties
    };
  }

  /* ------------------------------------------------------------------ */
  /* Niveaux et récompenses                                              */
  /* ------------------------------------------------------------------ */

  /**
   * XP nécessaire pour passer du niveau `level` au suivant.
   * Courbe géométrique douce (×1,22), arrondie à 5 pour rester lisible.
   */
  function xpForLevel(level) {
    return Math.max(5, Math.round((80 * Math.pow(1.22, level - 1)) / 5) * 5);
  }

  function levelFromXP(totalXP) {
    let level = 1;
    let remaining = Math.max(0, Math.floor(totalXP || 0));
    while (level < D.XP.maxLevel && remaining >= xpForLevel(level)) {
      remaining -= xpForLevel(level);
      level++;
    }
    const need = xpForLevel(level);
    return {
      level: level,
      xpIntoLevel: remaining,
      xpForNext: need,
      progress: level >= D.XP.maxLevel ? 1 : U.clamp(remaining / need, 0, 1),
      totalXP: Math.max(0, Math.round(totalXP || 0)),
      isMax: level >= D.XP.maxLevel
    };
  }

  function titleForLevel(level) {
    let title = D.TITLES[0];
    D.TITLES.forEach(function (t) { if (level >= t.min) title = t; });
    return title.name;
  }

  function nextTitle(level) {
    return D.TITLES.find(function (t) { return t.min > level; }) || null;
  }

  /** Début et fin de journée locales, pour dater un événement calculé après coup. */
  function startOfDay(day) {
    return U.parseDay(day).getTime() - 12 * 3600000;
  }

  function endOfDay(day) {
    return U.parseDay(day).getTime() + 12 * 3600000 - 1;
  }

  /**
   * Ajoute le repos nocturne d'une journée, une seule fois.
   * Appelé pour chaque jour traité par le rollover, puis pour aujourd'hui.
   */
  function ensureRest(state, day) {
    day = day || U.dayKey();
    if (day > U.dayKey()) return false;
    const id = 'rest_' + day;
    if ((state.ledger || []).some(function (e) { return e.id === id; })) return false;
    state.ledger.push({
      id: id,
      type: 'rest',
      day: day,
      at: startOfDay(day),
      hp: D.XP.dailyRest,
      meta: { name: 'Repos nocturne' }
    });
    return true;
  }

  function statusForHp(hp) {
    if (hp <= 0) return { id: 'ko', label: 'Repli', hint: 'Votre héros est à terre : l’XP gagnée est divisée par deux jusqu’à récupération.' };
    if (hp < 30) return { id: 'low', label: 'Fragile', hint: 'Vitalité basse. Accomplir des rituels ou boire une potion vous rendra des PV.' };
    if (hp < 70) return { id: 'mid', label: 'Stable', hint: 'Votre équilibre tient. Continuez pour retrouver toute votre vitalité.' };
    if (hp < 100) return { id: 'good', label: 'En forme', hint: 'Bonne vitalité. Une journée parfaite vous mènera au sommet.' };
    return { id: 'full', label: 'Rayonnant', hint: 'Vitalité maximale. Rien ne vous arrête.' };
  }

  function streakMultiplier(streak) {
    return 1 + Math.min(Math.max(0, streak), D.XP.streakCap) * D.XP.streakStep;
  }

  /**
   * Récompense d'un rituel avant application.
   * XP = base × bonus de série, puis ÷ 2 si le héros est en Repli (0 PV).
   */
  function habitReward(habit, streak, hpBefore) {
    const diff = D.DIFFICULTIES[habit.difficulty] || D.DIFFICULTIES.medium;
    const multiplier = streakMultiplier(streak);
    let xp = Math.round(diff.xp * multiplier);
    const ko = hpBefore <= 0;
    if (ko) xp = Math.max(1, Math.round(xp * 0.5));
    return {
      xp: xp,
      gold: diff.gold,
      heal: diff.heal,
      baseXP: diff.xp,
      multiplier: multiplier,
      ko: ko
    };
  }

  /* ------------------------------------------------------------------ */
  /* Mutations du jeu (state en mémoire)                                 */
  /* ------------------------------------------------------------------ */

  function applyCompletion(state, habitId, day, now) {
    day = day || U.dayKey();
    now = now || Date.now();
    const habit = habitById(state, habitId);
    if (!habit || !isScheduledOn(habit, day) || isDone(state, habitId, day)) return null;
    if (day > U.dayKey()) return null;

    const before = ledgerTotals(state);
    const streakBefore = habitStreak(state, habit, day);
    const reward = habitReward(habit, streakBefore, before.hp);

    ensureLog(state, day).done[habitId] = now;
    state.ledger.push({
      id: U.uid('ev'),
      type: 'habit',
      day: day,
      at: now,
      habitId: habitId,
      xp: reward.xp,
      gold: reward.gold,
      hp: reward.heal,
      meta: {
        difficulty: habit.difficulty,
        streak: streakBefore,
        multiplier: reward.multiplier,
        ko: reward.ko
      }
    });
    const perfect = reconcilePerfectDay(state, day, now);
    return {
      habit: habit,
      xp: reward.xp,
      gold: reward.gold,
      heal: reward.heal,
      baseXP: reward.baseXP,
      multiplier: reward.multiplier,
      ko: reward.ko,
      streakBefore: streakBefore,
      streakAfter: streakBefore + 1,
      perfectAdded: perfect.added,
      perfectXP: perfect.added ? D.XP.perfect.xp : 0
    };
  }

  function removeCompletion(state, habitId, day) {
    day = day || U.dayKey();
    if (!isDone(state, habitId, day)) return null;
    const removed = (state.ledger || []).filter(function (e) {
      return e.type === 'habit' && e.day === day && e.habitId === habitId;
    });
    state.ledger = (state.ledger || []).filter(function (e) {
      return !(e.type === 'habit' && e.day === day && e.habitId === habitId);
    });
    delete state.log[day].done[habitId];
    const perfect = reconcilePerfectDay(state, day);
    return {
      xp: removed.reduce(function (s, e) { return s + (e.xp || 0); }, 0),
      gold: removed.reduce(function (s, e) { return s + (e.gold || 0); }, 0),
      heal: removed.reduce(function (s, e) { return s + (e.hp || 0); }, 0),
      perfectRemoved: perfect.removed,
      perfectXP: perfect.removed ? D.XP.perfect.xp : 0
    };
  }

  /**
   * Une journée parfaite = tous les rituels prévus sont cochés.
   * L'identifiant déterministe empêche tout doublon si on re-coche.
   */
  function reconcilePerfectDay(state, day, at) {
    const stats = dayStats(state, day);
    const existing = (state.ledger || []).find(function (e) {
      return e.type === 'perfect' && e.day === day;
    });
    if (stats.isPerfect) {
      if (existing) return { added: false, removed: false };
      state.ledger.push({
        id: 'perfect_' + day,
        type: 'perfect',
        day: day,
        at: Number.isFinite(Number(at)) ? Number(at) : endOfDay(day),
        xp: D.XP.perfect.xp,
        gold: D.XP.perfect.gold,
        hp: D.XP.perfect.hp,
        meta: { count: stats.total }
      });
      return { added: true, removed: false };
    }
    if (existing) {
      state.ledger = state.ledger.filter(function (e) { return e !== existing; });
      return { added: false, removed: true };
    }
    return { added: false, removed: false };
  }

  /* ------------------------------------------------------------------ */
  /* Succès                                                              */
  /* ------------------------------------------------------------------ */

  function achievementSummary(state, today) {
    today = today || U.dayKey();
    const totals = ledgerTotals(state);
    const level = levelFromXP(totals.xp);
    return {
      level: level.level,
      maxStreak: bestStreak(state, today),
      perfectDays: perfectDayCount(state, today),
      completions: totalCompletions(state),
      rewardsBought: totalRewardsBought(state),
      activeHabits: (state.habits || []).filter(function (h) { return !h.archivedAt; }).length,
      totalXP: totals.xp,
      gold: totals.gold,
      hp: totals.hp
    };
  }

  function evaluateAchievements(state, today) {
    const summary = achievementSummary(state, today);
    return D.ACHIEVEMENTS.filter(function (a) {
      try { return a.test(summary); } catch (err) { return false; }
    });
  }

  /** Ajoute les nouveaux succès. Ne les retire jamais : un sceau est définitif. */
  function syncAchievements(state, today) {
    today = today || U.dayKey();
    const newly = [];
    evaluateAchievements(state, today).forEach(function (a) {
      if (!state.achievements[a.id]) {
        state.achievements[a.id] = today;
        newly.push(a);
      }
    });
    return newly;
  }

  /* ------------------------------------------------------------------ */
  /* Passage de journée (rollover)                                       */
  /* ------------------------------------------------------------------ */

  /**
   * Traite les journées terminées depuis le dernier passage :
   *  - retire des PV pour chaque rituel prévu et non coché ;
   *  - ajoute le bonus des journées parfaites.
   * Idempotent : les pénalités portent un identifiant stable, et on ne
   * reprocesse jamais un jour déjà traité.
   */
  function rollover(state, today, now, maxDays) {
    today = today || U.dayKey();
    now = now || Date.now();
    const catchup = Math.max(1, maxDays || D.XP.catchupDays);
    const yesterday = U.addDays(today, -1);
    const report = {
      days: 0,
      missed: [],
      perfect: [],
      penaltyHp: 0,
      skippedDays: 0,
      from: null,
      to: yesterday
    };

    if (!state.lastProcessedDay) {
      state.lastProcessedDay = yesterday;
      return report;
    }
    if (state.lastProcessedDay > yesterday) {
      state.lastProcessedDay = yesterday;
      return report;
    }
    if (state.lastProcessedDay === yesterday) return report;

    let start = U.addDays(state.lastProcessedDay, 1);
    const earliestAllowed = U.addDays(today, -catchup);
    if (start < earliestAllowed) {
      report.skippedDays = U.diffDays(start, earliestAllowed);
      start = earliestAllowed;
    }
    report.from = start;

    let day = start;
    let guard = 0;
    while (day <= yesterday && guard++ < 400) {
      ensureRest(state, day);
      const scheduled = scheduledHabits(state, day);
      scheduled.forEach(function (habit) {
        if (isDone(state, habit.id, day)) return;
        const diff = D.DIFFICULTIES[habit.difficulty] || D.DIFFICULTIES.medium;
        const id = 'pen_' + day + '_' + habit.id;
        const already = (state.ledger || []).some(function (e) { return e.id === id; });
        if (already) return;
        state.ledger.push({
          id: id,
          type: 'penalty',
          day: day,
          at: endOfDay(day),
          habitId: habit.id,
          hp: -diff.penalty,
          meta: { difficulty: habit.difficulty, name: habit.name }
        });
        report.missed.push({
          habitId: habit.id,
          name: habit.name,
          day: day,
          hp: diff.penalty
        });
        report.penaltyHp += diff.penalty;
      });
      if (reconcilePerfectDay(state, day, endOfDay(day)).added) report.perfect.push(day);
      report.days++;
      day = U.addDays(day, 1);
    }
    state.lastProcessedDay = yesterday;
    return report;
  }

  App.game = {
    habitById: habitById,
    isHabitActiveOn: isHabitActiveOn,
    isScheduledOn: isScheduledOn,
    scheduledHabits: scheduledHabits,
    ensureLog: ensureLog,
    isDone: isDone,
    completionAt: completionAt,
    hasAnyCompletion: hasAnyCompletion,
    dayStats: dayStats,
    previousScheduledDay: previousScheduledDay,
    habitStreak: habitStreak,
    bestHabitStreak: bestHabitStreak,
    bestStreak: bestStreak,
    globalStreak: globalStreak,
    earliestDay: earliestDay,
    perfectDayCount: perfectDayCount,
    totalCompletions: totalCompletions,
    ledgerTotals: ledgerTotals,
    totalRewardsBought: totalRewardsBought,
    completionRate: completionRate,
    dailyXP: dailyXP,
    weekOverview: weekOverview,
    daySummary: daySummary,
    xpForLevel: xpForLevel,
    levelFromXP: levelFromXP,
    titleForLevel: titleForLevel,
    nextTitle: nextTitle,
    statusForHp: statusForHp,
    ensureRest: ensureRest,
    streakMultiplier: streakMultiplier,
    habitReward: habitReward,
    applyCompletion: applyCompletion,
    removeCompletion: removeCompletion,
    reconcilePerfectDay: reconcilePerfectDay,
    achievementSummary: achievementSummary,
    evaluateAchievements: evaluateAchievements,
    syncAchievements: syncAchievements,
    rollover: rollover
  };
})(window);
