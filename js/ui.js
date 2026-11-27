/* ==========================================================================
   ui.js — rendu du tableau de bord, effets visuels, modale et notifications.
   Aucune règle de jeu ici : l'UI lit le state et délègue les calculs à game.js.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});
  const D = App.data;
  const U = App.utils;
  const G = App.game;

  const $ = U.el;
  const esc = U.escapeHTML;
  const fmt = U.formatNumber;
  const I = App.i18n;
  function t(key, params) { return I ? I.t(key, params) : key; }
  function titleName(name) { return I ? I.getTitle(name) : name; }
  function diffLabel(diff) { return I ? t('diff_' + diff.id) : diff.label; }

  /* ------------------------------------------------------------------ */
  /* Petits fragments                                                    */
  /* ------------------------------------------------------------------ */

  function icon(name, extraClass) {
    return '<svg class="icon ' + (extraClass || '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function medallionSVG() {
    return '' +
      '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<circle class="medal__orbit" cx="60" cy="60" r="54"></circle>' +
        '<circle class="medal__orbit medal__orbit--inner" cx="60" cy="60" r="45"></circle>' +
        '<g class="medal__rays">' +
          '<path d="M60 5v9M60 106v9M5 60h9M106 60h9M21 21l6 6M93 93l6 6M99 21l-6 6M27 93l-6 6"></path>' +
        '</g>' +
        '<circle class="medal__sun" cx="60" cy="44" r="13"></circle>' +
        '<path class="medal__peak" d="M22 84 47 49l12 16 10-12 29 31z"></path>' +
        '<path class="medal__ridge" d="M22 84 47 49l12 16 10-12 29 31"></path>' +
        '<path class="medal__snow" d="M42 56l5-7 5 7-5 3z"></path>' +
        '<path class="medal__horizon" d="M20 88h80"></path>' +
      '</svg>';
  }

  function tierForLevel(level) {
    if (level >= 20) return 4;
    if (level >= 10) return 3;
    if (level >= 5) return 2;
    return 1;
  }

  function medallion(level, extraClass) {
    return '<div class="medallion ' + (extraClass || '') + '" data-tier="' + tierForLevel(level) + '" aria-hidden="true">' +
      medallionSVG() + '</div>';
  }

  function daysLabel(days) {
    const set = days.slice().sort(function (a, b) { return a - b; }).join(',');
    if (set === '0,1,2,3,4,5,6') return t('all_days');
    if (set === '1,2,3,4,5') return t('weekdays');
    if (set === '0,6') return t('weekend');
    const names = t('weekday_short');
    return [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return days.indexOf(d) !== -1; })
      .map(function (d) { return Array.isArray(names) ? names[d].replace('.', '') : d; }).join(' · ');
  }

  function percent(value) {
    return Math.round(U.clamp(value, 0, 1) * 100);
  }

  function habitEvent(state, habitId, day) {
    return (state.ledger || []).find(function (e) {
      return e.type === 'habit' && e.day === day && e.habitId === habitId;
    }) || null;
  }

  /* ------------------------------------------------------------------ */
  /* Héros                                                               */
  /* ------------------------------------------------------------------ */

  function renderHero(state, today) {
    const totals = G.ledgerTotals(state);
    const level = G.levelFromXP(totals.xp);
    const status = G.statusForHp(totals.hp);
    const title = G.titleForLevel(level.level);
    const next = G.nextTitle(level.level);
    const streak = G.globalStreak(state, today);
    const xpPct = percent(level.progress);
    const hpPct = percent(totals.hp / D.XP.maxHp);
    const hpTone = totals.hp <= 0 ? 'ko' : totals.hp < 30 ? 'low' : totals.hp < 70 ? 'mid' : 'good';
    const xpLeft = level.isMax
      ? t('max_level_reached')
      : t('xp_left', { n: fmt(level.xpForNext - level.xpIntoLevel), next: level.level + 1 });
    const translateStatus = I && I.getLang() !== 'fr';
    const statusLabel = translateStatus ? I.getStatusLabel(status.id) : status.label;
    const statusHint = translateStatus ? I.getStatusHint(status.id) : status.hint;

    return '' +
      '<div class="hero__medallion">' + medallion(level.level) + '</div>' +
      '<div class="hero__main">' +
        '<div class="hero__top">' +
          '<div class="hero__id">' +
            '<p class="eyebrow">' + t('hero_eyebrow') + '</p>' +
            '<h1 class="hero__name">' + esc(state.player.name) + '</h1>' +
            '<p class="hero__title">' +
              '<span class="status-dot status-dot--' + status.id + '"></span>' +
              '<span>' + esc(titleName(title)) + '</span>' +
              '<span class="hero__sep">·</span>' +
              '<span>' + t('level', { n: level.level }) + '</span>' +
              (next ? '<span class="hero__next">' + esc(t('next_title', { title: titleName(next.name), n: next.min })) + '</span>' : '') +
            '</p>' +
          '</div>' +
          '<div class="hero__chips">' +
            '<div class="stat-chip stat-chip--gold" title="' + esc(t('purse_gold')) + '">' +
              icon('bag') +
              '<strong data-gold-value>' + fmt(totals.gold) + '</strong>' +
              '<small>' + t('gold_label') + '</small>' +
            '</div>' +
            '<div class="stat-chip stat-chip--ember" title="' + esc(t('streak_chip_title')) + '">' +
              icon('flame') +
              '<strong>' + streak + '</strong>' +
              '<small>' + (streak > 1 ? t('days_word') : t('day_word')) + '</small>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero__meters">' +
          '<div class="meter">' +
            '<div class="meter__head">' +
              '<span class="meter__label">' + t('xp_label') + '</span>' +
              '<span class="meter__value">' + fmt(totals.xp) + ' XP <em>' + xpLeft + '</em></span>' +
            '</div>' +
            '<div class="meter__track" role="progressbar" aria-label="' + esc(t('xp_label')) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + xpPct + '">' +
              '<div class="meter__fill meter__fill--xp" data-meter-fill="xp" style="width:' + xpPct + '%"></div>' +
            '</div>' +
          '</div>' +
          '<div class="meter">' +
            '<div class="meter__head">' +
              '<span class="meter__label">' + t('vitality_label') + ' <em class="status-pill status-pill--' + status.id + '" title="' + esc(statusHint) + '">' + esc(statusLabel) + '</em></span>' +
              '<span class="meter__value">' + totals.hp + ' / ' + D.XP.maxHp + ' ' + t('hp_short') + '</span>' +
            '</div>' +
            '<div class="meter__track" role="progressbar" aria-label="' + esc(t('vitality_label')) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + totals.hp + '">' +
              '<div class="meter__fill meter__fill--hp meter__fill--hp-' + hpTone + '" data-meter-fill="hp" style="width:' + hpPct + '%"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        (totals.hp <= 0
          ? '<p class="hero__warning">' + icon('info') + ' <strong>' + t('hero_retreat') + '</strong> ' + esc(statusHint) + '</p>'
          : '') +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* Rituels du jour                                                     */
  /* ------------------------------------------------------------------ */

  function habitCard(state, habit, today) {
    const done = G.isDone(state, habit.id, today);
    const streak = G.habitStreak(state, habit, today);
    const totals = G.ledgerTotals(state);
    const preview = G.habitReward(habit, streak, totals.hp);
    const ev = done ? habitEvent(state, habit.id, today) : null;
    const xp = ev ? ev.xp : preview.xp;
    const gold = ev ? ev.gold : preview.gold;
    const at = ev ? ev.at : G.completionAt(state, habit.id, today);
    const diff = D.DIFFICULTIES[habit.difficulty];
    // Pour un rituel déjà accompli, on affiche le multiplicateur réellement
    // appliqué au moment du gain, pas celui de la série actuelle (qui inclut
    // déjà ce jour et donnerait un chiffre incohérent avec l'XP affichée).
    const multiplier = ev && ev.meta && Number.isFinite(ev.meta.multiplier)
      ? ev.meta.multiplier
      : preview.multiplier;

    return '' +
      '<article class="habit' + (done ? ' is-done' : '') + '" data-habit-id="' + habit.id + '">' +
        '<div class="habit__icon">' + icon(habit.icon) + '</div>' +
        '<div class="habit__body">' +
          '<h3>' + esc(habit.name) + '</h3>' +
          '<p class="habit__meta">' +
            '<span class="tag tag--' + diff.id + '">' + diffLabel(diff) + '</span>' +
            '<span class="meta-xp">+' + xp + ' XP</span>' +
            '<span class="meta-gold">+' + gold + ' ' + t('gold_short') + '</span>' +
            (streak > 0 ? '<span class="meta-streak">' + icon('flame') + t('streak_days_short', { n: streak }) + '</span>' : '') +
            (multiplier > 1 ? '<span class="meta-mult" title="' + esc(t('streak_bonus_title')) + '">×' + multiplier.toFixed(2) + '</span>' : '') +
            (!done && preview.ko ? '<span class="tag tag--ko">' + t('retreat_penalty') + '</span>' : '') +
            (done && at ? '<span class="meta-time">' + icon('clock') + ' ' + U.formatTime(at) + '</span>' : '') +
          '</p>' +
        '</div>' +
        '<button class="habit__edit" type="button" data-action="edit-habit" data-id="' + habit.id + '" aria-label="' + esc(t('edit_habit', { name: habit.name })) + '">' +
          icon('pen') +
        '</button>' +
        '<button class="check" type="button" data-action="toggle-habit" data-id="' + habit.id + '" ' +
          'aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + esc(t(done ? 'cancel_habit' : 'complete_habit', { name: habit.name })) + '">' +
          icon('check') +
        '</button>' +
      '</article>';
  }

  function renderToday(state, today) {
    const stats = G.dayStats(state, today);
    const active = state.habits.filter(function (h) { return !h.archivedAt; });
    const rest = active.filter(function (h) { return !G.isScheduledOn(h, today); });
    const pct = percent(stats.ratio);

    const score = '' +
      '<div class="ring" style="--p:' + pct + '" role="img" aria-label="' + esc(t('ring_label', { n: stats.count, total: stats.total })) + '">' +
        '<span>' + (stats.total ? stats.count + '/' + stats.total : '—') + '</span>' +
      '</div>';

    let ticks = '';
    if (stats.total) {
      ticks = '<div class="day-meter" aria-hidden="true">' +
        stats.scheduled.map(function (h) {
          return '<span class="tick' + (G.isDone(state, h.id, today) ? ' is-done' : '') + '"></span>';
        }).join('') + '</div>';
    } else {
      ticks = '<p class="day-meter__rest">' + t('no_rituals_today') + '</p>';
    }

    let list = '';
    if (!active.length) {
      list = '<div class="empty">' +
        '<div class="empty__icon">' + icon('mountain') + '</div>' +
        '<h3>' + t('empty_title') + '</h3>' +
        '<p>' + t('empty_desc') + '</p>' +
      '</div>';
    } else if (!stats.total) {
      list = '<div class="empty empty--soft">' +
        '<div class="empty__icon">' + icon('moon') + '</div>' +
        '<h3>' + t('rest_day_title') + '</h3>' +
        '<p>' + t('rest_day_desc') + '</p>' +
      '</div>';
    } else {
      list = stats.scheduled.map(function (h) { return habitCard(state, h, today); }).join('');
    }

    const perfect = stats.isPerfect
      ? '<div class="perfect-banner">' + icon('spark') + '<span><strong>' + t('perfect_day') + '</strong> ' + t('perfect_bonus', { xp: D.XP.perfect.xp, gold: D.XP.perfect.gold, hp: D.XP.perfect.hp }) + '</span></div>'
      : '';

    const restHtml = rest.length
      ? '<details class="rest-block">' +
          '<summary>' + icon('clock') + '<span>' + t(rest.length > 1 ? 'rituals_resting_multi' : 'rituals_resting_single', { n: rest.length }) + '</span>' + icon('chevron', 'rest-block__chev') + '</summary>' +
          '<div class="rest-list">' +
            rest.map(function (h) {
              return '<div class="rest-row">' +
                '<span class="rest-row__icon">' + icon(h.icon) + '</span>' +
                '<span class="rest-row__name">' + esc(h.name) + '</span>' +
                '<span class="rest-row__days">' + daysLabel(h.days) + '</span>' +
                '<button class="icon-btn icon-btn--sm" type="button" data-action="edit-habit" data-id="' + h.id + '" aria-label="' + esc(t('edit_habit', { name: h.name })) + '">' + icon('pen') + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</details>'
      : '';

    return {
      score: score,
      meter: ticks + perfect,
      list: list,
      rest: restHtml,
      todayLabel: U.formatDayWithWeekday(today)
    };
  }

  /* ------------------------------------------------------------------ */
  /* Graphiques                                                          */
  /* ------------------------------------------------------------------ */

  function renderWeek(state, today) {
    const week = G.weekOverview(state, today);
    const max = Math.max(1, week.days.reduce(function (m, d) { return Math.max(m, d.xp); }, 0));
    const bars = week.days.map(function (d) {
      const height = d.xp ? Math.max(4, Math.round((d.xp / max) * 100)) : 0;
      const title = U.formatDayWithWeekday(d.day) + ' · ' + d.xp + ' XP · ' + t('week_bar_title', { n: d.done, total: d.total });
      return '<div class="week-day' + (d.isToday ? ' is-today' : '') + (d.isFuture ? ' is-future' : '') + '">' +
        '<span class="week-day__xp">' + (d.xp ? d.xp : '') + '</span>' +
        '<div class="week-bar" title="' + esc(title) + '">' +
          '<div class="week-bar__fill" style="height:' + height + '%"></div>' +
        '</div>' +
        '<span class="week-day__label">' + d.label + '</span>' +
      '</div>';
    }).join('');
    return { bars: bars, total: week.total };
  }

  function renderHeatmap(state, today) {
    const start = U.addDays(U.startOfWeek(today), -11 * 7);
    const cells = [];
    for (let i = 0; i < 84; i++) {
      const day = U.addDays(start, i);
      const stats = G.dayStats(state, day);
      let level = 'none';
      if (day > today) level = 'future';
      else if (stats.total === 0) level = 'none';
      else if (stats.count === 0) level = '0';
      else if (stats.ratio < 0.34) level = '1';
      else if (stats.ratio < 0.67) level = '2';
      else if (stats.ratio < 1) level = '3';
      else level = '4';

      const label = day > today
        ? U.formatDayWithWeekday(day) + ' · ' + t('heat_future')
        : stats.total
          ? U.formatDayWithWeekday(day) + ' · ' + t('week_bar_title', { n: stats.count, total: stats.total }) + (stats.isPerfect ? ' · ' + t('heat_perfect') : '')
          : U.formatDayWithWeekday(day) + ' · ' + t('heat_none');

      if (level === 'future') {
        cells.push('<span class="hm hm--future" aria-hidden="true"></span>');
      } else {
        cells.push('<button class="hm hm--' + level + (day === today ? ' is-today' : '') + '" type="button" ' +
          'data-action="day-detail" data-day="' + day + '" title="' + esc(label) + '" aria-label="' + esc(label) + '"></button>');
      }
    }
    return {
      cells: cells.join(''),
      rate: percent(G.completionRate(state, 84, today))
    };
  }

  function renderSeals(state) {
    const unlocked = Object.keys(state.achievements || {});
    return {
      html: D.ACHIEVEMENTS.map(function (a) {
        const isUnlocked = !!state.achievements[a.id];
        const date = state.achievements[a.id];
        const txt = I && I.achievement ? I.achievement(a) : a;
        return '<button class="seal' + (isUnlocked ? ' is-unlocked' : '') + '" type="button" data-open="seals" ' +
          'title="' + esc(txt.name + ' — ' + txt.desc + (isUnlocked ? ' ' + t('seal_obtained', { date: U.formatDayShort(date) }) : '')) + '">' +
          '<span class="seal__icon">' + icon(a.icon) + '</span>' +
          '<span class="seal__name">' + esc(txt.name) + '</span>' +
        '</button>';
      }).join(''),
      count: unlocked.length
    };
  }

  /* ------------------------------------------------------------------ */
  /* Rendu global                                                        */
  /* ------------------------------------------------------------------ */

  function renderSound(state) {
    const btn = $('#sound-toggle');
    if (!btn) return;
    const on = !state.settings || state.settings.sound !== false;
    btn.innerHTML = icon(on ? 'volume' : 'mute');
    btn.setAttribute('aria-label', on ? t('sound_mute') : t('sound_unmute'));
    btn.setAttribute('title', t('sound_title'));
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('is-muted', !on);
  }

  function renderAll(state) {
    const today = U.dayKey();
    const todayData = renderToday(state, today);
    const week = renderWeek(state, today);
    const heat = renderHeatmap(state, today);
    const seals = renderSeals(state);

    $('#topbar-date').textContent = U.formatDayLong(today);
    $('#today-label').textContent = todayData.todayLabel;
    $('#hero').innerHTML = renderHero(state, today);
    $('#day-score').innerHTML = todayData.score;
    $('#day-meter').innerHTML = todayData.meter;
    $('#habit-list').innerHTML = todayData.list;
    $('#rest-list').innerHTML = todayData.rest;
    $('#week-chart').innerHTML = week.bars;
    $('#week-total').textContent = fmt(week.total) + ' XP';
    $('#heatmap').innerHTML = heat.cells;
    $('#heatmap-rate').textContent = heat.rate + ' %';
    $('#seals').innerHTML = seals.html;
    $('#seals-count').textContent = seals.count + ' / ' + D.ACHIEVEMENTS.length;
    renderSound(state);

    return { totals: G.ledgerTotals(state), level: G.levelFromXP(G.ledgerTotals(state).xp) };
  }

  /** Anime les jauges de l'ancienne valeur vers la nouvelle (sans re-render). */
  function animateMeters(previous, state) {
    if (!previous || !state) return;
    const xpFill = document.querySelector('[data-meter-fill="xp"]');
    const hpFill = document.querySelector('[data-meter-fill="hp"]');
    const newTotals = G.ledgerTotals(state);
    if (!newTotals) return;
    const newLevel = G.levelFromXP(newTotals.xp);
    const prevLevel = G.levelFromXP(previous.xp);

    if (xpFill && newLevel.level === prevLevel.level) {
      xpFill.style.transition = 'none';
      xpFill.style.width = percent(prevLevel.progress) + '%';
      requestAnimationFrame(function () {
        xpFill.style.transition = '';
        xpFill.style.width = percent(newLevel.progress) + '%';
      });
    }
    if (hpFill) {
      hpFill.style.transition = 'none';
      hpFill.style.width = percent(previous.hp / D.XP.maxHp) + '%';
      requestAnimationFrame(function () {
        hpFill.style.transition = '';
        hpFill.style.width = percent(newTotals.hp / D.XP.maxHp) + '%';
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Onboarding                                                          */
  /* ------------------------------------------------------------------ */

  function renderPresetGrid(selected) {
    return (I ? I.habitPresets() : D.HABIT_PRESETS).map(function (preset, index) {
      const active = selected.indexOf(index) !== -1;
      return '<button class="preset' + (active ? ' is-selected' : '') + '" type="button" data-preset="' + index + '" aria-pressed="' + active + '">' +
        '<span class="preset__icon">' + icon(preset.icon) + '</span>' +
        '<span class="preset__text"><strong>' + esc(preset.name) + '</strong><small>' + diffLabel(D.DIFFICULTIES[preset.difficulty]) + '</small></span>' +
        '<span class="preset__check">' + icon('check') + '</span>' +
      '</button>';
    }).join('');
  }

  function showOnboarding(selected) {
    const overlay = $('#onboarding');
    overlay.hidden = false;
    document.body.classList.add('is-locked');
    $('#preset-grid').innerHTML = renderPresetGrid(selected || [0, 1, 2]);
    setTimeout(function () {
      const input = $('#onboarding-name');
      if (input) input.focus();
    }, 80);
  }

  function hideOnboarding() {
    const overlay = $('#onboarding');
    overlay.hidden = true;
    document.body.classList.remove('is-locked');
  }

  function onboardingOpen() {
    const overlay = $('#onboarding');
    return overlay && !overlay.hidden;
  }

  /* ------------------------------------------------------------------ */
  /* Modale générique                                                    */
  /* ------------------------------------------------------------------ */

  function openModal(options) {
    const modal = $('#modal');
    $('#modal-eyebrow').textContent = options.eyebrow || '';
    $('#modal-title').textContent = options.title || '';
    $('#modal-body').innerHTML = options.body || '';
    const foot = $('#modal-foot');
    foot.innerHTML = options.footer || '';
    foot.hidden = !options.footer;
    modal.classList.toggle('modal--wide', !!options.wide);
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    const focusTarget = modal.querySelector('[data-autofocus]') || modal.querySelector('input, select, textarea, button');
    if (focusTarget) setTimeout(function () { focusTarget.focus(); }, 40);
  }

  function closeModal() {
    const modal = $('#modal');
    if (modal && modal.open) modal.close();
  }

  function modalOpen() {
    const modal = $('#modal');
    return !!(modal && modal.open);
  }

  /* ------------------------------------------------------------------ */
  /* Toasts, effets, passage de niveau                                   */
  /* ------------------------------------------------------------------ */

  function toast(options) {
    const container = $('#toasts');
    if (!container) return;
    const node = document.createElement('div');
    node.className = 'toast toast--' + (options.type || 'info');
    node.innerHTML =
      '<span class="toast__icon">' + icon(options.icon || 'spark') + '</span>' +
      '<div class="toast__content">' +
        (options.title ? '<strong>' + esc(options.title) + '</strong>' : '') +
        '<span>' + esc(options.text || '') + '</span>' +
      '</div>';
    container.appendChild(node);
    while (container.children.length > 3) container.firstElementChild.remove();
    setTimeout(function () {
      node.classList.add('is-leaving');
      setTimeout(function () { node.remove(); }, 280);
    }, options.duration || 4000);
  }

  function fxFloat(x, y, text, kind) {
    const layer = $('#fx-layer');
    if (!layer) return;
    const span = document.createElement('span');
    span.className = 'xp-float xp-float--' + (kind || 'xp');
    span.textContent = text;
    span.style.left = x + 'px';
    span.style.top = y + 'px';
    layer.appendChild(span);
    setTimeout(function () { span.remove(); }, 1150);
  }

  function fxPulse(x, y, kind) {
    const layer = $('#fx-layer');
    if (!layer) return;
    const node = document.createElement('span');
    node.className = 'fx-pulse fx-pulse--' + (kind || 'xp');
    node.style.left = x + 'px';
    node.style.top = y + 'px';
    layer.appendChild(node);
    setTimeout(function () { node.remove(); }, 700);
  }

  function openLevelUp(info) {
    const overlay = $('#levelup');
    const multi = info.to - info.from > 1;
    $('#levelup-level').textContent = multi ? t('levels_range', { from: info.from, to: info.to }) : t('level', { n: info.to });
    $('#levelup-title').textContent = titleName(G.titleForLevel(info.to));
    $('#levelup-copy').textContent = multi ? t('levelup_multi') : t('levelup_single');
    const medal = $('#levelup-medallion');
    medal.innerHTML = medallionSVG();
    medal.setAttribute('data-tier', tierForLevel(info.to));

    const particles = $('#levelup-particles');
    particles.innerHTML = '';
    const colors = ['var(--gold)', 'var(--ember)', 'var(--jade)', 'var(--ember-2)'];
    for (let i = 0; i < 26; i++) {
      const span = document.createElement('span');
      span.style.setProperty('--a', (i * (360 / 26) + (i % 3) * 4) + 'deg');
      span.style.setProperty('--d', (90 + (i % 5) * 26) + 'px');
      span.style.setProperty('--delay', (i % 7) * 35 + 'ms');
      span.style.setProperty('--size', (3 + (i % 4) * 2) + 'px');
      span.style.setProperty('--color', colors[i % colors.length]);
      particles.appendChild(span);
    }

    overlay.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () { overlay.classList.add('is-open'); });
    const btn = overlay.querySelector('[data-action="close-levelup"]');
    if (btn) setTimeout(function () { btn.focus(); }, 120);
  }

  function closeLevelUp() {
    const overlay = $('#levelup');
    if (!overlay || overlay.hidden) return;
    overlay.classList.remove('is-open');
    setTimeout(function () {
      overlay.hidden = true;
      if (!modalOpen() && !onboardingOpen()) document.body.classList.remove('is-locked');
    }, 240);
  }

  function levelUpOpen() {
    const overlay = $('#levelup');
    return !!(overlay && !overlay.hidden);
  }

  App.ui = {
    icon: icon,
    medallion: medallion,
    medallionSVG: medallionSVG,
    tierForLevel: tierForLevel,
    daysLabel: daysLabel,
    percent: percent,
    habitEvent: habitEvent,
    renderAll: renderAll,
    renderSound: renderSound,
    renderHero: renderHero,
    renderToday: renderToday,
    renderWeek: renderWeek,
    renderHeatmap: renderHeatmap,
    renderSeals: renderSeals,
    renderPresetGrid: renderPresetGrid,
    animateMeters: animateMeters,
    showOnboarding: showOnboarding,
    hideOnboarding: hideOnboarding,
    onboardingOpen: onboardingOpen,
    openModal: openModal,
    closeModal: closeModal,
    modalOpen: modalOpen,
    toast: toast,
    fxFloat: fxFloat,
    fxPulse: fxPulse,
    openLevelUp: openLevelUp,
    closeLevelUp: closeLevelUp,
    levelUpOpen: levelUpOpen
  };
})(window);
