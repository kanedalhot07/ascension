/* ==========================================================================
   data.js — constantes de jeu : difficultés, courbe de niveaux, succès, etc.
   Modifier une valeur ici suffit à rééquilibrer tout le jeu.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});

  const DIFFICULTIES = {
    easy: {
      id: 'easy', label: 'Facile', short: 'Facile',
      xp: 12, gold: 6, heal: 3, penalty: 6,
      hint: 'Un petit geste, facile à tenir.'
    },
    medium: {
      id: 'medium', label: 'Moyen', short: 'Moyen',
      xp: 20, gold: 10, heal: 4, penalty: 9,
      hint: 'Demande un peu d’organisation.'
    },
    hard: {
      id: 'hard', label: 'Difficile', short: 'Difficile',
      xp: 32, gold: 16, heal: 5, penalty: 14,
      hint: 'Un vrai défi, qui forge la discipline.'
    }
  };

  const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

  const XP = {
    startGold: 80,
    maxHp: 100,
    maxLevel: 60,
    streakCap: 10,          // au-delà de 10 jours, le bonus ne progresse plus
    streakStep: 0.05,       // +5 % de XP par jour de série
    perfect: { xp: 25, gold: 15, hp: 10 },
    dailyRest: 10,          // PV récupérés au début de chaque nouvelle journée
    catchupDays: 14,        // nombre max de jours rattrapés au retour
    potion: { cost: 150, hp: 30 }
  };

  const TITLES = [
    { min: 1, name: 'Novice' },
    { min: 5, name: 'Initié' },
    { min: 10, name: 'Adepte' },
    { min: 15, name: 'Gardien' },
    { min: 25, name: 'Maître' },
    { min: 40, name: 'Légende' }
  ];

  const ICONS = [
    'water', 'book', 'run', 'lotus', 'dumbbell', 'code',
    'moon', 'pen', 'leaf', 'flame', 'heart', 'coffee'
  ];

  const ALL_ICONS = ICONS.concat(['bag', 'gift', 'trophy', 'shield', 'target', 'spark']);

  const HABIT_PRESETS = [
    { name: 'Boire 2 L d’eau', icon: 'water', difficulty: 'easy', days: [1, 2, 3, 4, 5, 6, 0] },
    { name: 'Lire 20 pages', icon: 'book', difficulty: 'medium', days: [1, 2, 3, 4, 5, 6, 0] },
    { name: '30 min de sport', icon: 'dumbbell', difficulty: 'hard', days: [1, 3, 5, 6] },
    { name: 'Méditer 10 minutes', icon: 'lotus', difficulty: 'easy', days: [1, 2, 3, 4, 5, 6, 0] },
    { name: 'Dormir avant 23 h', icon: 'moon', difficulty: 'medium', days: [1, 2, 3, 4, 5, 6, 0] },
    { name: 'Une heure de code', icon: 'code', difficulty: 'hard', days: [1, 2, 3, 4, 5] }
  ];

  const REWARD_PRESETS = [
    { name: 'Un café en terrasse', cost: 120, icon: 'coffee' },
    { name: 'Une heure de jeu', cost: 260, icon: 'flame' },
    { name: 'Une soirée film', cost: 420, icon: 'moon' }
  ];

  /**
   * Chaque succès est un prédicat pur sur un résumé de l'état.
   * Rien n'est stocké en double : les succès se recalculent au chargement.
   */
  const ACHIEVEMENTS = [
    { id: 'first', name: 'Premier pas', icon: 'flame', desc: 'Accomplir un premier rituel.', test: function (s) { return s.completions >= 1; } },
    { id: 'trio', name: 'Triade', icon: 'spark', desc: 'Tenir une série de 3 jours sur un rituel.', test: function (s) { return s.maxStreak >= 3; } },
    { id: 'week', name: 'Semaine de feu', icon: 'flame', desc: 'Tenir une série de 7 jours.', test: function (s) { return s.maxStreak >= 7; } },
    { id: 'month', name: 'Discipline de fer', icon: 'shield', desc: 'Tenir une série de 30 jours.', test: function (s) { return s.maxStreak >= 30; } },
    { id: 'perfect1', name: 'Sans faute', icon: 'check', desc: 'Réaliser une journée parfaite.', test: function (s) { return s.perfectDays >= 1; } },
    { id: 'perfect10', name: 'Sang-froid', icon: 'target', desc: 'Réaliser 10 journées parfaites.', test: function (s) { return s.perfectDays >= 10; } },
    { id: 'level5', name: 'Initié', icon: 'mountain', desc: 'Atteindre le niveau 5.', test: function (s) { return s.level >= 5; } },
    { id: 'level10', name: 'Adepte', icon: 'trophy', desc: 'Atteindre le niveau 10.', test: function (s) { return s.level >= 10; } },
    { id: 'level20', name: 'Gardien', icon: 'shield', desc: 'Atteindre le niveau 20.', test: function (s) { return s.level >= 20; } },
    { id: 'century', name: 'Centurion', icon: 'calendar', desc: 'Accomplir 100 rituels au total.', test: function (s) { return s.completions >= 100; } },
    { id: 'collector', name: 'Bon vivant', icon: 'bag', desc: 'Débloquer 3 récompenses.', test: function (s) { return s.rewardsBought >= 3; } },
    { id: 'explorer', name: 'Polyvalent', icon: 'leaf', desc: 'Suivre 5 rituels actifs en même temps.', test: function (s) { return s.activeHabits >= 5; } }
  ];

  App.data = {
    DIFFICULTIES: DIFFICULTIES,
    DIFFICULTY_ORDER: DIFFICULTY_ORDER,
    XP: XP,
    TITLES: TITLES,
    ICONS: ICONS,
    ALL_ICONS: ALL_ICONS,
    HABIT_PRESETS: HABIT_PRESETS,
    REWARD_PRESETS: REWARD_PRESETS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    VERSION: 1,
    STORAGE_KEY: 'ascension.save.v1'
  };
})(window);
