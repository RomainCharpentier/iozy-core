# Maquettes d'IozyCore

La cible du [dossier produit](../README.md), dessinée. Des pages HTML autonomes : aucun outil à lancer, aucun serveur, aucune ligne de l'app touchée.

**Ce ne sont pas des écrans de l'app.** Les données sont inventées (voir « Le jeu d'essai »), les gestes n'écrivent nulle part, et tout revient à zéro quand la page se recharge.

## Ouvrir

| Pour | Ouvre |
|---|---|
| **Tout voir**, rangé par scénario et par domaine | [`index.html`](index.html) : la galerie |
| **Se promener** dans la cible comme dans l'app | [`haute-fidelite/accueil.html`](haute-fidelite/accueil.html) : le prototype |
| Comparer les trois structures étudiées | [`fil-de-fer/structures.html`](fil-de-fer/structures.html) |

Un double-clic sur le fichier suffit. Vu dans Chromium seulement : voir « Limites ».

Chaque maquette porte, en bas à gauche, un outil **« Maquette »** : il liste les états de l'écran, bascule le thème et ramène à la galerie. Il ne fait pas partie du produit.

| Dans l'adresse | Effet |
|---|---|
| `?etat=volet` | Ouvre la maquette dans cet état |
| `&theme=clair` | Thème clair |
| `&nu=1` | Cache l'outil « Maquette » (pour une capture) |
| `?palette=frieren 14` | Ouvre la palette avec ce texte |
| `?id=hades` | Sur la fiche : cet objet du jeu d'essai |
| `&deja=nico`, `&deja=camille` | Sur Premiers pas : le même outil pour un compte qui a déjà des objets |

## Ce qu'il y a

| Dossier | Contenu |
|---|---|
| `haute-fidelite/` | Les douze écrans de la cible, chacun avec ses états : Accueil, Sorties, À acheter, Analyser une annonce, En boutique, Collection, Fiche, Partager, Page publique, Premiers pas, Profil, Administration. La palette s'ouvre sur chacun |
| `fil-de-fer/` | `structures.html` : les trois structures comparées. `gabarits.html` : les six formes communes. `ecrans.html` : les onze écrans en fil de fer |
| `concepts/` | Cinq variantes dessinées puis écartées, gardées pour comparer |
| `kit/` | `kit.css` et `kit.js` : les pièces communes. `data.js` : le jeu d'essai. `planches.js` : la liste des planches et des scénarios. `charte.css`, `polices.css`, `icones.js` : copies de la charte, des polices et des icônes de l'app, fabriquées par un script |
| `outils/` | `capturer.mjs` (les images) et `assembler-kit.mjs` (la copie de la charte) |
| `couvertures/` | Un cache local des jaquettes, hors du dépôt. Voir [`couvertures/LISEZMOI.md`](couvertures/LISEZMOI.md) |
| `captures/` | Les images des planches, hors du dépôt. Elles se régénèrent |

**163 planches** : 130 à la taille d'un ordinateur (1 440 × 900), 30 à celle d'un téléphone (390 × 844), 2 sur grand écran (2 000 × 1 100), 1 sur tablette (834 × 1 112). Cinq sont en thème clair. Vingt-sept montrent la page entière.

## Le prototype : ce qui se joue, ce qui ne se joue pas

**Se joue pour de vrai**, sur le jeu d'essai :

- **Passer d'un écran à l'autre** : les cinq destinations, les outils, le profil, l'administration, le retour à l'accueil. Les liens gardent le thème.
- **La palette** : Ctrl K (ou le bouton central sur téléphone), taper un titre, `↑` `↓`, Entrée pour ouvrir, Ctrl + Entrée pour ajouter, Échap. « frieren 14 » et « budget » répondent.
- **Choisir, puis agir** : une tuile ou une jaquette ouvre le volet ; « Je l'ai », « Mettre de côté » changent le jeu d'essai et affichent le message avec « Annuler ».
- **Choisir plusieurs choses** : cocher des lignes d'À acheter, des dos sur la Fiche ou dans Collection (Maj + clic prend une plage), des jaquettes dans Premiers pas. La barre du bas compte et additionne.
- **Les premiers pas de Nico**, d'un bout à l'autre : son mur vide, douze jaquettes cochées, « lesquels ? » pour ses séries, le bilan, « Ajouter autre chose », la photo d'étagère (qui met à part ce qu'il vient d'ajouter), le second bilan, son mur.
- **L'enveloppe** : le total d'une sélection se compare à ce qu'il reste.
- **Le thème**, et le message qui précède la sortie.

**Ne se joue pas** :

- Rien n'est gardé : recharger la page rend le jeu d'essai de départ.
- Les états qui dépendent d'une panne, d'un délai ou d'un droit (hors ligne, chargement, erreur, export en cours, compte sans droits) s'ouvrent par l'outil « Maquette », pas par un geste.
- La caméra, la lecture d'une photo, l'IA : ce sont des images et des textes posés.
- Le Profil est une page à lire : ses boutons ne font rien, ses états s'ouvrent par l'outil.
- Le piège de focus du volet et de la palette, et l'ordre de tabulation, ne sont pas faits.

## Les états dessinés

Chaque état est une planche de la galerie. Entre parenthèses, le nom de l'état dans l'adresse.

| Écran | États |
|---|---|
| **Accueil** | Une semaine avec des sorties (`normal`), le volet (`volet`), une semaine calme (`calme`), peu d'objets (`peu`), compte vide (`vide`), `chargement`, `hors-ligne`, serveur injoignable (`erreur`) |
| **Sorties** | La frise (`normal`), une sortie à venir choisie (`choix`), une sortie pas encore chez soi choisie (`sorti`), une date à préciser (`plus-loin`), rien d'annoncé (`vide`), `source-en-panne`, `chargement` |
| **À acheter** | Le prochain (`normal`), trois lignes choisies (`selection`), le choix dépasse l'enveloppe (`depasse`), acheté (`achete`), rien à acheter (`vide`), `sans-enveloppe`, régler l'enveloppe (`reglage`) |
| **Analyser une annonce** | `coller`, lecture en cours (`lecture`), trois réponses (`verdict`), acheté (`achete`), l'IA ne répond pas (`erreur`), une analyse à reprendre (`reprise`) |
| **En boutique** | Le viseur (`pret`), « Tu l'as. » (`tu-las`), « Il te manque. » (`il-te-manque`), code inconnu (`inconnu`), le panier (`panier`), `hors-ligne`, fin de séance (`fin`) |
| **Collection** | Les étagères (`normal`), le volet (`volet`), le chiffre déplié (`chiffres`), une plage choisie (`selection`), `classement`, `liste`, 1 200 objets (`grand`), `filtre-vide`, le catalogue de l'installation (`catalogue`) |
| **Fiche** | Une série qui continue (`serie`), une longue série gardée telle quelle (`longue`), un objet unique (`unique`), un jeu et ses extensions (`extensions`), une envie (`envie`), nombre de tomes inconnu (`total-inconnu`), plusieurs tomes choisis (`selection`), `corriger`, `retirer`, `introuvable` |
| **Palette** | Sans rien taper, des résultats (« hades »), une question et un geste (« frieren 14 »), une réponse calculée (« budget »), rien trouvé (« zelda wind »), une source en panne |
| **Partager** | Lien ouvert (`ouvert`), liste de cadeaux (`cadeaux`), choisir ses incontournables (`incontournables`), lien fermé (`ferme`) |
| **Page publique** | `collection`, un visiteur cherche (`cherche`), `envies`, réserver (`prenom`), c'est noté (`reserve`), `classements`, le lien a été fermé (`ferme`) |
| **Premiers pas** | Trois portes et le catalogue de l'installation (`portes`), des objets cochés (`coche`), pour une série : lesquels ? (`serie`), une photo lue (`photo`), un tableur déposé (`fichier`), le bilan (`fait`), une installation neuve (`catalogue-vide`), un import à reprendre (`interrompu`). Pour un compte qui a déjà des objets (`deja=`) : une photo dont quatre dos sont déjà chez lui, son bilan, et la photo d'une étagère déjà rangée |
| **Profil** | `normal`, `mot-de-passe`, `mot-de-passe-fait`, `export`, `export-pret`, `corbeille`, `supprimer`, un compte sans droits d'administration (`invite`) |
| **Administration** | Santé : tout va bien (`sante`), à regarder (`attention`), à réparer (`erreur`), essai de restauration (`restauration`) ; `comptes`, `invitation`, `retirer-compte` ; `catalogue`, `fusion` |

### Par nature d'état

La demande listait dix-sept natures d'état. Où chacune est dessinée :

| Nature | Planches |
|---|---|
| Première utilisation | Accueil `vide` ; Premiers pas `portes`, `catalogue-vide` |
| État vide | Sorties `vide` ; À acheter `vide` ; Collection `filtre-vide` ; Palette, rien trouvé ; Premiers pas, la photo d'une étagère déjà rangée |
| État normal | Le premier état de chaque écran |
| Chargement | Accueil `chargement` ; Sorties `chargement` |
| Traitement | Analyse `lecture` ; Profil `export` ; Administration `restauration` ; Premiers pas `photo`, `fichier` |
| Réussite | À acheter `achete` ; Analyse `achete` ; En boutique `fin` ; Profil `mot-de-passe-fait`, `export-pret` ; Page publique `reserve` ; Premiers pas `fait` |
| Erreur | Accueil `erreur` ; Analyse `erreur` ; Administration `erreur` ; Fiche `introuvable` ; Palette, source en panne |
| Avertissement | À acheter `depasse` ; Administration `attention` |
| Données incomplètes | Collection `chiffres` ; Fiche `total-inconnu` ; Sorties `plus-loin` ; En boutique `inconnu` |
| Volume important | Collection `grand` ; Fiche `longue`. Et l'inverse : Accueil `peu` |
| Configuration | À acheter `reglage`, `sans-enveloppe` ; Partager `ouvert`, `cadeaux`, `incontournables` ; Profil `normal` |
| Modification | Fiche `corriger` ; Profil `mot-de-passe` ; Administration `fusion` |
| Suppression | Fiche `retirer` ; Profil `supprimer`, `corbeille` ; Administration `retirer-compte` |
| Annulation | Le message et son « Annuler » (À acheter `achete`, En boutique `fin`) ; Page publique `reserve` (« Le libérer ») ; Profil `corbeille` (« Remettre ») |
| Interruption et reprise | Analyse `reprise` ; Premiers pas `interrompu` ; Profil `export` (« tu peux quitter cette page ») |
| Indisponibilité | Accueil `hors-ligne` ; En boutique `hors-ligne` ; Sorties `source-en-panne` ; Page publique `ferme` |
| Restrictions | Profil `invite` ; Accueil `vide` (un compte qui n'administre pas) ; Administration `comptes` |

**Ce qui n'est pas dessiné** : le chargement de dix écrans sur douze (deux suffisent à poser la règle : des squelettes à la place exacte) ; l'écran de connexion et le mot de passe oublié ; le formulaire d'une catégorie ; les listes de classement personnelles ; une notification ; un mur où des jaquettes manquent.

## Le jeu d'essai

`kit/data.js`. Tout est inventé : les personnes, leurs collections, les prix, les dates. Les œuvres, elles, existent, et leurs jaquettes sont celles des éditeurs.

- **Le jour** : jeudi 3 décembre 2026.
- **Camille** tient l'installation : 145 objets (131 tomes de 17 séries, 8 jeux vidéo, 6 jeux de société), 5 envies, une enveloppe de 60 € dont 14,40 € dépensés.
- **Le catalogue de l'installation** : 41 œuvres (23 mangas, 11 jeux vidéo, 7 jeux de société).
- **Nico** est arrivé le 2 novembre 2026. Après ses premiers pas : 35 objets (16 cochés dans le catalogue, puis 19 venus d'une photo d'étagère), 17 titres. L'accueil `peu` est son mur ; le Profil `invite` est le sien.
- **Léa** est le troisième compte (212 objets). **Inès** est une visiteuse sans compte.

**Une règle** : toutes les maquettes lisent ce fichier. Un chiffre écrit à la main dans une page finit par contredire un autre écran.

## Refaire les images

Il faut `npm install` fait une fois dans `iozycore/web` : le navigateur de capture (Playwright) vient de là.

```sh
# toutes les planches
node docs/produit/maquettes/outils/capturer.mjs

# seulement celles dont le nom contient « accueil »
node docs/produit/maquettes/outils/capturer.mjs accueil
```

Le script écrit dans `captures/`, dit `ok` ou `!!` pour chaque planche, et sort en erreur si une page a une erreur de script, une image cassée ou un débordement. Les images ne vont pas dans le dépôt : elles montrent des jaquettes et pèsent 24 Mo.

Après un changement de la charte de l'app :

```sh
node docs/produit/maquettes/outils/assembler-kit.mjs
```

## Pointer vers une planche

Un document peut renvoyer à une planche précise de la galerie :

| Adresse | Ouvre |
|---|---|
| `index.html#voir=accueil-volet` | La planche `accueil-volet` dans la visionneuse |
| `index.html#parcours=boutique&etape=2` | La deuxième planche du scénario « Samedi en boutique » |
| `index.html#domaine-collection` | Le domaine « La collection » |
| `index.html#scenarios` | Les huit scénarios |

Le nom d'une planche est celui de son image, donné dans `kit/planches.js`.

## Ajouter ou changer une maquette

1. Une page par écran, dans `haute-fidelite/`. Elle appelle `Iozy.page({ titre, courant, etats, rendre })` et ne dessine que son contenu : la barre, la palette, le volet, la barre d'actions et le message viennent du kit.
2. Chaque état a un nom court et une phrase. Ajoute-le à `kit/planches.js`, dans son domaine.
3. Lis le jeu d'essai : pas de chiffre écrit à la main.
4. Relance `capturer.mjs` sur l'écran, puis **regarde les images** : le script ne voit ni une phrase fausse ni un chiffre qui en contredit un autre.
5. Si la maquette contredit une fiche, change la fiche et ajoute une ligne au [journal des évolutions](../revision/02-journal-des-evolutions.md).

Les règles de dessin sont dans le [système de design](../design-system/LISEZMOI.md).

## Limites

- **Vu dans Chromium seulement.** Ni Firefox, ni Safari, ni un vrai téléphone.
- **Les jaquettes viennent du réseau** quand le cache local manque : chaque image est alors chargée depuis sa source. Sans réseau et sans cache, un secours s'affiche (le titre sur la couleur de la catégorie).
- **La charte est une copie datée** (2026-12-03). Si la charte de l'app change, les maquettes ne suivent pas toutes seules.
- **Le compte de Nico est figé à la fin de son scénario.** Son mur montre toujours 35 objets, quel que soit le chemin pris dans le prototype, et son volet lit le jeu d'essai de Camille. Avec `deja=nico`, Premiers pas montre le moment entre ses coches et sa photo.
- **Les maquettes vieillissent.** Elles montrent la cible de décembre 2026. Dès qu'un écran est construit, c'est l'app qui fait foi, pas la maquette.
