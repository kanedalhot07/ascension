/* ==========================================================================
   i18n.js — Système de langues : Français (FR), English (EN), العربية (AR).
   Gestion des traductions, du formatage des nombres/dates et de l'orientation RTL.
   ========================================================================== */
(function (global) {
  'use strict';
  const App = (global.Ascension = global.Ascension || {});

  const STORAGE_KEY = 'ascension.lang.v1';
  const SUPPORTED_LANGS = ['fr', 'en', 'ar'];
  let currentLang = 'fr';

  const TRANSLATIONS = {
    fr: {
      locale: 'fr-FR',
      dir: 'ltr',
      // En-tête
      nav_stats: 'Statistiques',
      nav_shop: 'Récompenses',
      nav_data: 'Données',
      sound_title: 'Son',
      sound_mute: 'Couper le son',
      sound_unmute: 'Activer le son',

      // Héros
      hero_eyebrow: 'Votre ascension',
      level: 'Niveau {n}',
      next_title: 'Prochain titre : {title} au niveau {n}',
      gold_label: 'Or',
      days_streak: '{n} jours',
      day_streak: '{n} jour',
      xp_label: 'Expérience',
      vitality_label: 'Vitalité',
      xp_left: '{n} XP avant le niveau {next}',
      max_level_reached: 'Niveau maximum atteint',
      hero_retreat: 'Repli.',

      // Rituels du jour
      rituals_title: 'Rituels du jour',
      new_ritual_btn: 'Nouveau rituel',
      new_ritual_sub: 'Choisissez un nom, une difficulté et vos jours.',
      empty_title: 'Votre ascension commence ici.',
      empty_desc: 'Créez un premier rituel simple. La régularité fera le reste.',
      rest_day_title: 'Jour de repos.',
      rest_day_desc: 'Vos rituels reviennent demain. Vous pouvez en ajouter un pour aujourd\'hui.',
      no_rituals_today: 'Aucun rituel prévu aujourd\'hui. Profitez de ce repos.',
      perfect_day: 'Journée parfaite.',
      perfect_bonus: '+{xp} XP, +{gold} or et +{hp} PV.',
      rituals_resting_single: '{n} rituel au repos aujourd\'hui',
      rituals_resting_multi: '{n} rituels au repos aujourd\'hui',
      retreat_penalty: 'Repli −50 %',
      streak_bonus_title: 'Bonus de série',
      edit_habit: 'Modifier {name}',
      complete_habit: 'Accomplir {name}',
      cancel_habit: 'Annuler {name}',

      // Difficultés
      diff_easy: 'Facile',
      diff_easy_hint: 'Un petit geste, facile à tenir.',
      diff_medium: 'Moyen',
      diff_medium_hint: 'Demande un peu d’organisation.',
      diff_hard: 'Difficile',
      diff_hard_hint: 'Un vrai défi, qui forge la discipline.',

      // Jours
      all_days: 'Tous les jours',
      weekdays: 'En semaine',
      weekend: 'Le week-end',
      weekday_letters: ['D', 'L', 'M', 'M', 'J', 'V', 'S'],
      weekday_short: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
      weekday_full: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],

      // Rail droit
      this_week: 'Cette semaine',
      daily_momentum: 'Élan quotidien',
      past_12_weeks: '12 dernières semaines',
      consistency: 'Constance',
      legend_less: 'Moins',
      legend_more: 'Plus',
      seals_eyebrow: 'Sceaux',
      feats_title: 'Faits d’armes',

      // Pied de page
      footer_text: 'Ascension · Projet M233 — vos données restent dans ce navigateur.',
      footer_rules: 'Règles du jeu',
      footer_backup: 'Sauvegarde',

      // Onboarding
      pitch_eyebrow: 'Projet M233 · Développement web',
      pitch_title: 'Faites de chaque jour une ascension.',
      pitch_lead: 'Un tracker d’habitudes qui se joue comme un RPG : chaque rituel accompli rapporte de l’expérience, nourrit votre héros et fait grandir votre série.',
      point_1_title: 'XP & niveaux',
      point_1_desc: 'Une courbe de progression qui récompense la régularité, pas la précipitation.',
      point_2_title: 'Vitalité',
      point_2_desc: 'Les rituels manqués coûtent des PV. Les réussites vous soignent.',
      point_3_title: 'Récompenses réelles',
      point_3_desc: 'Échangez votre or contre de vrais plaisirs que vous définissez vous-même.',
      privacy_text: 'Sans compte, sans serveur. Tout reste dans votre navigateur.',
      create_hero_eyebrow: 'Créer votre héros',
      name_question: 'Quel est votre prénom ?',
      select_habits_label: 'Choisissez vos premiers rituels',
      preset_count: '{n} sélectionnés',
      start_ascension: 'Commencer l’ascension',
      start_demo: 'Explorer avec une démo de 9 semaines',
      onboarding_fineprint: 'Vous pourrez ajouter, modifier ou archiver vos rituels à tout moment.',

      // Titres
      title_novice: 'Novice',
      title_initie: 'Initié',
      title_adepte: 'Adepte',
      title_gardien: 'Gardien',
      title_maitre: 'Maître',
      title_legende: 'Légende',

      // Statuts de vitalité
      status_repli: 'Repli',
      status_repli_hint: 'Vos PV sont à zéro. Tous vos gains sont réduits de 50 %.',
      status_epuise: 'Épuisé',
      status_epuise_hint: 'Vitalité critique (< 30 PV). Accomplissez un rituel pour vous soigner.',
      status_affaibli: 'Affaibli',
      status_affaibli_hint: 'Vitalité basse (< 70 PV). Maintenez vos rituels.',
      status_en_forme: 'En forme',
      status_en_forme_hint: 'Bonne santé. Continuez sur cette lancée.',
      status_invincible: 'Invincible',
      status_invincible_hint: 'Santé maximale (100 PV). Votre héros est au sommet.',

      // Modales & Formulaires
      close: 'Fermer',
      save: 'Enregistrer',
      cancel_btn: 'Annuler',
      delete_btn: 'Supprimer',
      archive_btn: 'Archiver',
      restore_btn: 'Restaurer',
      buy_btn: 'Acheter',
      habit_name_label: 'Nom du rituel',
      habit_name_placeholder: 'Ex. Marcher 20 minutes',
      habit_icon_label: 'Icône',
      habit_diff_label: 'Difficulté',
      habit_days_label: 'Jours de la semaine',
      habit_edit_hint: 'Les modifications s’appliquent aux prochains jours. Les XP déjà gagnés restent acquis.',
      habit_new_hint: 'Un rituel prévu un jour où vous ne le faites pas coûte de la vitalité. Restez réaliste.',
      modal_new_habit_title: 'Nouveau rituel',
      modal_edit_habit_title: 'Modifier le rituel',
      modal_stats_title: 'Statistiques & Bilan',
      modal_shop_title: 'Boutique de récompenses',
      modal_data_title: 'Données & Sauvegarde',
      modal_seals_title: 'Sceaux d’honneur',
      modal_rules_title: 'Règles de l’ascension',
      modal_levelup_eyebrow: 'Palier franchi',
      modal_levelup_btn: 'Continuer',

      // Boutique
      purse_gold: 'Or disponible',
      potion_title: 'Fiole de vitalité',
      potion_desc: 'Restaure +30 PV immédiatement. Indispensable après un repli.',
      new_reward_title: 'Créer une récompense',
      reward_name_placeholder: 'Ex. Soirée restaurant',
      reward_cost_placeholder: 'Coût en or',
      reward_add_btn: 'Ajouter la récompense',
      reward_history_title: 'Dernières récompenses débloquées',
      reward_history_empty: 'Aucune récompense débloquée pour l\'instant.',

      // Données
      data_export_btn: 'Télécharger la sauvegarde (JSON)',
      data_import_label: 'Restaurer depuis un fichier JSON',
      data_demo_btn: 'Charger la démo de 9 semaines',
      data_reset_btn: 'Réinitialiser toutes les données',

      // Notifications
      toast_habit_done: '+{xp} XP · +{gold} or',
      toast_perfect: 'Journée parfaite franchie !',
      toast_levelup: 'Passage au niveau {n} !',
      lang_label: 'Langue',
      gold_short: 'or',
      streak_days_short: '{n} j',
      day_word: 'Jour',
      days_word: 'Jours',
      streak_chip_title: 'Jours consécutifs avec au moins un rituel',
      ring_label: '{n} rituels sur {total} accomplis',
      week_bar_title: '{n}/{total} rituels',
      heat_future: 'à venir',
      heat_perfect: 'parfaite',
      heat_none: 'aucun rituel prévu',
      seal_obtained: 'Obtenu le {date}',
      levels_range: 'Niveaux {from} → {to}',
      levelup_multi: 'Votre discipline vient de franchir plusieurs paliers d’un coup.',
      levelup_single: 'Votre régularité porte ses fruits. Continuez sur cette lancée.',
      your_name_label: 'Votre prénom',
      hp_short: 'PV'
    },

    en: {
      locale: 'en-US',
      dir: 'ltr',
      // Topbar
      nav_stats: 'Statistics',
      nav_shop: 'Rewards',
      nav_data: 'Data',
      sound_title: 'Sound',
      sound_mute: 'Mute sound',
      sound_unmute: 'Enable sound',

      // Hero
      hero_eyebrow: 'Your Ascension',
      level: 'Level {n}',
      next_title: 'Next title: {title} at level {n}',
      gold_label: 'Gold',
      days_streak: '{n} days',
      day_streak: '{n} day',
      xp_label: 'Experience',
      vitality_label: 'Vitality',
      xp_left: '{n} XP until level {next}',
      max_level_reached: 'Max level reached',
      hero_retreat: 'Retreat.',

      // Daily rituals
      rituals_title: 'Daily Rituals',
      new_ritual_btn: 'New Ritual',
      new_ritual_sub: 'Pick a name, difficulty, and your days.',
      empty_title: 'Your ascension begins here.',
      empty_desc: 'Create a simple first ritual. Consistency will do the rest.',
      rest_day_title: 'Rest day.',
      rest_day_desc: 'Your rituals return tomorrow. You can add one for today.',
      no_rituals_today: 'No rituals scheduled today. Enjoy your rest.',
      perfect_day: 'Perfect day.',
      perfect_bonus: '+{xp} XP, +{gold} gold, and +{hp} HP.',
      rituals_resting_single: '{n} ritual resting today',
      rituals_resting_multi: '{n} rituals resting today',
      retreat_penalty: 'Retreat −50%',
      streak_bonus_title: 'Streak bonus',
      edit_habit: 'Edit {name}',
      complete_habit: 'Complete {name}',
      cancel_habit: 'Undo {name}',

      // Difficulties
      diff_easy: 'Easy',
      diff_easy_hint: 'A small habit, easy to sustain.',
      diff_medium: 'Medium',
      diff_medium_hint: 'Requires some focus and planning.',
      diff_hard: 'Hard',
      diff_hard_hint: 'A true challenge that builds discipline.',

      // Days
      all_days: 'Every day',
      weekdays: 'Weekdays',
      weekend: 'Weekend',
      weekday_letters: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
      weekday_short: ['Sun.', 'Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.'],
      weekday_full: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],

      // Right rail
      this_week: 'This Week',
      daily_momentum: 'Daily Momentum',
      past_12_weeks: 'Past 12 Weeks',
      consistency: 'Consistency',
      legend_less: 'Less',
      legend_more: 'More',
      seals_eyebrow: 'Seals',
      feats_title: 'Feats of Valor',

      // Footer
      footer_text: 'Ascension · Project M233 — your data stays in this browser.',
      footer_rules: 'Game Rules',
      footer_backup: 'Backup',

      // Onboarding
      pitch_eyebrow: 'Project M233 · Web Development',
      pitch_title: 'Make every day an ascension.',
      pitch_lead: 'A habit tracker played like an RPG: each completed ritual awards experience, sustains your hero, and grows your streak.',
      point_1_title: 'XP & Levels',
      point_1_desc: 'A progression curve rewarding consistency, never haste.',
      point_2_title: 'Vitality',
      point_2_desc: 'Missed rituals cost HP. Accomplishments restore your health.',
      point_3_title: 'Real Rewards',
      point_3_desc: 'Trade your gold for real pleasures you define yourself.',
      privacy_text: 'No account, no server. Everything stays in your browser.',
      create_hero_eyebrow: 'Create your hero',
      name_question: 'What is your name?',
      select_habits_label: 'Choose your first rituals',
      preset_count: '{n} selected',
      start_ascension: 'Begin the Ascension',
      start_demo: 'Explore with a 9-week demo',
      onboarding_fineprint: 'You can add, edit, or archive rituals at any time.',

      // Titles
      title_novice: 'Novice',
      title_initie: 'Initiate',
      title_adepte: 'Adept',
      title_gardien: 'Guardian',
      title_maitre: 'Master',
      title_legende: 'Legend',

      // Vitality statuses
      status_repli: 'Retreat',
      status_repli_hint: 'Your HP hit zero. All XP and gold gains are reduced by 50%.',
      status_epuise: 'Exhausted',
      status_epuise_hint: 'Critical vitality (< 30 HP). Complete a ritual to heal.',
      status_affaibli: 'Weakened',
      status_affaibli_hint: 'Low vitality (< 70 HP). Keep up your rituals.',
      status_en_forme: 'Fit',
      status_en_forme_hint: 'Good health. Keep the momentum going.',
      status_invincible: 'Invincible',
      status_invincible_hint: 'Maximum health (100 HP). Your hero is at peak discipline.',

      // Modals & Forms
      close: 'Close',
      save: 'Save',
      cancel_btn: 'Cancel',
      delete_btn: 'Delete',
      archive_btn: 'Archive',
      restore_btn: 'Restore',
      buy_btn: 'Buy',
      habit_name_label: 'Ritual name',
      habit_name_placeholder: 'e.g. Walk for 20 minutes',
      habit_icon_label: 'Icon',
      habit_diff_label: 'Difficulty',
      habit_days_label: 'Days of the week',
      habit_edit_hint: 'Changes apply to future days. Previously earned XP remains safe.',
      habit_new_hint: 'A ritual scheduled on a day you skip costs vitality. Stay realistic.',
      modal_new_habit_title: 'New Ritual',
      modal_edit_habit_title: 'Edit Ritual',
      modal_stats_title: 'Statistics & Overview',
      modal_shop_title: 'Rewards Shop',
      modal_data_title: 'Data & Backup',
      modal_seals_title: 'Seals of Honor',
      modal_rules_title: 'Rules of the Ascension',
      modal_levelup_eyebrow: 'Threshold Reached',
      modal_levelup_btn: 'Continue',

      // Shop
      purse_gold: 'Available Gold',
      potion_title: 'Vitality Elixir',
      potion_desc: 'Instantly restores +30 HP. Vital after a retreat.',
      new_reward_title: 'Create a reward',
      reward_name_placeholder: 'e.g. Dinner out',
      reward_cost_placeholder: 'Cost in gold',
      reward_add_btn: 'Add reward',
      reward_history_title: 'Recent rewards unlocked',
      reward_history_empty: 'No rewards unlocked yet.',

      // Data
      data_export_btn: 'Download backup (JSON)',
      data_import_label: 'Restore from JSON file',
      data_demo_btn: 'Load 9-week demo data',
      data_reset_btn: 'Reset all data',

      // Toasts
      toast_habit_done: '+{xp} XP · +{gold} gold',
      toast_perfect: 'Perfect day completed!',
      toast_levelup: 'Reached Level {n}!',
      lang_label: 'Language',
      gold_short: 'gold',
      streak_days_short: '{n} d',
      day_word: 'Day',
      days_word: 'Days',
      streak_chip_title: 'Consecutive days with at least one ritual',
      ring_label: '{n} of {total} rituals completed',
      week_bar_title: '{n}/{total} rituals',
      heat_future: 'upcoming',
      heat_perfect: 'perfect',
      heat_none: 'no rituals scheduled',
      seal_obtained: 'Earned on {date}',
      levels_range: 'Levels {from} → {to}',
      levelup_multi: 'Your discipline just crossed several thresholds at once.',
      levelup_single: 'Your consistency is paying off. Keep the momentum going.',
      your_name_label: 'Your name',
      hp_short: 'HP'
    },

    ar: {
      locale: 'ar-SA',
      dir: 'rtl',
      // شريط التنقل
      nav_stats: 'الإحصائيات',
      nav_shop: 'المكافآت',
      nav_data: 'البيانات',
      sound_title: 'الصوت',
      sound_mute: 'كتم الصوت',
      sound_unmute: 'تفعيل الصوت',

      // البطل
      hero_eyebrow: 'مسيرتك',
      level: 'المستوى {n}',
      next_title: 'اللقب التالي: {title} عند المستوى {n}',
      gold_label: 'ذهب',
      days_streak: '{n} أيام',
      day_streak: 'يوم واحد',
      xp_label: 'الخبرة',
      vitality_label: 'الحيوية',
      xp_left: '{n} نقطة خبرة للمستوى {next}',
      max_level_reached: 'تم بلوغ أعلى مستوى',
      hero_retreat: 'تراجع.',

      // طقوس اليوم
      rituals_title: 'طقوس اليوم',
      new_ritual_btn: 'طقس جديد',
      new_ritual_sub: 'اختر اسماً ومستوى صعوبة وأياماً.',
      empty_title: 'مسيرتك تبدأ من هنا.',
      empty_desc: 'أنشئ أول طقس بسيط. المواظبة ستتكفل بالباقي.',
      rest_day_title: 'يوم راحة.',
      rest_day_desc: 'طقوسك تعود غداً. يمكنك إضافة طقس جديد لليوم.',
      no_rituals_today: 'لا توجد طقوس مجدولة اليوم. استمتع براحتك.',
      perfect_day: 'يوم مثالي.',
      perfect_bonus: '+{xp} نقطة خبرة، +{gold} ذهب و +{hp} نقاط حياة.',
      rituals_resting_single: 'طقس واحد في راحة اليوم',
      rituals_resting_multi: '{n} طقوس في راحة اليوم',
      retreat_penalty: 'تراجع −50%',
      streak_bonus_title: 'مكافأة السلسلة',
      edit_habit: 'تعديل {name}',
      complete_habit: 'إنجاز {name}',
      cancel_habit: 'إلغاء {name}',

      // الصعوبات
      diff_easy: 'سهل',
      diff_easy_hint: 'خطوة بسيطة يسهل الالتزام بها.',
      diff_medium: 'متوسط',
      diff_medium_hint: 'يتطلب بعض التنظيم والانضباط.',
      diff_hard: 'صعب',
      diff_hard_hint: 'تحدٍ حقيقي يصقل الإرادة والعزيمة.',

      // الأيام
      all_days: 'كل يوم',
      weekdays: 'أيام العمل',
      weekend: 'عطلة الأسبوع',
      weekday_letters: ['أ', 'إ', 'ث', 'أ', 'خ', 'ج', 'س'],
      weekday_short: ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'],
      weekday_full: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],

      // العمود الجانبي
      this_week: 'هذا الأسبوع',
      daily_momentum: 'الزخم اليومي',
      past_12_weeks: 'آخر 12 أسبوعاً',
      consistency: 'المواظبة',
      legend_less: 'أقل',
      legend_more: 'أكثر',
      seals_eyebrow: 'الأختام',
      feats_title: 'الإنجازات',

      // التذييل
      footer_text: 'Ascension · مشروع M233 — بياناتك تبقى في هذا المتصفح.',
      footer_rules: 'قواعد اللعبة',
      footer_backup: 'النسخ الاحتياطي',

      // شاشة البدء
      pitch_eyebrow: 'مشروع M233 · تطوير الويب',
      pitch_title: 'اجعل من كل يوم ارتقاءً.',
      pitch_lead: 'متتبع عادات يُلعب كـ RPG: كل طقس تنجزه يمنحك خبرة، ويغذي بطلك، وينمي سلسلة انضباطك.',
      point_1_title: 'خبرة ومستويات',
      point_1_desc: 'منحنى تقدم يكافئ الاستمرارية، لا التسرع.',
      point_2_title: 'الحيوية',
      point_2_desc: 'الطقوس الفائتة تكلف نقاط حياة. إنجازها يشفيك.',
      point_3_title: 'مكافآت حقيقية',
      point_3_desc: 'استبدل ذهبك بمكافآت حقيقية تحددها بنفسك.',
      privacy_text: 'بدون حساب، بدون خادم. كل شيء يبقى محلياً في متصفحك.',
      create_hero_eyebrow: 'أنشئ بطلك',
      name_question: 'ما اسمك؟',
      select_habits_label: 'اختر أولى طقوسك',
      preset_count: 'تم اختيار {n}',
      start_ascension: 'ابدأ الارتقاء',
      start_demo: 'استكشف مع عرض 9 أسابيع',
      onboarding_fineprint: 'يمكنك إضافة أو تعديل أو أرشفة أي طقس في أي وقت.',

      // الألقاب
      title_novice: 'مبتدئ',
      title_initie: 'منتسب',
      title_adepte: 'بارع',
      title_gardien: 'حارس',
      title_maitre: 'أستاذ',
      title_legende: 'أسطورة',

      // الحالات
      status_repli: 'تراجع',
      status_repli_hint: 'وصلت نقاط حياتك للصفر. انخفضت كل المكاسب بنسبة 50%.',
      status_epuise: 'منهك',
      status_epuise_hint: 'حيوية حرجة (< 30 PV). أنجز طقساً لاستعادة صحتك.',
      status_affaibli: 'ضعيف',
      status_affaibli_hint: 'حيوية منخفضة (< 70 PV). واظب على طقوسك.',
      status_en_forme: 'بحالة جيدة',
      status_en_forme_hint: 'صحة ممتازة. واصل هذا الأداء.',
      status_invincible: 'منيع',
      status_invincible_hint: 'صحة كاملة (100 PV). بطلك في قمة الانضباط.',

      // النوافذ
      close: 'إغلاق',
      save: 'حفظ',
      cancel_btn: 'إلغاء',
      delete_btn: 'حذف',
      archive_btn: 'أرشفة',
      restore_btn: 'استعادة',
      buy_btn: 'شراء',
      habit_name_label: 'اسم الطقس',
      habit_name_placeholder: 'مثال: المشي 20 دقيقة',
      habit_icon_label: 'الأيقونة',
      habit_diff_label: 'مستوى الصعوبة',
      habit_days_label: 'أيام الأسبوع',
      habit_edit_hint: 'تطبق التعديلات على الأيام القادمة. نقاط الخبرة المكتسبة تبقى محفوظة.',
      habit_new_hint: 'الطقس المجدول في يوم تفوته يكلفك حيوية. كن واقعياً.',
      modal_new_habit_title: 'طقس جديد',
      modal_edit_habit_title: 'تعديل الطقس',
      modal_stats_title: 'الإحصائيات والملخص',
      modal_shop_title: 'متجر المكافآت',
      modal_data_title: 'البيانات والنسخ الاحتياطي',
      modal_seals_title: 'أختام الشرف',
      modal_rules_title: 'قواعد الارتقاء',
      modal_levelup_eyebrow: 'إنجاز مرحلي',
      modal_levelup_btn: 'متابعة',

      // المتجر
      purse_gold: 'الذهب المتاح',
      potion_title: 'جرعة الحيوية',
      potion_desc: 'تستعيد +30 نقطة حياة فوراً. ضرورية بعد أي تراجع.',
      new_reward_title: 'إنشاء مكافأة',
      reward_name_placeholder: 'مثال: عشاء في مطعم',
      reward_cost_placeholder: 'التكلفة بالذهب',
      reward_add_btn: 'إضافة المكافأة',
      reward_history_title: 'آخر المكافآت المستردة',
      reward_history_empty: 'لم يتم فتح أي مكافأة بعد.',

      // البيانات
      data_export_btn: 'تحميل النسخة الاحتياطية (JSON)',
      data_import_label: 'استعادة من ملف JSON',
      data_demo_btn: 'تحميل بيانات تجريبية (9 أسابيع)',
      data_reset_btn: 'إعادة ضبط كافة البيانات',

      // الإشعارات
      toast_habit_done: '+{xp} خبرة · +{gold} ذهب',
      toast_perfect: 'تحقق اليوم المثالي!',
      toast_levelup: 'ارتقيت للمستوى {n}!',
      lang_label: 'اللغة',
      gold_short: 'ذهب',
      streak_days_short: '{n} ي',
      day_word: 'يوم',
      days_word: 'أيام',
      streak_chip_title: 'أيام متتالية مع طقس واحد على الأقل',
      ring_label: '{n} من {total} طقوس مكتملة',
      week_bar_title: '{n}/{total} طقوس',
      heat_future: 'قادم',
      heat_perfect: 'مثالي',
      heat_none: 'لا توجد طقوس مقررة',
      seal_obtained: 'حُصل عليه في {date}',
      levels_range: 'المستويات {from} ← {to}',
      levelup_multi: 'تجاوز انضباطك عدة مراحل دفعة واحدة.',
      levelup_single: 'انتظامك يؤتي ثماره. واصل على هذا النحو.',
      your_name_label: 'اسمك',
      hp_short: 'نقطة حياة'
    }
  };

  function getLang() {
    return currentLang;
  }

  function getLocale() {
    return TRANSLATIONS[currentLang] ? TRANSLATIONS[currentLang].locale : 'fr-FR';
  }

  function getDir() {
    return TRANSLATIONS[currentLang] ? TRANSLATIONS[currentLang].dir : 'ltr';
  }

  function t(key, params) {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
    let text = dict[key] !== undefined ? dict[key] : (TRANSLATIONS.fr[key] || key);
    if (typeof text !== 'string') return text;
    if (params) {
      Object.keys(params).forEach(function (k) {
        text = text.replace(new RegExp('\\{' + k + '\\}', 'g'), params[k]);
      });
    }
    return text;
  }

  function getTitle(name) {
    const map = {
      'Novice': 'title_novice',
      'Initié': 'title_initie',
      'Adepte': 'title_adepte',
      'Gardien': 'title_gardien',
      'Maître': 'title_maitre',
      'Légende': 'title_legende'
    };
    return map[name] ? t(map[name]) : name;
  }

  function getStatusLabel(id) {
    const map = {
      ko: 'status_repli',
      low: 'status_epuise',
      mid: 'status_affaibli',
      good: 'status_en_forme',
      full: 'status_invincible'
    };
    return map[id] ? t(map[id]) : id;
  }

  function getStatusHint(id) {
    const map = {
      ko: 'status_repli_hint',
      low: 'status_epuise_hint',
      mid: 'status_affaibli_hint',
      good: 'status_en_forme_hint',
      full: 'status_invincible_hint'
    };
    return map[id] ? t(map[id]) : '';
  }

  function updateDOM() {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = getDir();

    // Mise à jour de tous les éléments balisés avec data-i18n
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    // Boutons de changement de langue
    const buttons = document.querySelectorAll('.lang-btn');
    buttons.forEach(function (btn) {
      const lang = btn.getAttribute('data-lang');
      const active = lang === currentLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Placeholder des champs d'onboarding
    const nameInput = document.getElementById('onboarding-name');
    if (nameInput) {
      nameInput.placeholder = currentLang === 'ar' ? 'إسماعيل' : (currentLang === 'en' ? 'Ismail' : 'Ismail');
    }
  }

  function setLang(lang) {
    if (SUPPORTED_LANGS.indexOf(lang) === -1) lang = 'fr';
    currentLang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {}

    updateDOM();

    // Re-rendre l'interface complète si l'application est chargée
    if (App.state && App.ui && App.ui.renderAll) {
      App.ui.renderAll(App.state);
    }
    document.dispatchEvent(new CustomEvent('ascension:langchange', { detail: { lang: lang } }));
  }

  function init() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}

    if (saved && SUPPORTED_LANGS.indexOf(saved) !== -1) {
      currentLang = saved;
    }
    updateDOM();
  }

  function extend(lang, dict) {
    if (!TRANSLATIONS[lang]) return;
    Object.keys(dict).forEach(function (k) { TRANSLATIONS[lang][k] = dict[k]; });
  }

  App.i18n = {
    extend: extend,
    getLang: getLang,
    getLocale: getLocale,
    getDir: getDir,
    t: t,
    getTitle: getTitle,
    getStatusLabel: getStatusLabel,
    getStatusHint: getStatusHint,
    setLang: setLang,
    init: init,
    updateDOM: updateDOM,
    SUPPORTED_LANGS: SUPPORTED_LANGS
  };
})(window);
