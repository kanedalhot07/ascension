/* ==========================================================================
   modals.js — contenu des fenêtres (rituel, boutique, stats, données, règles).
   Les formulaires sont soumis dans app.js : ici, on ne fait que produire le HTML.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});
  const D = App.data;
  const U = App.utils;
  const G = App.game;
  const UI = App.ui;
  const esc = U.escapeHTML;
  const fmt = U.formatNumber;
  const icon = UI.icon;
  const I = App.i18n;
  function t(key, params) { return I ? I.t(key, params) : key; }
  function diffLabel(d) { return I ? t('diff_' + d.id) : d.label; }
  function diffHint(d) { return I ? t('diff_' + d.id + '_hint') : d.hint; }
  function titleName(name) { return I ? I.getTitle(name) : name; }
  function ach(a) { return I && I.achievement ? I.achievement(a) : a; }
  function locale() { return I ? I.getLocale() : 'fr-FR'; }
  const closeBtn = function () {
    return '<button class="btn btn--ghost" type="button" data-action="close-modal">' + t('close') + '</button>';
  };

  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const REWARD_ICONS = ['coffee', 'flame', 'moon', 'gift', 'bag', 'heart', 'book', 'code', 'leaf', 'spark'];

  function dayToggles(selected) {
    return DAY_ORDER.map(function (day) {
      const active = selected.indexOf(day) !== -1;
      return '<button class="day-toggle' + (active ? ' is-selected' : '') + '" type="button" data-day="' + day + '" ' +
        'aria-pressed="' + active + '" aria-label="' + esc(t('weekday_full')[day]) + '">' +
        U.getWeekdayLetter(day) + '</button>';
    }).join('');
  }

  function iconPicker(selected, icons) {
    return (icons || D.ICONS).map(function (name) {
      return '<button class="icon-choice' + (name === selected ? ' is-selected' : '') + '" type="button" data-icon="' + name + '" ' +
        'aria-pressed="' + (name === selected) + '" aria-label="' + esc(t('m_icon_aria', { name: name })) + '">' + icon(name) + '</button>';
    }).join('');
  }

  /* ------------------------------------------------------------------ */
  /* Rituel                                                              */
  /* ------------------------------------------------------------------ */

  function habitForm(state, habit) {
    const editing = !!habit;
    const current = habit || {
      name: '',
      icon: 'flame',
      difficulty: 'medium',
      days: [1, 2, 3, 4, 5, 6, 0]
    };
    const diff = D.DIFFICULTIES[current.difficulty];

    const body = '' +
      '<form class="form" id="habit-form" data-id="' + (editing ? habit.id : '') + '">' +
        '<label class="field">' +
          '<span class="field-label">' + t('habit_name_label') + '</span>' +
          '<input class="input" name="name" maxlength="80" required value="' + esc(current.name) + '" ' +
            'placeholder="' + esc(t('habit_name_placeholder')) + '" autocomplete="off" data-autofocus>' +
        '</label>' +

        '<p class="field-label">' + t('habit_icon_label') + '</p>' +
        '<div class="icon-picker" role="group" aria-label="' + esc(t('m_choose_icon')) + '">' + iconPicker(current.icon) + '</div>' +

        '<p class="field-label">' + t('habit_diff_label') + ' <span class="field-note" id="difficulty-preview">+' + diff.xp + ' XP · +' + diff.gold + ' ' + t('gold_short') + ' · ' + diff.heal + ' ' + t('hp_short') + '</span></p>' +
        '<div class="difficulty-picker" role="group" aria-label="' + esc(t('m_choose_diff')) + '">' +
          D.DIFFICULTY_ORDER.map(function (id) {
            const d = D.DIFFICULTIES[id];
            return '<button class="difficulty-option' + (id === current.difficulty ? ' is-selected' : '') + '" type="button" data-difficulty="' + id + '" aria-pressed="' + (id === current.difficulty) + '">' +
              '<strong>' + diffLabel(d) + '</strong>' +
              '<span>+' + d.xp + ' XP · +' + d.gold + ' ' + t('gold_short') + '</span>' +
              '<small>' + esc(diffHint(d)) + '</small>' +
            '</button>';
          }).join('') +
        '</div>' +

        '<p class="field-label">' + t('habit_days_label') + '</p>' +
        '<div class="day-picker" role="group" aria-label="' + esc(t('m_choose_days')) + '">' + dayToggles(current.days) + '</div>' +

        '<p class="hint">' + (editing ? t('habit_edit_hint') : t('habit_new_hint')) + '</p>' +
      '</form>';

    const footer = '' +
      (editing ? '<button class="btn btn--danger-ghost" type="button" data-action="archive-habit" data-id="' + habit.id + '">' + icon('trash') + ' ' + t('archive_btn') + '</button>' : '') +
      '<span class="spacer"></span>' +
      '<button class="btn btn--ghost" type="button" data-action="close-modal">' + t('cancel_btn') + '</button>' +
      '<button class="btn btn--primary" type="submit" form="habit-form">' + (editing ? t('save') : t('m_create_ritual_btn')) + '</button>';

    return {
      eyebrow: editing ? t('m_edit_eyebrow') : t('m_new_eyebrow'),
      title: editing ? t('modal_edit_habit_title') : t('m_create_ritual_title'),
      body: body,
      footer: footer
    };
  }

  /* ------------------------------------------------------------------ */
  /* Récompense personnalisée                                            */
  /* ------------------------------------------------------------------ */

  function rewardForm() {
    const body = '' +
      '<form class="form" id="reward-form">' +
        '<label class="field">' +
          '<span class="field-label">' + t('m_reward_name') + '</span>' +
          '<input class="input" name="name" maxlength="80" required placeholder="' + esc(t('m_reward_placeholder')) + '" autocomplete="off" data-autofocus>' +
        '</label>' +
        '<label class="field">' +
          '<span class="field-label">' + t('m_reward_cost') + '</span>' +
          '<input class="input" name="cost" type="number" min="10" max="9999" step="10" value="150" required>' +
        '</label>' +
        '<p class="field-label">' + t('habit_icon_label') + '</p>' +
        '<div class="icon-picker icon-picker--rewards" role="group" aria-label="' + esc(t('m_choose_icon')) + '">' + iconPicker('gift', REWARD_ICONS) + '</div>' +
        '<p class="hint">' + t('m_reward_hint') + '</p>' +
      '</form>';
    return {
      eyebrow: t('m_shop_eyebrow'),
      title: t('m_add_reward_title'),
      body: body,
      footer: '<button class="btn btn--ghost" type="button" data-action="close-modal">' + t('cancel_btn') + '</button>' +
        '<button class="btn btn--primary" type="submit" form="reward-form">' + t('m_add') + '</button>'
    };
  }

  /* ------------------------------------------------------------------ */
  /* Boutique                                                            */
  /* ------------------------------------------------------------------ */

  function shop(state) {
    const totals = G.ledgerTotals(state);
    const potion = D.XP.potion;
    const canPotion = totals.hp < D.XP.maxHp && totals.gold >= potion.cost;
    const purchases = (state.ledger || []).filter(function (e) { return e.type === 'reward'; })
      .sort(function (a, b) { return b.at - a.at; }).slice(0, 4);

    const potionHtml = '' +
      '<div class="shop-feature">' +
        '<span class="shop-feature__icon">' + icon('heart') + '</span>' +
        '<div class="shop-feature__text">' +
          '<strong>' + t('m_potion_title') + '</strong>' +
          '<small>' + t('m_potion_desc', { hp: potion.hp }) + '</small>' +
        '</div>' +
        '<button class="btn btn--small" type="button" data-action="buy-potion" ' + (canPotion ? '' : 'disabled') + '>' +
          fmt(potion.cost) + ' ' + t('gold_short') +
        '</button>' +
      '</div>';

    const rewardsHtml = state.rewards.map(function (r) {
      const affordable = totals.gold >= r.cost;
      return '<div class="shop-item">' +
        '<span class="shop-item__icon">' + icon(r.icon) + '</span>' +
        '<div class="shop-item__text"><strong>' + esc(r.name) + '</strong><small>' + fmt(r.cost) + ' ' + t('gold_short') + '</small></div>' +
        '<button class="btn btn--small btn--ghost" type="button" data-action="buy-reward" data-id="' + r.id + '" ' + (affordable ? '' : 'disabled') + '>' +
          (affordable ? t('m_unlock') : t('m_too_expensive')) +
        '</button>' +
        '<button class="icon-btn icon-btn--sm shop-item__remove" type="button" data-action="delete-reward" data-id="' + r.id + '" aria-label="' + esc(t('m_delete_aria', { name: r.name })) + '">' + icon('trash') + '</button>' +
      '</div>';
    }).join('');

    const history = purchases.length
      ? '<p class="field-label">' + t('m_recent_purchases') + '</p><ul class="history">' +
          purchases.map(function (e) {
            return '<li><span>' + esc((e.meta && e.meta.name) || t('m_reward_fallback')) + '</span><small>' + U.formatDayShort(e.day) + ' · −' + Math.abs(e.gold || 0) + ' ' + t('gold_short') + '</small></li>';
          }).join('') + '</ul>'
      : '';

    const body = '' +
      '<div class="purse">' +
        '<span class="purse__icon">' + icon('bag') + '</span>' +
        '<div><small>' + t('m_your_purse') + '</small><strong>' + fmt(totals.gold) + ' ' + t('gold_short') + '</strong></div>' +
        '<span class="purse__hp">' + icon('heart') + ' ' + totals.hp + ' ' + t('hp_short') + '</span>' +
      '</div>' +
      '<p class="field-label">' + t('m_healing') + '</p>' +
      potionHtml +
      '<div class="label-row"><p class="field-label">' + t('m_your_rewards') + '</p>' +
        '<button class="text-btn" type="button" data-action="new-reward">' + icon('plus') + ' ' + t('m_add') + '</button>' +
      '</div>' +
      '<div class="shop-list">' + rewardsHtml + '</div>' +
      history;

    return {
      eyebrow: t('m_purse_eyebrow'),
      title: t('m_rewards_title'),
      body: body,
      footer: '<p class="modal-foot-note">' + t('m_gold_note') + '</p>' + closeBtn()
    };
  }

  /* ------------------------------------------------------------------ */
  /* Statistiques                                                        */
  /* ------------------------------------------------------------------ */

  function xpChart(state, today, days) {
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const day = U.addDays(today, -i);
      data.push({ day: day, xp: G.dailyXP(state, day) });
    }
    const max = Math.max(1, data.reduce(function (m, d) { return Math.max(m, d.xp); }, 0));
    const W = 620;
    const H = 170;
    const pad = 10;
    const step = (W - pad * 2) / (days - 1);
    const points = data.map(function (d, i) {
      const x = pad + i * step;
      const y = H - pad - (d.xp / max) * (H - pad * 2);
      return { x: x, y: y, d: d };
    });
    const line = points.map(function (p, i) {
      return (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }).join(' ');
    const area = line + ' L ' + (W - pad) + ' ' + (H - pad) + ' L ' + pad + ' ' + (H - pad) + ' Z';
    const grid = [0.25, 0.5, 0.75].map(function (r) {
      const y = pad + (H - pad * 2) * r;
      return '<line class="chart-grid" x1="' + pad + '" y1="' + y + '" x2="' + (W - pad) + '" y2="' + y + '"></line>';
    }).join('');
    const last = points[points.length - 1];

    return '' +
      '<div class="chart">' +
        '<div class="chart__head"><span>' + t('m_xp_gained_days', { n: days }) + '</span><strong>' + t('m_xp_max', { n: fmt(max) }) + '</strong></div>' +
        '<svg class="line-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('m_xp_curve_aria', { n: days })) + '">' +
          '<defs><linearGradient id="statsArea" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#e8753b" stop-opacity=".35"></stop>' +
            '<stop offset="1" stop-color="#e8753b" stop-opacity="0"></stop>' +
          '</linearGradient></defs>' +
          grid +
          '<path class="chart-area" d="' + area + '"></path>' +
          '<path class="chart-line" d="' + line + '"></path>' +
          '<circle class="chart-dot" cx="' + last.x + '" cy="' + last.y + '" r="4"></circle>' +
        '</svg>' +
        '<div class="chart-caption"><span>' + U.formatDayShort(data[0].day) + '</span><span>' + t('m_today') + '</span></div>' +
      '</div>';
  }

  function stats(state) {
    const today = U.dayKey();
    const totals = G.ledgerTotals(state);
    const level = G.levelFromXP(totals.xp);
    const rate = G.completionRate(state, 30, today);
    const best = G.bestStreak(state, today);
    const perfect = G.perfectDayCount(state, today);
    const completions = G.totalCompletions(state);
    const active = state.habits.filter(function (h) { return !h.archivedAt; }).length;
    const daysActive = U.diffDays(G.earliestDay(state), today) + 1;

    const counts = { easy: 0, medium: 0, hard: 0 };
    (state.ledger || []).forEach(function (e) {
      if (e.type !== 'habit') return;
      const id = (e.meta && e.meta.difficulty) || 'medium';
      if (counts[id] != null) counts[id]++;
    });
    const diffTotal = Math.max(1, counts.easy + counts.medium + counts.hard);
    const diffBars = D.DIFFICULTY_ORDER.map(function (id) {
      const d = D.DIFFICULTIES[id];
      const pct = Math.round((counts[id] / diffTotal) * 100);
      return '<div class="diff-row">' +
        '<span class="diff-row__label">' + diffLabel(d) + '</span>' +
        '<div class="diff-row__track"><span class="diff-row__fill diff-row__fill--' + id + '" style="width:' + pct + '%"></span></div>' +
        '<span class="diff-row__value">' + counts[id] + '</span>' +
      '</div>';
    }).join('');

    const cards = [
      { label: t('m_level'), value: level.level, sub: titleName(G.titleForLevel(level.level)) },
      { label: t('m_total_xp'), value: fmt(totals.xp), sub: t('m_since_start') },
      { label: t('m_rate_30'), value: Math.round(rate * 100) + ' %', sub: t('m_rituals_done') },
      { label: t('m_best_streak'), value: best, sub: best > 1 ? t('m_days_in_row') : t('m_day_in_row') },
      { label: t('m_perfect_days'), value: perfect, sub: t('m_no_miss') },
      { label: t('m_rituals_completed'), value: fmt(completions), sub: t('m_in_total') }
    ];

    const body = '' +
      '<div class="stat-grid">' +
        cards.map(function (c) {
          return '<div class="stat-card"><small>' + c.label + '</small><strong>' + c.value + '</strong><span>' + c.sub + '</span></div>';
        }).join('') +
      '</div>' +
      xpChart(state, today, 30) +
      '<div class="stats-columns">' +
        '<div><p class="field-label">' + t('m_by_difficulty') + '</p><div class="diff-list">' + diffBars + '</div></div>' +
        '<div class="stats-meta">' +
          '<p class="field-label">' + t('m_your_journey') + '</p>' +
          '<ul class="meta-list">' +
            '<li><span>' + t('m_active_rituals') + '</span><strong>' + active + '</strong></li>' +
            '<li><span>' + t('m_tracking_days') + '</span><strong>' + Math.max(1, daysActive) + '</strong></li>' +
            '<li><span>' + t('purse_gold') + '</span><strong>' + fmt(totals.gold) + '</strong></li>' +
            '<li><span>' + t('vitality_label') + '</span><strong>' + totals.hp + ' / ' + D.XP.maxHp + '</strong></li>' +
          '</ul>' +
        '</div>' +
      '</div>';

    return {
      eyebrow: t('m_your_journey'),
      title: t('nav_stats'),
      body: body,
      wide: true,
      footer: closeBtn()
    };
  }

  /* ------------------------------------------------------------------ */
  /* Données / réglages                                                  */
  /* ------------------------------------------------------------------ */

  function data(state) {
    const size = App.store.storageSize(state);
    const sizeLabel = size > 1024 ? t('m_kb', { n: (size / 1024).toFixed(1) }) : t('m_bytes', { n: size });
    const created = new Date(state.createdAt);
    const createdLabel = isNaN(created.getTime()) ? '—' : created.toLocaleDateString(locale());
    const updated = new Date(state.updatedAt);
    const updatedLabel = isNaN(updated.getTime()) ? '—' : updated.toLocaleString(locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    const sound = !state.settings || state.settings.sound !== false;

    const body = '' +
      '<div class="data-banner">' + icon('lock') +
        '<p><strong>' + t('m_local_title') + '</strong> ' + t('m_local_desc') + '</p>' +
      '</div>' +
      '<div class="data-grid">' +
        '<div class="data-cell"><small>' + t('m_created_on') + '</small><strong>' + createdLabel + '</strong></div>' +
        '<div class="data-cell"><small>' + t('m_last_save') + '</small><strong>' + updatedLabel + '</strong></div>' +
        '<div class="data-cell"><small>' + t('m_data_size') + '</small><strong>' + sizeLabel + '</strong></div>' +
        '<div class="data-cell"><small>' + t('m_version') + '</small><strong>v' + state.version + '</strong></div>' +
      '</div>' +
      '<div class="data-actions">' +
        '<button class="btn" type="button" data-action="export-data">' + icon('download') + ' ' + t('m_export') + '</button>' +
        '<button class="btn" type="button" data-action="import-data">' + icon('upload') + ' ' + t('m_import') + '</button>' +
        '<input type="file" id="import-file" accept="application/json,.json" hidden>' +
        '<button class="btn btn--danger-ghost" type="button" data-action="reset-data">' + icon('refresh') + ' ' + t('m_reset') + '</button>' +
      '</div>' +
      '<div class="setting-row">' +
        '<div><strong>' + t('m_sounds') + '</strong><small>' + t('m_sounds_desc') + '</small></div>' +
        '<button class="switch' + (sound ? ' is-on' : '') + '" type="button" data-action="toggle-sound" role="switch" aria-checked="' + sound + '" aria-label="' + esc(t('m_sounds_aria')) + '"><span></span></button>' +
      '</div>' +
      '<p class="hint">' + t('m_data_hint') + '</p>';

    return {
      eyebrow: t('m_settings_eyebrow'),
      title: t('m_data_title'),
      body: body,
      footer: closeBtn()
    };
  }

  /* ------------------------------------------------------------------ */
  /* Sceaux                                                              */
  /* ------------------------------------------------------------------ */

  function seals(state) {
    const unlocked = Object.keys(state.achievements || {}).length;
    const pct = Math.round((unlocked / D.ACHIEVEMENTS.length) * 100);
    const body = '' +
      '<div class="seals-progress">' +
        '<div class="meter__track"><div class="meter__fill meter__fill--gold" style="width:' + pct + '%"></div></div>' +
        '<span>' + t('m_obtained_count', { n: unlocked, total: D.ACHIEVEMENTS.length }) + '</span>' +
      '</div>' +
      '<div class="seal-grid">' +
        D.ACHIEVEMENTS.map(function (a) {
          const date = state.achievements[a.id];
          const txt = ach(a);
          return '<div class="seal-card' + (date ? ' is-unlocked' : '') + '">' +
            '<span class="seal-card__icon">' + icon(date ? a.icon : 'lock') + '</span>' +
            '<div><strong>' + esc(txt.name) + '</strong><p>' + esc(txt.desc) + '</p>' +
              '<small>' + (date ? t('seal_obtained', { date: U.formatDayShort(date) }) : t('m_to_unlock')) + '</small>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    return {
      eyebrow: t('m_collection'),
      title: t('m_seals_title'),
      body: body,
      wide: true,
      footer: closeBtn()
    };
  }

  /* ------------------------------------------------------------------ */
  /* Règles                                                              */
  /* ------------------------------------------------------------------ */

  function rules() {
    const levels = [1, 2, 3, 4, 5].map(function (l) {
      return '<li><span>' + t('m_rules_level_row', { a: l, b: l + 1 }) + '</span><strong>' + G.xpForLevel(l) + ' XP</strong></li>';
    }).join('');

    const body = '' +
      '<div class="rules">' +
        '<section class="rule">' +
          '<span class="rule__icon">' + icon('spark') + '</span>' +
          '<div><h3>' + t('m_r1_title') + '</h3>' +
            '<p>' + t('m_r1_p1') + '</p>' +
            '<p>' + t('m_r1_p2') + '</p>' +
            '<p>' + t('m_r1_p3', { xp: D.XP.perfect.xp, gold: D.XP.perfect.gold, hp: D.XP.perfect.hp }) + '</p>' +
          '</div>' +
        '</section>' +
        '<section class="rule">' +
          '<span class="rule__icon">' + icon('mountain') + '</span>' +
          '<div><h3>' + t('m_r2_title') + '</h3>' +
            '<p>' + t('m_r2_p1') + '</p>' +
            '<ul class="level-list">' + levels + '</ul>' +
            '<p>' + t('m_r2_p2', { from: titleName('Novice'), to: titleName('Légende') }) + '</p>' +
          '</div>' +
        '</section>' +
        '<section class="rule">' +
          '<span class="rule__icon">' + icon('heart') + '</span>' +
          '<div><h3>' + t('vitality_label') + '</h3>' +
            '<p>' + t('m_r3_p1') + '</p>' +
            '<p>' + t('m_r3_p2', { n: D.XP.dailyRest }) + '</p>' +
            '<p>' + t('m_r3_p3') + '</p>' +
          '</div>' +
        '</section>' +
        '<section class="rule">' +
          '<span class="rule__icon">' + icon('bag') + '</span>' +
          '<div><h3>' + t('m_r4_title') + '</h3>' +
            '<p>' + t('m_r4_p1') + '</p>' +
            '<p>' + t('m_r4_p2') + '</p>' +
          '</div>' +
        '</section>' +
        '<section class="rule">' +
          '<span class="rule__icon">' + icon('calendar') + '</span>' +
          '<div><h3>' + t('m_r5_title') + '</h3>' +
            '<p>' + t('m_r5_p1') + '</p>' +
            '<p>' + t('m_r5_p2') + '</p>' +
          '</div>' +
        '</section>' +
        '<section class="rule">' +
          '<span class="rule__icon">' + icon('lock') + '</span>' +
          '<div><h3>' + t('m_r6_title') + '</h3>' +
            '<p>' + t('m_r6_p1') + '</p>' +
          '</div>' +
        '</section>' +
      '</div>';

    return {
      eyebrow: t('m_rules_eyebrow'),
      title: t('footer_rules'),
      body: body,
      wide: true,
      footer: '<button class="btn btn--ghost" type="button" data-action="close-modal">' + t('m_got_it') + '</button>'
    };
  }

  /* ------------------------------------------------------------------ */
  /* Détail d'une journée                                                */
  /* ------------------------------------------------------------------ */

  function dayDetail(state, day) {
    const summary = G.daySummary(state, day);
    const stats = summary.stats;
    const rows = stats.scheduled.map(function (h) {
      const done = G.isDone(state, h.id, day);
      const ev = UI.habitEvent(state, h.id, day);
      return '<li class="day-row' + (done ? ' is-done' : '') + '">' +
        '<span class="day-row__icon">' + icon(h.icon) + '</span>' +
        '<span class="day-row__name">' + esc(h.name) + '</span>' +
        '<span class="day-row__state">' + (done
          ? icon('check') + ' ' + (ev ? U.formatTime(ev.at) : t('m_done'))
          : icon('close') + ' ' + t('m_missed')) + '</span>' +
      '</li>';
    }).join('');

    const body = '' +
      '<div class="day-summary">' +
        '<div class="day-summary__stat"><small>' + t('m_rituals') + '</small><strong>' + stats.count + ' / ' + stats.total + '</strong></div>' +
        '<div class="day-summary__stat"><small>' + t('m_xp_gained') + '</small><strong>' + summary.xp + '</strong></div>' +
        '<div class="day-summary__stat"><small>' + t('m_status') + '</small><strong>' + (summary.perfect ? t('m_perfect') : stats.total ? t('m_partial') : t('m_rest')) + '</strong></div>' +
      '</div>' +
      (stats.total
        ? '<ul class="day-list">' + rows + '</ul>'
        : '<p class="hint">' + t('m_nothing_scheduled') + '</p>') +
      (summary.penalties.length
        ? '<p class="day-penalty">' + icon('heart') + ' ' + t('m_missed_penalty', {
            n: summary.penalties.length,
            hp: summary.penalties.reduce(function (s, e) { return s + Math.abs(e.hp || 0); }, 0)
          }) + '</p>'
        : '');

    return {
      eyebrow: t('m_journal'),
      title: U.formatDayWithWeekday(day),
      body: body,
      footer: closeBtn()
    };
  }

  /* ------------------------------------------------------------------ */
  /* Rapport de l'aube                                                   */
  /* ------------------------------------------------------------------ */

  function dawn(report, state) {
    const totals = G.ledgerTotals(state);
    const missed = report.missed.slice(0, 6);
    const more = report.missed.length - missed.length;
    const perfect = report.perfect.slice(0, 3);

    let body = '<p class="dawn__lead">' + t('m_dawn_lead') + '</p>';

    if (missed.length) {
      body += '<div class="dawn__block dawn__block--bad">' +
        '<p class="field-label">' + t('m_missed_rituals') + '</p>' +
        '<ul class="dawn-list">' +
          missed.map(function (m) {
            return '<li><span>' + esc(m.name) + '</span><strong>−' + m.hp + ' ' + t('hp_short') + '</strong></li>';
          }).join('') +
        '</ul>' +
        (more > 0 ? '<p class="hint">' + t('m_more_missed', { n: more }) + '</p>' : '') +
      '</div>';
    }
    if (perfect.length) {
      body += '<div class="dawn__block dawn__block--good">' +
        '<p class="field-label">' + t('m_perfect_days') + '</p>' +
        '<ul class="dawn-list">' +
          perfect.map(function (day) {
            return '<li><span>' + U.formatDayWithWeekday(day) + '</span><strong>+' + D.XP.perfect.xp + ' XP</strong></li>';
          }).join('') +
        '</ul>' +
      '</div>';
    }
    if (!missed.length && !perfect.length) {
      body += '<div class="dawn__block dawn__block--good"><p>' + t('m_nothing_to_report') + '</p></div>';
    }
    if (report.skippedDays) {
      body += '<p class="hint">' + t('m_skipped_days', { n: report.skippedDays }) + '</p>';
    }

    body += '<div class="dawn__result">' +
      '<div><small>' + t('m_current_vitality') + '</small><strong>' + totals.hp + ' / ' + D.XP.maxHp + ' ' + t('hp_short') + '</strong></div>' +
      '<div><small>' + t('m_total_xp') + '</small><strong>' + fmt(totals.xp) + ' XP</strong></div>' +
    '</div>';

    return {
      eyebrow: t('m_dawn_eyebrow'),
      title: t('m_dawn_title'),
      body: body,
      footer: '<button class="btn btn--primary" type="button" data-action="close-modal">' + t('m_face_day') + '</button>'
    };
  }

  /* ------------------------------------------------------------------ */
  /* Confirmation                                                        */
  /* ------------------------------------------------------------------ */

  function confirm(options) {
    return {
      eyebrow: options.eyebrow || t('m_confirmation'),
      title: options.title || t('m_confirm'),
      body: '<p class="confirm-text">' + options.text + '</p>' +
        (options.warning ? '<p class="hint">' + options.warning + '</p>' : ''),
      footer: '<button class="btn btn--ghost" type="button" data-action="close-modal">' + t('cancel_btn') + '</button>' +
        '<button class="btn ' + (options.danger ? 'btn--danger' : 'btn--primary') + '" type="button" data-action="' + options.action + '"' +
        (options.id ? ' data-id="' + options.id + '"' : '') + '>' + (options.confirmLabel || t('m_confirm')) + '</button>'
    };
  }

  App.modals = {
    habitForm: habitForm,
    rewardForm: rewardForm,
    shop: shop,
    stats: stats,
    data: data,
    seals: seals,
    rules: rules,
    dayDetail: dayDetail,
    dawn: dawn,
    confirm: confirm
  };
})(window);
