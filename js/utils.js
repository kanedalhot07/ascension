/* ==========================================================================
   utils.js — outils partagés (dates locales, DOM, formatage)
   Aucune dépendance. Tout est exposé dans window.Ascension.utils.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});

  const DAY_MS = 86400000;
  const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
    'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const WEEKDAYS_SHORT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const WEEKDAYS_LETTER = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /**
   * Clé de jour locale (AAAA-MM-JJ).
   * On n'utilise volontairement PAS toISOString() : celui-ci convertit en UTC
   * et décale la date après 23 h en heure française/marocaine.
   */
  function dayKey(date) {
    const d = date ? new Date(date) : new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /** Convertit une clé en Date locale à midi (évite les surprises de fuseau/DST). */
  function parseDay(key) {
    if (key instanceof Date) return new Date(key.getFullYear(), key.getMonth(), key.getDate(), 12);
    const parts = String(key).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12);
  }

  function addDays(key, delta) {
    const d = parseDay(key);
    d.setDate(d.getDate() + delta);
    return dayKey(d);
  }

  function diffDays(from, to) {
    return Math.round((parseDay(to) - parseDay(from)) / DAY_MS);
  }

  function weekdayOf(key) {
    return parseDay(key).getDay();
  }

  /** Lundi de la semaine contenant `key`. */
  function startOfWeek(key) {
    const offset = (weekdayOf(key) + 6) % 7;
    return addDays(key, -offset);
  }

  function isFuture(key, today) {
    return key > (today || dayKey());
  }

  function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
  }

  function formatDayLong(key) {
    const d = parseDay(key);
    const locale = (App.i18n && App.i18n.getLocale) ? App.i18n.getLocale() : 'fr-FR';
    try {
      return capitalize(new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d));
    } catch (e) {
      return capitalize(WEEKDAYS_SHORT[d.getDay()].replace('.', '') + ' ' +
        d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear());
    }
  }

  function formatDayShort(key) {
    const d = parseDay(key);
    const locale = (App.i18n && App.i18n.getLocale) ? App.i18n.getLocale() : 'fr-FR';
    try {
      return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(d);
    } catch (e) {
      return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
    }
  }

  function formatDayWithWeekday(key) {
    const d = parseDay(key);
    const locale = (App.i18n && App.i18n.getLocale) ? App.i18n.getLocale() : 'fr-FR';
    try {
      return capitalize(new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(d));
    } catch (e) {
      return capitalize(WEEKDAYS_SHORT[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()]);
    }
  }

  function formatTime(timestamp) {
    const d = new Date(timestamp);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function formatNumber(n) {
    const locale = (App.i18n && App.i18n.getLocale) ? App.i18n.getLocale() : 'fr-FR';
    const opts = (locale.startsWith('ar')) ? { numberingSystem: 'latn' } : {};
    return new Intl.NumberFormat(locale, opts).format(Math.round(n));
  }

  function getWeekdayLetter(day) {
    if (App.i18n && App.i18n.t) {
      const letters = App.i18n.t('weekday_letters');
      if (Array.isArray(letters) && letters[day]) return letters[day];
    }
    return WEEKDAYS_LETTER[day] || 'D';
  }

  function plural(n, singular, pluralForm) {
    return n + ' ' + (n > 1 ? (pluralForm || singular + 's') : singular);
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' +
      Math.random().toString(36).slice(2, 7);
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function el(selector, root) {
    return (root || document).querySelector(selector);
  }

  function els(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function debounce(fn, delay) {
    let timer = null;
    return function () {
      const args = arguments;
      const ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, delay);
    };
  }

  /** Minuit local du jour courant, utile pour le prochain rafraîchissement. */
  function msUntilNextDay() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    return next - now;
  }

  App.utils = {
    DAY_MS: DAY_MS,
    MONTHS_SHORT: MONTHS_SHORT,
    WEEKDAYS_SHORT: WEEKDAYS_SHORT,
    WEEKDAYS_LETTER: WEEKDAYS_LETTER,
    getWeekdayLetter: getWeekdayLetter,
    pad2: pad2,
    dayKey: dayKey,
    parseDay: parseDay,
    addDays: addDays,
    diffDays: diffDays,
    weekdayOf: weekdayOf,
    startOfWeek: startOfWeek,
    isFuture: isFuture,
    capitalize: capitalize,
    formatDayLong: formatDayLong,
    formatDayShort: formatDayShort,
    formatDayWithWeekday: formatDayWithWeekday,
    formatTime: formatTime,
    formatNumber: formatNumber,
    plural: plural,
    clamp: clamp,
    uid: uid,
    escapeHTML: escapeHTML,
    el: el,
    els: els,
    download: download,
    debounce: debounce,
    msUntilNextDay: msUntilNextDay
  };
})(window);
