/* ==========================================================================
   app.js — contrôleur : démarrage, événements, actions et sauvegarde.
   C'est le seul fichier qui relie le state, le stockage, l'UI et les modales.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});
  const D = App.data;
  const U = App.utils;
  const G = App.game;
  const S = App.store;
  const UI = App.ui;
  const M = App.modals;
  const esc = U.escapeHTML;
  function t(key, params) { return App.i18n ? App.i18n.t(key, params) : key; }

  let state = null;
  let currentDay = null;
  let dayTimer = null;
  let audioCtx = null;
  let pendingImport = null;
  let storageWarned = false;
  let onboardingSelected = [0, 1, 2];
  const toggleLock = {};

  const $ = function (selector) { return document.querySelector(selector); };

  /* ------------------------------------------------------------------ */
  /* Démarrage                                                           */
  /* ------------------------------------------------------------------ */

  function boot() {
    if (App.i18n) App.i18n.init();
    bindEvents();
    const loaded = S.load();
    if (!loaded) {
      UI.showOnboarding(onboardingSelected);
      updatePresetCount();
      const err = S.getLoadError();
      if (err) {
        setTimeout(function () {
          UI.toast({ type: 'error', title: t('a_local_save'), text: err, icon: 'info', duration: 6500 });
        }, 500);
      }
      return;
    }
    state = loaded;
    App.state = state;
    startSession();
  }

  function startSession() {
    UI.hideOnboarding();
    currentDay = U.dayKey();
    const before = G.ledgerTotals(state);
    const report = G.rollover(state, currentDay);
    G.ensureRest(state, currentDay);
    G.syncAchievements(state, currentDay);
    saveOrWarn();
    renderWith(before);
    maybeShowDawn(report);
    scheduleDayCheck();
  }

  function renderWith(previous) {
    if (!state) return null;
    App.state = state;
    const result = UI.renderAll(state);
    UI.animateMeters(previous, state);
    if (previous) animateGold(previous.gold, result.totals.gold);
    return result;
  }

  function animateGold(from, to) {
    const node = document.querySelector('[data-gold-value]');
    if (!node || from === to) return;
    const start = performance.now();
    const duration = 650;
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      node.textContent = U.formatNumber(Math.round(from + (to - from) * eased));
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function saveOrWarn() {
    if (!state) return false;
    const ok = S.save(state);
    if (ok) {
      storageWarned = false;
      return true;
    }
    if (!storageWarned) {
      storageWarned = true;
      UI.toast({
        type: 'error',
        title: t('a_save_failed'),
        text: t('a_save_failed_text'),
        icon: 'info',
        duration: 7000
      });
    }
    return false;
  }

  /* ------------------------------------------------------------------ */
  /* Événements                                                          */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    document.addEventListener('click', handleClick);
    document.addEventListener('ascension:langchange', function () {
      if (UI.onboardingOpen()) {
        const grid = $('#preset-grid');
        if (grid) grid.innerHTML = UI.renderPresetGrid(onboardingSelected);
        updatePresetCount();
      }
    });
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('change', handleChange);
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', function () { if (state) S.save(state); });

    const modal = $('#modal');
    if (modal) {
      modal.addEventListener('click', function (event) {
        if (event.target === modal) UI.closeModal();
      });
    }
  }

  function handleClick(event) {
    const langBtn = event.target.closest('[data-lang]');
    if (langBtn && App.i18n) {
      App.i18n.setLang(langBtn.dataset.lang);
      return;
    }

    const preset = event.target.closest('[data-preset]');
    if (preset) {
      togglePreset(Number(preset.dataset.preset));
      return;
    }

    const open = event.target.closest('[data-open]');
    if (open) {
      openInfo(open.dataset.open);
      return;
    }

    const iconChoice = event.target.closest('[data-icon]');
    if (iconChoice) {
      selectIcon(iconChoice);
      return;
    }

    const difficulty = event.target.closest('[data-difficulty]');
    if (difficulty) {
      selectDifficulty(difficulty);
      return;
    }

    const day = event.target.closest('[data-day]');
    if (day) {
      toggleDay(day);
      return;
    }

    const action = event.target.closest('[data-action]');
    if (action) {
      event.preventDefault();
      handleAction(action.dataset.action, action);
    }
  }

  function handleSubmit(event) {
    const form = event.target;
    if (form.id === 'onboarding-form') {
      event.preventDefault();
      startFromOnboarding(form);
    } else if (form.id === 'habit-form') {
      event.preventDefault();
      saveHabit(form);
    } else if (form.id === 'reward-form') {
      event.preventDefault();
      saveReward(form);
    }
  }

  function handleChange(event) {
    if (event.target.id === 'import-file') handleImportFile(event.target);
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && UI.levelUpOpen()) {
      UI.closeLevelUp();
    }
  }

  function handleVisibility() {
    if (document.visibilityState !== 'visible' || !state) return;
    checkNewDay();
    scheduleDayCheck();
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */

  function handleAction(action, button) {
    switch (action) {
      case 'new-habit': openHabit(null); break;
      case 'edit-habit': openHabit(button.dataset.id); break;
      case 'toggle-habit': toggleHabit(button.dataset.id, button); break;
      case 'archive-habit': askArchive(button.dataset.id); break;
      case 'confirm-archive': archiveHabit(button.dataset.id); break;
      case 'new-reward': UI.openModal(M.rewardForm()); break;
      case 'buy-potion': buyPotion(); break;
      case 'buy-reward': buyReward(button.dataset.id); break;
      case 'delete-reward': askDeleteReward(button.dataset.id); break;
      case 'confirm-delete-reward': deleteReward(button.dataset.id); break;
      case 'export-data': exportData(); break;
      case 'import-data': { const input = $('#import-file'); if (input) input.click(); break; }
      case 'reset-data': askReset(); break;
      case 'confirm-reset': resetData(); break;
      case 'confirm-import': importData(); break;
      case 'toggle-sound': toggleSound(); break;
      case 'day-detail': if (state) UI.openModal(M.dayDetail(state, button.dataset.day)); break;
      case 'close-modal': UI.closeModal(); break;
      case 'close-levelup': UI.closeLevelUp(); break;
      case 'start-demo': startDemo(); break;
      default: break;
    }
  }

  function openInfo(name) {
    if (name === 'rules') {
      UI.openModal(M.rules());
      return;
    }
    if (!state) return;
    if (name === 'stats') UI.openModal(M.stats(state));
    else if (name === 'shop') UI.openModal(M.shop(state));
    else if (name === 'data') UI.openModal(M.data(state));
    else if (name === 'seals') UI.openModal(M.seals(state));
  }

  /* ------------------------------------------------------------------ */
  /* Onboarding                                                          */
  /* ------------------------------------------------------------------ */

  function togglePreset(index) {
    const position = onboardingSelected.indexOf(index);
    if (position === -1) onboardingSelected.push(index);
    else onboardingSelected.splice(position, 1);
    const grid = $('#preset-grid');
    if (grid) grid.innerHTML = UI.renderPresetGrid(onboardingSelected);
    updatePresetCount();
    const error = $('#onboarding-error');
    if (error) error.textContent = '';
  }

  function updatePresetCount() {
    const node = $('#preset-count');
    if (!node) return;
    const count = onboardingSelected.length;
    node.textContent = App.i18n
      ? App.i18n.t('preset_count', { n: count })
      : count + ' sélectionné' + (count > 1 ? 's' : '');
  }

  function startFromOnboarding(form) {
    const nameInput = form.querySelector('[name="name"]');
    const name = (nameInput.value || '').trim() || 'Ismail';
    const presets = onboardingSelected.map(function (index) { return (App.i18n ? App.i18n.habitPresets() : D.HABIT_PRESETS)[index]; });
    const error = $('#onboarding-error');

    if (!presets.length) {
      error.textContent = t('a_pick_one_ritual');
      return;
    }
    error.textContent = '';
    state = S.createState({ name: name, presets: presets });
    App.state = state;
    saveOrWarn();
    UI.hideOnboarding();
    startSession();
    UI.toast({
      type: 'success',
      title: t('a_welcome', { name: name }),
      text: t('a_welcome_text'),
      icon: 'spark',
      duration: 5000
    });
    playSound('perfect');
  }

  function startDemo() {
    state = S.createDemoState();
    App.state = state;
    saveOrWarn();
    UI.hideOnboarding();
    startSession();
    UI.toast({
      type: 'info',
      title: t('a_demo_title'),
      text: t('a_demo_text'),
      icon: 'spark',
      duration: 6000
    });
  }

  /* ------------------------------------------------------------------ */
  /* Rituels                                                             */
  /* ------------------------------------------------------------------ */

  function openHabit(id) {
    if (!state) return;
    const habit = id ? G.habitById(state, id) : null;
    UI.openModal(M.habitForm(state, habit));
  }

  function selectIcon(button) {
    const group = button.closest('.icon-picker');
    if (!group) return;
    group.querySelectorAll('.icon-choice').forEach(function (item) {
      item.classList.remove('is-selected');
      item.setAttribute('aria-pressed', 'false');
    });
    button.classList.add('is-selected');
    button.setAttribute('aria-pressed', 'true');
  }

  function selectDifficulty(button) {
    const group = button.closest('.difficulty-picker');
    if (!group) return;
    group.querySelectorAll('.difficulty-option').forEach(function (item) {
      item.classList.remove('is-selected');
      item.setAttribute('aria-pressed', 'false');
    });
    button.classList.add('is-selected');
    button.setAttribute('aria-pressed', 'true');
    const diff = D.DIFFICULTIES[button.dataset.difficulty];
    const preview = $('#difficulty-preview');
    if (preview && diff) preview.textContent = '+' + diff.xp + ' XP · +' + diff.gold + ' ' + t('gold_short') + ' · ' + diff.heal + ' ' + t('hp_short');
  }

  function toggleDay(button) {
    const active = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', active ? 'false' : 'true');
    button.classList.toggle('is-selected', !active);
  }

  function saveHabit(form) {
    if (!state) return;
    const nameInput = form.querySelector('[name="name"]');
    const name = (nameInput.value || '').trim();
    if (!name) {
      nameInput.focus();
      return;
    }
    const iconEl = form.querySelector('.icon-choice.is-selected');
    const diffEl = form.querySelector('.difficulty-option.is-selected');
    const days = Array.from(form.querySelectorAll('.day-toggle.is-selected')).map(function (b) {
      return Number(b.dataset.day);
    });
    if (!days.length) {
      UI.toast({ type: 'error', title: t('a_missing_days'), text: t('a_missing_days_text'), icon: 'calendar' });
      return;
    }

    const payload = {
      name: name,
      icon: iconEl ? iconEl.dataset.icon : 'flame',
      difficulty: diffEl ? diffEl.dataset.difficulty : 'medium',
      days: days
    };
    const id = form.dataset.id;
    const before = G.ledgerTotals(state);
    const habit = id ? S.updateHabit(state, id, payload) : S.addHabit(state, payload);
    if (!habit) return;
    saveOrWarn();
    UI.closeModal();
    renderWith(before);
    UI.toast({
      type: 'success',
      title: id ? t('a_ritual_updated') : t('a_ritual_created'),
      text: habit.name,
      icon: 'check'
    });
  }

  function toggleHabit(id, button) {
    if (!state) return;
    if (toggleLock[id] && Date.now() - toggleLock[id] < 320) return;
    toggleLock[id] = Date.now();

    const habit = G.habitById(state, id);
    if (!habit) return;
    const today = U.dayKey();
    const before = G.ledgerTotals(state);
    const beforeLevel = G.levelFromXP(before.xp);
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    if (G.isDone(state, id, today)) {
      const removed = G.removeCompletion(state, id, today);
      if (!removed) return;
      saveOrWarn();
      renderWith(before);
      UI.fxFloat(x, y, '−' + removed.xp + ' XP', 'lost');
      UI.fxPulse(x, y, 'lost');
      UI.toast({
        type: 'info',
        title: t('a_ritual_undone'),
        text: '−' + removed.xp + ' XP · −' + removed.gold + ' ' + t('gold_short') +
          (removed.perfectRemoved ? ' · ' + t('a_perfect_removed') : ''),
        icon: 'refresh'
      });
      playSound('undo');
      const afterLevel = G.levelFromXP(G.ledgerTotals(state).xp);
      if (afterLevel.level < beforeLevel.level) {
        UI.toast({
          type: 'error',
          title: t('a_level_lost'),
          text: t('a_level_lost_text', { n: afterLevel.level }),
          icon: 'info'
        });
      }
      return;
    }

    const result = G.applyCompletion(state, id, today);
    if (!result) return;
    const after = G.ledgerTotals(state);
    const afterLevel = G.levelFromXP(after.xp);
    const newSeals = G.syncAchievements(state, today);
    saveOrWarn();
    renderWith(before);

    UI.fxFloat(x, y, '+' + result.xp + ' XP', 'xp');
    UI.fxPulse(x, y, 'xp');

    if (result.perfectAdded) {
      UI.toast({
        type: 'success',
        title: t('a_perfect_title'),
        text: t('perfect_bonus', { xp: D.XP.perfect.xp, gold: D.XP.perfect.gold, hp: D.XP.perfect.hp }),
        icon: 'spark',
        duration: 5200
      });
      playSound('perfect');
    } else if (result.streakAfter > 0 && result.streakAfter % 7 === 0) {
      UI.toast({
        type: 'achievement',
        title: t('a_streak_title', { n: result.streakAfter }),
        text: t('a_streak_text', { m: result.multiplier.toFixed(2) }),
        icon: 'flame',
        duration: 5200
      });
      playSound('complete');
    } else {
      playSound('complete');
    }

    if (result.ko) {
      UI.toast({
        type: 'error',
        title: t('status_repli'),
        text: t('a_retreat_text'),
        icon: 'heart',
        duration: 5200
      });
    }

    celebrateSeals(newSeals);

    if (afterLevel.level > beforeLevel.level) {
      setTimeout(function () {
        if (!UI.levelUpOpen()) {
          UI.openLevelUp({ from: beforeLevel.level, to: afterLevel.level });
          playSound('level');
        }
      }, 520);
    }
  }

  function askArchive(id) {
    if (!state) return;
    const habit = G.habitById(state, id);
    if (!habit) return;
    UI.openModal(M.confirm({
      eyebrow: t('archive_btn'),
      title: t('a_archive_title'),
      text: t('a_archive_text', { name: esc(habit.name) }),
      warning: t('a_archive_warning'),
      confirmLabel: t('archive_btn'),
      action: 'confirm-archive',
      id: habit.id,
      danger: true
    }));
  }

  function archiveHabit(id) {
    if (!state) return;
    const before = G.ledgerTotals(state);
    const ok = S.archiveHabit(state, id);
    if (!ok) return;
    saveOrWarn();
    UI.closeModal();
    renderWith(before);
    UI.toast({ type: 'info', title: t('a_archived'), text: t('a_archived_text'), icon: 'leaf' });
  }

  /* ------------------------------------------------------------------ */
  /* Boutique                                                            */
  /* ------------------------------------------------------------------ */

  function buyPotion() {
    if (!state) return;
    const before = G.ledgerTotals(state);
    const result = S.buyPotion(state);
    if (!result.ok) {
      UI.toast({ type: 'error', title: t('a_purchase_failed'), text: result.error, icon: 'heart' });
      return;
    }
    saveOrWarn();
    renderWith(before);
    UI.openModal(M.shop(state));
    UI.toast({
      type: 'success',
      title: t('a_potion_drunk'),
      text: t('a_potion_text', { hp: result.hp, gold: result.gold }),
      icon: 'heart'
    });
    playSound('potion');
  }

  function buyReward(id) {
    if (!state) return;
    const before = G.ledgerTotals(state);
    const result = S.buyReward(state, id);
    if (!result.ok) {
      UI.toast({ type: 'error', title: t('a_purchase_failed'), text: result.error, icon: 'bag' });
      return;
    }
    const newSeals = G.syncAchievements(state, U.dayKey());
    saveOrWarn();
    renderWith(before);
    UI.openModal(M.shop(state));
    UI.toast({
      type: 'success',
      title: t('a_reward_unlocked'),
      text: t('a_reward_unlocked_text', { name: result.reward.name }),
      icon: result.reward.icon,
      duration: 5500
    });
    playSound('achievement');
    celebrateSeals(newSeals);
  }

  function askDeleteReward(id) {
    if (!state) return;
    const reward = state.rewards.find(function (r) { return r.id === id; });
    if (!reward) return;
    UI.openModal(M.confirm({
      eyebrow: t('m_shop_eyebrow'),
      title: t('a_delete_reward_title'),
      text: t('a_delete_reward_text', { name: esc(reward.name) }),
      confirmLabel: t('delete_btn'),
      action: 'confirm-delete-reward',
      id: reward.id,
      danger: true
    }));
  }

  function deleteReward(id) {
    if (!state) return;
    S.removeReward(state, id);
    saveOrWarn();
    UI.openModal(M.shop(state));
    UI.toast({ type: 'info', title: t('a_reward_deleted'), text: t('a_shop_updated'), icon: 'trash' });
  }

  function saveReward(form) {
    if (!state) return;
    const name = (form.querySelector('[name="name"]').value || '').trim();
    const cost = Number(form.querySelector('[name="cost"]').value);
    const iconEl = form.querySelector('.icon-choice.is-selected');
    if (!name) {
      form.querySelector('[name="name"]').focus();
      return;
    }
    if (!Number.isFinite(cost) || cost < 10) {
      UI.toast({ type: 'error', title: t('a_invalid_cost'), text: t('a_invalid_cost_text'), icon: 'info' });
      return;
    }
    S.addReward(state, { name: name, cost: cost, icon: iconEl ? iconEl.dataset.icon : 'gift' });
    saveOrWarn();
    UI.openModal(M.shop(state));
    UI.toast({ type: 'success', title: t('a_reward_added'), text: name, icon: 'gift' });
  }

  /* ------------------------------------------------------------------ */
  /* Données                                                             */
  /* ------------------------------------------------------------------ */

  function exportData() {
    if (!state) return;
    U.download('ascension-' + U.dayKey() + '.json', S.exportState(state));
    UI.toast({
      type: 'success',
      title: t('a_exported'),
      text: t('a_exported_text'),
      icon: 'download'
    });
  }

  function handleImportFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      UI.toast({ type: 'error', title: t('a_file_too_big'), text: t('a_file_too_big_text'), icon: 'info' });
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      const result = S.importState(String(reader.result || ''));
      if (!result.ok) {
        UI.toast({ type: 'error', title: t('a_import_failed'), text: result.error, icon: 'info', duration: 6000 });
        return;
      }
      pendingImport = result.state;
      UI.openModal(M.confirm({
        eyebrow: t('m_import'),
        title: t('a_replace_title'),
        text: t('a_replace_text', { name: esc(file.name) }),
        warning: t('a_replace_warning'),
        confirmLabel: t('m_import'),
        action: 'confirm-import'
      }));
    };
    reader.onerror = function () {
      UI.toast({ type: 'error', title: t('a_read_failed'), text: t('a_read_failed_text'), icon: 'info' });
    };
    reader.readAsText(file);
    input.value = '';
  }

  function importData() {
    if (!pendingImport) return;
    state = pendingImport;
    pendingImport = null;
    App.state = state;
    saveOrWarn();
    UI.closeModal();
    startSession();
    UI.toast({
      type: 'success',
      title: t('a_imported'),
      text: t('a_imported_text'),
      icon: 'upload',
      duration: 5000
    });
  }

  function askReset() {
    UI.openModal(M.confirm({
      eyebrow: t('a_danger_zone'),
      title: t('a_reset_title'),
      text: t('a_reset_text'),
      warning: t('a_reset_warning'),
      confirmLabel: t('a_erase_all'),
      action: 'confirm-reset',
      danger: true
    }));
  }

  function resetData() {
    S.clear();
    state = null;
    App.state = null;
    UI.closeModal();
    global.location.reload();
  }

  function toggleSound() {
    if (!state) return;
    state.settings = state.settings || {};
    state.settings.sound = state.settings.sound === false;
    saveOrWarn();
    UI.renderSound(state);
    const toggle = document.querySelector('.switch');
    if (toggle) {
      toggle.classList.toggle('is-on', state.settings.sound);
      toggle.setAttribute('aria-checked', String(state.settings.sound));
    }
    if (state.settings.sound) playSound('complete');
  }

  /* ------------------------------------------------------------------ */
  /* Succès                                                              */
  /* ------------------------------------------------------------------ */

  function celebrateSeals(seals) {
    if (!seals || !seals.length) return;
    seals.forEach(function (seal, index) {
      setTimeout(function () {
        UI.toast({
          type: 'achievement',
          title: t('a_seal_unlocked'),
          text: (function () {
            const txt = App.i18n && App.i18n.achievement ? App.i18n.achievement(seal) : seal;
            return txt.name + ' — ' + txt.desc;
          })(),
          icon: seal.icon,
          duration: 6000
        });
        playSound('achievement');
      }, 800 + index * 750);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Passage de journée                                                  */
  /* ------------------------------------------------------------------ */

  function scheduleDayCheck() {
    clearTimeout(dayTimer);
    dayTimer = setTimeout(function () {
      checkNewDay();
      scheduleDayCheck();
    }, Math.min(U.msUntilNextDay(), 60000));
  }

  function checkNewDay() {
    if (!state) return;
    const today = U.dayKey();
    const before = G.ledgerTotals(state);
    const report = G.rollover(state, today);
    G.ensureRest(state, today);
    if (today !== currentDay || report.days > 0) {
      currentDay = today;
      const seals = G.syncAchievements(state, today);
      saveOrWarn();
      renderWith(before);
      maybeShowDawn(report);
      celebrateSeals(seals);
    }
  }

  function maybeShowDawn(report) {
    if (!state || !report) return;
    const hasNews = report.missed.length > 0 || report.perfect.length > 0 || report.skippedDays > 0;
    if (!hasNews) return;
    const today = U.dayKey();
    if (state.ui.lastDawnReport === today) return;
    state.ui.lastDawnReport = today;
    saveOrWarn();
    setTimeout(function () {
      if (UI.modalOpen() || UI.levelUpOpen()) {
        UI.toast({
          type: 'info',
          title: t('m_dawn_eyebrow'),
          text: t('a_dawn_toast', { missed: report.missed.length, perfect: report.perfect.length }),
          icon: 'calendar',
          duration: 5500
        });
        return;
      }
      UI.openModal(M.dawn(report, state));
    }, 700);
  }

  /* ------------------------------------------------------------------ */
  /* Son                                                                 */
  /* ------------------------------------------------------------------ */

  function getAudio() {
    try {
      if (!audioCtx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function playSound(kind) {
    if (!state || (state.settings && state.settings.sound === false)) return;
    const ctx = getAudio();
    if (!ctx) return;
    const sequences = {
      complete: [587.33, 880.0],
      perfect: [659.25, 987.77],
      level: [523.25, 659.25, 783.99, 1046.5],
      achievement: [783.99, 1046.5],
      potion: [440.0, 554.37],
      undo: [392.0, 293.66]
    };
    const notes = sequences[kind] || sequences.complete;
    const t0 = ctx.currentTime;
    notes.forEach(function (frequency, index) {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t0 + index * 0.085;
        osc.type = 'triangle';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.042, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.32);
      } catch (err) { /* le son est un bonus, jamais bloquant */ }
    });
  }

  /* ------------------------------------------------------------------ */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
