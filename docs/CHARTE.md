# Charte graphique Iozy

Deux apps, une identité : **IozyCore** (le catalogue de collection) et **IozyTest** (le blindtest multijoueur). Même palette, mêmes polices, même construction de logo, mêmes gestes. Cette page dit ce qu'on fait et pourquoi ; les valeurs sont dans `iozycore/web/src/common/theme/charte/tokens.json`, vérifiées par `npm run check:contrast` (dans `iozycore/web/`).

> La charte était le paquet IozyKit, dans son propre dépôt, jusqu'en décembre 2026. Elle fait maintenant partie d'IozyCore : `src/common/theme/charte/` dans le web (couleurs, CSS de base, composants, logos). Pour changer une valeur : `tokens.json`, puis `npm run charte` (qui réécrit `tokens.css`), `npm test` et `npm run check:contrast`.

## Le nom

« Iozy » + un rôle, en un mot, deux majuscules : Iozy**Core**, Iozy**Test**. Le mot-marque s'écrit en Space Grotesk 600/700, « Iozy » en encre du thème et le suffixe en accent, jamais en dégradé, jamais dans un bloc coloré.

## Palette : vert-bleu, un seul accent

Un accent vert-bleu (depuis le 2026-12-10, il suit l’icône ; avant : terracotta), des fonds bruns chauds (jamais de gris froid), deux thèmes de plein droit. Toutes les paires texte/fond tiennent AA (4,5:1), encres comprises ; le bord des champs et l'anneau de focus tiennent 3:1 sur les trois fonds.

| Rôle | Token | Sombre | Clair |
|---|---|---|---|
| Fond de page | `--iozy-bg` | `#16120f` | `#faf6f2` |
| Surface (cartes) | `--iozy-surface` | `#231e19` | `#fffdfb` |
| Surface 2 (champs) | `--iozy-surface2` | `#2c261f` | `#f4ece5` |
| Texte | `--iozy-text` | `#f4eee7` | `#231e1a` |
| Texte secondaire | `--iozy-text-dim` | `#c2b5a9` | `#544a43` |
| Texte discret | `--iozy-text-faint` | `#9e9288` | `#6c625c` |
| **Accent** (aplats) | `--iozy-accent` | `#2dc4b2` | `#0e8074` |
| Accent **comme texte** | `--iozy-accent-text` | `#5eead4` | `#0d6a62` |
| Encre **sur** l'accent | `--iozy-accent-ink` | `#16120f` | `#ffffff` |
| Succès | `--iozy-ok` | `#6cbd9d` | `#356b56` |
| Avertissement | `--iozy-warn` | `#d9b64a` | `#7a5c10` |
| Erreur | `--iozy-danger` | `#e8654a` | `#9c3324` |
| Lignes | `--iozy-line` | encre à 10 % | encre à 10 % |

Deux distinctions à respecter, elles étaient la source des contrastes illisibles d'avant :

- **`-ink` ≠ `-text`.** L'encre va *sur* un aplat (bouton primaire, badge plein) ; le `-text` est la couleur *écrite* sur un fond neutre. Sur fond sombre, l'encre est sombre (5,4:1) là où du blanc ne tient pas (3,5:1).
- **Les teintes** (`-tint`) sont les seuls fonds « colorés légers » autorisés. Pas de `rgba(…)` d'accent ni de voile blanc `rgba(255,255,255,…)` écrit à la main : un voile se fait en `color-mix(in srgb, var(--iozy-text) N%, transparent)`, qui s'inverse avec le thème.

Un seul accent : pas de second ton, pas de dégradé bicolore. Un aplat suffit.

## Typographie

- **Space Grotesk** (500, 700) pour les titres et le mot-marque : `--iozy-font-display`.
- **Inter** (400 → 700) pour tout le reste : `--iozy-font-body`.
- Monospace système (`--iozy-font-mono`) pour les codes et compteurs.

Chargées par `@fontsource` dans chaque app (auto-hébergées, pas d'appel à Google Fonts) ; les graisses à charger sont dans `tokens.json › fonts.packages`.

## Formes et interactions

- **Rayons** : 12 px contrôles (boutons, champs, chips), 16 px cartes, 20 px grandes cartes, 24 px panneaux et feuilles.
- **Hauteur des contrôles** : 44 px. Boutons : 16 px de côté, 14 px semi-gras.
- **Survol** : la luminosité change (`brightness`, éclaircit en sombre, assombrit en clair), jamais l'opacité.
- **Pression** : la surface se rétracte de 2 %.
- **Désactivé** : surface 2 + texte discret, sans ombre — jamais l'accent à 50 % d'opacité (blanc sur rose pâle en clair).
- **Focus clavier** : 2 px d'accent décalés de 2 px, sur `:focus-visible` seulement.
- **Ombres** : noires sur fond sombre, teintées d'encre sur fond clair ; l'ombre d'accent remplace tout halo.
- **Mouvement** : respecte `prefers-reduced-motion`.

## La structure des écrans

C'est elle qui fait la ressemblance, autant que la couleur.

- **La coquille** (depuis le lot 210) : la **barre du site** flotte en haut, en trois pièces de verre (`.iozy-barre--eclatee`) : la capsule « Iozy » + Accueil · Sorties · À acheter · Partager · IozyTest (`.iozy-barre__pilule`, `.iozy-barre__lien`, la courante pleine à l'encre du thème), le champ « Chercher ou ajouter » (`.iozy-recherche`), puis les raccourcis et l'avatar (`.iozy-avatar`, cerclé de la couleur vive). Sous 1024 px : la même navigation dans une capsule de verre en bas (`.iozy-onglets`, cibles de 52 px). Jamais les deux à la fois, bascule 100 % CSS. Seule, `.iozy-barre` reste une capsule unique (la page d'accueil du site).
- **La grille de page** : trois colonnes `1fr | min(100% − 3rem, N) | 1fr`, chaque enfant dans la colonne du milieu, `N` nommé par écran. Pas de `vw`.
- **Le pied de page** : la version, petite, sous tout.
- **L'en-tête d'écran** : titre serré en Space Grotesk (un `h1` par écran), la phrase qui dit ce qu'on regarde — **vraie et calculée**, jamais un slogan — et l'action principale à droite, alignée sur la ligne de base du titre.
- **Le lien retour** nomme la destination (« ← Ma collection », « ← Jouer »), jamais « Retour » seul ; 44 px de haut.
- **Les cartes** : surface, ligne, ombre douce, 24 px de respiration ; une carte n'est pas un bouton, l'action est dedans.
- **Les icônes** : Lucide, en ligne, sur `currentColor`. **Jamais d'emoji dans le chrome** de l'interface (un emoji de contenu, lui, reste).
- **Les chips** : capsules ; active = accent plein + encre, sinon surface + ligne. Les choix exclusifs sont de vrais `radiogroup`.
- **Les états vides** : une icône dans une pastille teintée, un titre, la phrase qui donne la sortie, l'action. **Les squelettes** prennent la place exacte de ce qui va venir.
- **La zone de danger** : ni ombre ni ligne, un fond teinté `danger-tint`.
- **La porte d'entrée** (connexion, choix du nom) : hors coquille, colonne étroite, halo d'accent en haut, le nom en grand, une carte-formulaire.

## Verre et plein cadre (lot 210)

Le fond d'un écran peut être la **jaquette du moment**, floutée sur tout l'écran (`--iozy-glass-backdrop-blur`, `-saturate`, `--iozy-backdrop-brightness`) sous un voile (`--iozy-backdrop-veil` : brun profond à 82 % en sombre, crème à 92 % en clair). Dessus, du **verre dépoli** :

- `.iozy-verre` (verre léger : barre, pastilles, boutons secondaires) et `.iozy-verre--fort` (panneaux, cartes) ; jetons `glass-surface`, `glass-surface-strong`, `glass-line`, `glass-highlight`, `glass-shadow(-strong)` par thème, flou et saturation dans `glass`.
- **Contraste garanti** : la jaquette sous le voile est inconnue, alors `check:contrast` prend les deux pires (noire et blanche), applique filtre, voile puis verre, et exige AA : tous les textes sur le fond voilé et sur le verre fort, texte et texte secondaire sur le verre léger.
- **Couleur vive** : l'app peut poser `--teinte-vive` (et `--teinte-encre`, l'encre sur cet aplat) tirées de la jaquette ; les classes de la charte la lisent, avec l'accent en repli. `.iozy-teinte` fait glisser couleurs et fonds en 0,7 s quand elle change.
- **Ce qui manque** : `.iozy-manque`, un contour dans la couleur vive qui respire (un halo, jamais l'opacité, pour que le libellé reste lisible) ; immobile sous `prefers-reduced-motion`. Aucune étiquette d'état.

## Le logo

Voir « La marque » plus bas : une tuile à l'accent, un objet en encre, posé sur l'**étagère**, le trait commun à toutes les apps Iozy.

## Naviguer entre les apps

Chaque app porte les autres dans son en-tête : la marque en haut à gauche ouvre un menu avec les apps (`.iozy-apps`, un `details`), l'app courante marquée, et un dernier lien « Voir toutes les apps » vers la page d'accueil du site, à sa racine. Le menu n'existe que lorsque l'app vit sous son préfixe (`/test`) à côté des autres ; à la racine (IozyCore), la marque reste un simple lien vers son accueil.

## La marque

Une **tuile** à l'accent (coins arrondis : 7,5 sur une grille de 32), un dessin en **encre** dessus, et une **étagère** qui dépasse de part et d'autre (de 3 à 29 sur 32, épaisseur 2,2). L'étagère est le trait commun à toutes les apps Iozy : c'est elle qui dit « Iozy ». Chaque app y pose son objet.

| App | Objet sur l'étagère | Fichier |
|---|---|---|
| IozyCore | un « IC » tracé au pinceau, sans étagère depuis le 2026-12-10 | `iozycore/web/scripts/icon-source.png` |
| IozyTest | un triangle « lecture » (le jeu, l'extrait) | `iozytest.svg` |

Règles pour un nouveau membre :

- Formes épaisses, lisibles à 16 px : un écart entre deux formes vaut au moins 4 unités (2 px à la taille d'un onglet), pas de détail fin.
- Les couleurs sont celles des tokens : tuile `accent`, encre `accent-ink`, dans les deux thèmes. Un favicon suit la préférence du **système** (`prefers-color-scheme`), car il vit dans le chrome du navigateur ; un logo dans une page suit le thème de l'**app** (SVG en ligne branché sur les variables).
- Le mot-marque s'écrit en Space Grotesk 600/700, « Iozy » en encre du thème et le suffixe en accent (`Iozy<span>core</span>`, `Iozy<span>Test</span>`), jamais en dégradé, jamais dans un bloc coloré.

Dans l'app, le logo est le **symbole seul**, sans tuile (la tuile est pour les icônes d'installation et l'onglet), à l'encre du thème comme « Iozy » : noir en clair, crème en sombre. C'est un masque recadré sur le tracé (`public/brand-mark.png`, sorti de `npm run icons`). Il se tient à part, hors du verre, devant le mot-marque : 44 px dans la barre, 34 px dans l'en-tête mobile (seul sous 380 px), 112 px au-dessus du nom centré sur la porte d'entrée.

Le SVG de `src/common/theme/charte/brand/` (IozyTest) est une copie de référence ; chaque app garde les siens (favicon, icône d'installation, composant logo) et les retouche ensemble.
