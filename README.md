# Ascension

**Transformez vos habitudes en une aventure RPG.**

Ascension est un tracker d'habitudes gamifié, 100 % statique et sans compte : chaque rituel accompli rapporte de l'expérience, nourrit votre héros et fait grandir votre série. Tout est stocké localement dans votre navigateur — aucune requête réseau, aucun serveur.

## Fonctionnalités

- **XP, niveaux et titres** — une courbe de progression qui récompense la régularité, pas la précipitation.
- **Vitalité (PV)** — les rituels manqués coûtent des points de vie, les réussites vous soignent.
- **Rituels personnalisables** — nom, difficulté (facile / moyen / difficile), jours de la semaine, archivage.
- **Séries et journées parfaites** — bonus de série et récompenses pour une journée complète.
- **Or et récompenses réelles** — échangez votre or contre de vrais plaisirs que vous définissez vous-même.
- **Statistiques** — élan hebdomadaire, heatmap des 12 dernières semaines, constance.
- **Sceaux et faits d'armes** — 12 succès à débloquer au fil de votre progression.
- **Multilingue** — français, anglais et arabe (avec support RTL).
- **Sauvegarde locale** — export / import de vos données au format JSON.
- **Mode démo** — explorez l'application avec 9 semaines de données simulées.

## Démarrage

Aucune installation ni compilation n'est nécessaire. Ouvrez simplement `index.html` dans un navigateur moderne, ou servez le dossier localement :

```bash
python -m http.server 8000
```

puis rendez-vous sur <http://localhost:8000>.

## Structure du projet

```text
ascension/
├── index.html            # Page unique de l'application
├── assets/
│   └── favicon.svg
├── css/
│   ├── base.css          # Variables, reset, typographie
│   ├── layout.css        # Structure et grilles
│   ├── components.css    # Composants d'interface
│   ├── rituals.css       # Rituels et héros
│   ├── overlays.css      # Modales et superpositions
│   └── animations.css    # Animations et transitions
├── js/
│   ├── app.js            # Orchestration et événements
│   ├── game.js           # Logique de jeu pure (XP, PV, or, séries)
│   ├── store.js          # État, persistance et sauvegarde
│   ├── ui.js             # Rendu de l'interface
│   ├── modals.js         # Fenêtres modales
│   ├── data.js           # Données de référence (rituels, récompenses, sceaux)
│   ├── i18n.js           # Traductions FR / EN / AR
│   ├── i18n-more.js      # Traductions complémentaires
│   └── utils.js          # Fonctions utilitaires
└── docs/                 # Documentation, présentation et code commenté (PDF / PPTX)
```

## Données et confidentialité

Ascension ne collecte rien. L'état du jeu est enregistré dans le `localStorage` du navigateur, avec une sauvegarde automatique de secours. Utilisez **Données → Exporter** pour conserver une copie de votre progression, et **Importer** pour la restaurer sur un autre appareil.

## Technologies

HTML, CSS et JavaScript natifs — aucune dépendance, aucun framework, aucun build. Les icônes sont des SVG embarqués.

---

Projet M233 · Développement web.
