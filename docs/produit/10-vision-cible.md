# 10 - Vision cible

Ce que le produit devrait devenir, et comment ses morceaux tiennent ensemble.

## En une phrase

**IozyCore, le compagnon du collectionneur : il sait ce que tu as, te dit quoi faire ensuite, et garde tes données en sûreté chez toi.**

Aujourd'hui, l'app répond à « qu'est-ce que j'ai ? » et « qu'est-ce qu'il me manque ? ». Demain, elle répond aussi à « qu'est-ce que je fais maintenant ? » : quoi acheter, quoi lire, quoi revendre, quoi récupérer.

## Ce qui ne change pas

La promesse reste la même : **ta collection, ce qu'il te manque, ce que vaut une annonce**. Les principes aussi : pas de chiffre inventé, aucun fournisseur indispensable, rien d'écrit sans un geste, sources légitimes, pas d'enfermement.

La vision cible n'ajoute pas un produit à côté. Elle **termine** celui qui est commencé.

## Les cinq piliers

| Pilier | La question | Aujourd'hui | Demain |
|---|---|---|---|
| **1. Savoir** | Qu'est-ce que j'ai, où, dans quel état ? | Des cases cochées | Des objets : état, prix, lieu, prêt, vente |
| **2. Compléter** | Qu'est-ce qu'il me manque, qu'est-ce qui sort ? | Bien servi pour le manga | Pareil pour les jeux, et l'app prévient |
| **3. Acheter malin** | Est-ce que je le prends, et à quel prix ? | Analyse d'annonce (manga) | Mode boutique, plan d'achat, recherche d'occasion, revente |
| **4. Vivre** | Qu'est-ce que j'ai lu, joué, aimé ? | Enfoui | Pile à lire, journal, parties, bilan |
| **5. Montrer** | Qui voit quoi ? | Lien public | Lien, cadeaux réservables, proches de l'installation |

Et un socle sous les cinq :

| Socle | Ce qu'il garantit |
|---|---|
| **Confiance** | Sauvegarde, cloisonnement, comptes autonomes, journal et annulation |
| **Honnêteté** | L'app dit ce qu'elle ne sait pas, et d'où vient chaque chiffre |
| **Présence** | Elle marche en boutique, sans réseau, et prévient quand il le faut |

## Comment les piliers se parlent

C'est ici que le produit vaut plus que la somme de ses écrans. Chaque flèche est une donnée qui sert deux fois.

```
            ┌────────────── Analyse d'annonce ──────────────┐
            │                                                │
            ▼                                                │
   « Je l'ai acheté »                                        │
            │                                                │
            ├──► Exemplaires (état, prix, lieu) ──► Valeur, inventaire
            │         │                │
            │         │                └──► Doublons « à revendre » ──► Texte d'annonce, prix conseillé
            │         │                                    │
            │         ▼                                    ▼
            │     Dépense du mois ◄──────────────── Vente (déduit du coût du lot)
            │         │
            │         ▼
            │     Budget ──► Plan d'achat ◄── Manquants + Sorties + Envies prioritaires
            │                    │
            │                    ▼
            │           « Chercher d'occasion » ──► une annonce ──────────┘
            │
            └──► Relevé de prix ──► Cote d'occasion

   Sorties ──► Notification ──► Fiche ──► « Je l'ai » ──► Pile à lire ──► « Lu » ──► Journal ──► Bilan
```

Les boucles à retenir :

1. **La boucle d'achat.** Un manque → une recherche d'occasion → une annonce → une analyse → un achat → des exemplaires, des doublons, un relevé de prix. Chaque tour rend l'app plus juste sur les prix.
2. **La boucle de lecture.** Un achat nourrit la pile. Lire la vide. Le journal nourrit le bilan et le résumé « jusqu'ici ».
3. **La boucle de l'argent.** Le prix payé nourrit la dépense, la dépense se compare au budget, le budget borne le plan d'achat, la revente allège le coût.
4. **La boucle de confiance.** Chaque écriture par lot va au journal, donc s'annule. Chaque nuit sauvegarde. La page de santé le dit.

## L'organisation cible

**Cinq destinations**, rangées par intention.

| Destination | Ce qu'on y trouve | Change par rapport à aujourd'hui |
|---|---|---|
| **Accueil** | Le mur, précédé d'une courte bande « À faire » | Appui = ouvrir. Bande nouvelle |
| **Collection** | Les salles. Recherche, tri, étiquettes, lieux, vue « Prêtés » | Recherche et tri dans **ma** collection |
| **Sorties** | La frise, le coût du mois | Un appui n'écrit plus |
| **À acheter** | La liste, le budget, le plan du mois, l'analyse d'annonce, « à revendre » | Tri, priorités, plan |
| **Moi** | Ma pile, mon journal, mes classements, mes statistiques, mon bilan, le partage | Remplace « Partager » |

**Toujours à portée**, hors des cinq :

- **Chercher** : un champ, deux groupes de résultats (chez moi, puis ailleurs).
- **En boutique** : un appui depuis la barre ou l'icône de l'app. Scan, réponse en une ligne, avec ou sans réseau.
- **Profil** (derrière l'avatar) : compte, mot de passe, apparence, notifications, export.
- **Administration** : comptes, invitations, santé de l'installation, atelier du catalogue.

## La fiche cible

Un seul écran, lisible de haut en bas :

1. **L'œuvre** : titre, jaquette, où j'en suis (« 12 sur 20, lu jusqu'au 9 »).
2. **Ce qui demande un geste** : le prochain tome à acheter, le prochain à lire, la prochaine sortie.
3. **La grille** : un appui = « je l'ai ». Un second geste = « lu ». Toucher un tome possédé ouvre son exemplaire (état, prix, lieu, prêt).
4. **Mon avis** : la lettre de classement.
5. **Éditions** : celle que je compte, les autres.
6. **Corriger** : un volet, pour les gestes rares.

## Une journée type

**Samedi, 9 h.** Une notification : « Cette semaine : 2 sorties, 14,40 €. Il te reste 26 € sur ton budget de décembre. » J'ouvre. L'accueil montre le mur, et au-dessus trois lignes : deux tomes sortis que je n'ai pas, une série à un tome de la fin, cinq tomes prêtés depuis trois mois.

**10 h, en librairie.** J'ouvre « En boutique » depuis l'icône. Je scanne un tome : « Il te manque. Neuf : 7,20 €. » Je le prends, un appui : « Je l'ai ». Le prix proposé est le bon, je confirme. Je scanne un jeu de société : code inconnu. Je tape trois lettres, je choisis le jeu : l'app s'en souviendra. « Tu ne l'as pas. Un proche de l'installation l'a déjà. » Je le repose.

**11 h, en brocante, sans réseau.** Un carton de mangas. Je scanne six tomes : quatre « Il te manque », deux « Tu l'as ». J'ajoute les quatre à 2 € pièce. En sortant : « 4 ajouts envoyés ».

**14 h, sur le canapé.** Dans À acheter, « Mon plan du mois » me propose de finir une série avec les 18 € qui restent. Sur un manque, « Chercher d'occasion » ouvre Vinted sur la bonne recherche. Je trouve un lot de 20 tomes à 45 €. Je le partage vers IozyCore : « 14 utiles, 6 en double. 3,20 € par tome utile, c'est sous ton prix habituel. Ça finit deux séries. » J'achète. « Je l'ai acheté » : 14 tomes entrent, 6 sont marqués « à revendre », le prix est noté.

**21 h.** Je lis deux tomes. Deux gestes sur la grille : « lu ». Ma pile passe de 23 à 21. Je reprends une série laissée depuis l'été : « Jusqu'au tome 8, voici où tu en étais », sans rien dévoiler de la suite.

**Dimanche.** Dans « À revendre », je sélectionne les six doublons. L'app prépare le texte de l'annonce et propose 15 €. Je les range dans « Carton 2 » en attendant. Je rends visite à une amie : dans la vue « Prêtés », je vois ce qu'elle a encore. « Rendu », cinq fois.

**La nuit.** L'app sauvegarde. Elle relit les sorties de dix séries. La page de santé dira demain : « Tout va bien. Dernière sauvegarde : 4 h 10. »

**Fin décembre.** L'accueil annonce mon bilan : 143 tomes ajoutés, 9 séries finies, 412 € dépensés, 38 € récupérés en revente, le meilleur lot de l'année. Je l'enregistre en image.

## Ce que cette journée montre

- **Aucun écran nouveau n'est un gadget** : chaque geste nourrit le suivant.
- **Presque tout se calcule**, sans IA. L'IA lit des photos et comprend des phrases, rien de plus.
- **L'app ne demande jamais de ressaisir** ce qu'elle sait déjà.
- **Le téléphone en boutique et le canapé le soir** sont deux usages d'égale importance.

## Ce qui rend le produit différent

| Différence | Pourquoi personne d'autre ne l'a |
|---|---|
| **L'achat d'occasion de bout en bout** (chercher, juger, enregistrer, revendre) | Les apps de collection s'arrêtent au catalogue ; les sites marchands ne connaissent pas ta collection |
| **Le plan d'achat** | Il faut connaître à la fois les manques, les sorties, les prix et le budget |
| **Plusieurs univers, sans abonnement, chez soi** | Les produits fermés vendent un domaine à la fois ; les outils auto-hébergés suivent ce qu'on consomme, pas ce qu'on possède |
| **Les éditions françaises** | Les références de prix et de catalogue sont américaines |
| **L'honnêteté** : jamais un chiffre deviné, toujours la source | C'est un choix de principe, rare |
| **Les codes appris** | Une installation qui construit sa propre table plutôt que de dépendre d'un fournisseur |

## Jusqu'où cela peut aller

| Horizon | Ce que le produit devient |
|---|---|
| **Court terme** (3 mois) | Un outil sûr : données protégées, multi-comptes vrai ou assumé absent, exemplaire vivant, parcours boutique court |
| **Moyen terme** (6 à 9 mois) | Un compagnon complet : lecture, budget, notifications, import, jeux au niveau du manga |
| **Long terme** (un an et plus) | Un produit à part : boucle d'achat et de revente, plan d'achat, proches, nouveaux univers |
| **Ouverture possible** | Le dépôt est public et l'installation documentée. Si la profondeur hors manga arrive, d'autres collectionneurs francophones pourraient l'installer chez eux. Ce n'est pas un objectif, mais rien ne l'empêche |
