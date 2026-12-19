# Dexo (ex-PokéClasseur) : état de l'appli et plan de révision

*Note écrite le 19 décembre 2026, à la fin de la longue conversation de développement. Elle sert de point de départ aux prochaines conversations du projet DEXO.*

## En bref

Appli web (PWA) pour suivre sa collection de cartes Pokémon françaises, sur téléphone et ordinateur.
- **En ligne :** https://kohdrare.github.io/PokeClasseur, publiée automatiquement par GitHub Actions à chaque push sur `main`.
- **Code :** dépôt GitHub `KohDrare/PokeClasseur`, copie locale sur le Mac dans `~/DEV/pokeclasseur`.
- **Nom :** le nouveau nom retenu est **Dexo** (comptes Instagram/TikTok déjà créés). L'appli affiche encore « PokéClasseur » partout : le renommage reste à faire.
- **Avis d'Arthur :** tout fonctionne bien, et c'est déjà mieux que ce qui existe sur le marché. L'objectif est une révision, pas une refonte.

## Technique

- **Stack :** Vite 5 et JavaScript (modules ES), sans framework. L'état est partagé dans `S` (`src/state/shared.js`). Les données passent par localStorage et IndexedDB. Tests : vitest (40 tests).
- **Données des cartes :** API TCGdex, en français. Les extensions sont mises en cache dans IndexedDB (clé `set5:` ; changer le préfixe force le rechargement). Les images manquantes viennent des scans Pokécardex. Pour les extensions récentes dont TCGdex n'a pas encore les versions (Règne Delta…), les versions sont devinées par des règles (`src/data/set-patches.js`, drapeau `vg`).
- **Prix :** tendance Cardmarket fournie par TCGdex, avec des corrections pour les cartes mal reliées (`src/data/price-hints.js`). La fiche de la carte, la page Prix et la valeur de la collection affichent le même prix. L'état de la carte (NM → Poor) applique un coefficient.
- **Compte et synchro :** Supabase (projet `zbaljwnofxdulxxgiqho`), connexion par e-mail et mot de passe.
  - Tables : `collection_items`, `purchases`, `profiles`, `follows`, `shared_sets`, `shared_members`, `shared_items`, `user_binders`.
  - Migrations 0001 à 0007 dans `supabase/migrations`, plus `supabase/setup-complet.sql` qui les regroupe. Toutes doivent avoir été lancées dans le SQL Editor.
  - Synchronisation en direct entre appareils : messages Realtime et relecture toutes les 30 s.
- **Scanner** (`src/pages/scan.js`, `src/scan/`) : caméra en 1920×1080, extension détectée automatiquement, deux reconnaissances en parallèle.
  - Lecture du numéro en bas de la carte : tesseract.js, dont le nettoyage d'image tourne dans un worker (`prep.worker.js`).
  - Reconnaissance par l'illustration (`imgmatch.js`), qui gère aussi les reverse et les reflets.
  - Depuis le 17 décembre, l'image de la caméra est **dessinée par l'appli dans un canvas** et non plus affichée par Safari. Safari dessinait la vidéo en petit quand l'iPhone changeait d'objectif (macro).
  - Un mini diagnostic s'active sous le scanner.
- **Sécurité :** ne jamais publier `.env.local` ni la clé `service_role` de Supabase.

## Écrans et fonctions

- **Séries :** toutes les extensions, avec la progression.
- **Page d'extension :** cartes cochées en couleur et manquantes en gris, filtres de rareté, langue de toute l'extension d'un coup, extension partagée.
- **Fiche de carte :**
  - versions (normale, reverse, holo…), quantités, langue (FR/EN/JP), état ;
  - effet holo ;
  - prix et page Prix détaillée ;
  - liens vers la fiche Pokédex et vers les cartes du même illustrateur.
- **Collection :** valeur totale, tri et recherche, et des classeurs façon vrai classeur.
  - Les classeurs s'ouvrent sur deux pages sur ordinateur.
  - En mode modifier : appui long pour échanger deux cartes, case « + » pour en ajouter.
  - Les classeurs sont synchronisés entre appareils et peuvent être publics.
- **Pokédex :** il se remplit avec les cartes possédées, région par région.
- **Profil façon Instagram :**
  - vitrine de 12 cartes, modifiable sur place ;
  - cercles d'extension qui filtrent la collection ;
  - classeurs, abonnés et abonnements ;
  - recherche de dresseurs et profils publics des autres ;
  - paramètres, dont le choix de l'icône de l'app (Lumineux / Nuit / Selon le thème).
- **Extensions partagées :** une liste commune à plusieurs comptes, avec les propriétaires définis carte par carte.
- **Union Room :** mise de côté (le code existe toujours, à l'adresse `#/union`).

## Comment on travaille

- Claude travaille dans son espace cloud : il clone le dépôt, fait les modifications, lance `npx vitest run` et `npx vite build`, vérifie avec Playwright (captures téléphone et ordinateur), puis pousse sur `main`.
- Ensuite il attend la fin du déploiement GitHub Actions et copie les fichiers modifiés sur le Mac.
  - Pas de `git pull` sur le Mac : la suppression de fichiers n'y est pas autorisée par défaut.
  - Avant de remplacer un fichier du Mac, Claude lit sa version actuelle et vérifie qu'Arthur ne l'a pas modifié.
- **Préférences d'Arthur :**
  - réponses en français, simples, sans jargon ;
  - prévenir avant un gros chantier ;
  - ne jamais utiliser son prénom, sa ville ou ses proches dans les exemples ou les données de démo.

## Points fragiles connus

- **Prix selon la langue et l'état :** les données gratuites de Cardmarket ne distinguent ni la langue ni l'état. C'est un prix moyen toutes langues confondues.
  - Les vrais prix par langue et par état demandent l'accès officiel de Cardmarket, réservé aux vendeurs.
  - Piste : des coefficients de langue (FR/EN/JP) et d'état, calés sur des prix réels relevés pour un échantillon de cartes.
- **Scanner :** la version canvas n'a pas encore été confirmée sur iPhone (fluidité, disparition du bug). Le diagnostic est là pour vérifier.
- **Code construit par petites touches :**
  - styles pas toujours cohérents d'une page à l'autre ;
  - environ 250 couleurs écrites en dur au lieu des variables de thème ;
  - gros fichiers : `trainer.js` (455 lignes), `set.js`, `scan.js` et `pages.css`.
- **Idées en attente :**
  - suggestions de prix envoyées par les utilisateurs (notification sur le profil d'Arthur) ;
  - promos mieux classées dans le tri par rareté ;
  - renommage en Dexo.

## Plan de la révision

1. **Audit, sans rien modifier.** Parcourir tous les écrans (téléphone et ordinateur, clair et sombre) et le code. Rendre une liste classée par importance (gênant, pas pro, lent, fragile, manquant), avec des captures et des propositions de style. Arthur choisit ce qu'il garde.
2. **Système de styles.** Ranger toutes les couleurs dans des variables, puis proposer plusieurs styles au choix dans les paramètres, comme dans l'app habit tracker d'Arthur.
   - Le style actuel reste le style par défaut.
   - Ajouter un style **Liquid Glass** : verre flouté sur les barres, les panneaux, les fenêtres et les boutons, mais pas sur chaque carte des grilles, pour garder l'iPhone fluide et le texte lisible.
   - Chaque style est vérifié écran par écran par une planche de captures avant d'être mis en ligne.
3. **Améliorations validées par Arthur**, appliquées par petits lots publiés un par un.
4. **Estimation des prix par langue et par état**, en chantier séparé.
5. **Renommage en Dexo** : nom, logo, textes, manifeste de l'app.
