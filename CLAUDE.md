# Dexo (ex-PokéClasseur)

Appli web de collection de cartes Pokémon (Vite + JavaScript, sans framework), publiée sur GitHub Pages
(https://kohdrare.github.io/PokeClasseur) à chaque push sur `main`.

**Lis d'abord `docs/ETAT-APP.md`** : état complet de l'appli, technique, écrans, points fragiles et plan de révision.

## Règles
- Réponses en français, simples, sans jargon : Arthur n'est pas développeur de métier.
- Prévenir avant un gros chantier ; avancer par petits lots, chacun vérifié avant d'être publié.
- Avant de publier : `npx vitest run` et `npx vite build` doivent passer ; vérifier le rendu téléphone (390×844) et ordinateur.
- Ne jamais committer `.env.local` ni la clé `service_role` de Supabase.
- Ne jamais utiliser le prénom d'Arthur, sa ville ou ses proches dans les exemples ou les données de démo.
- Les changements de base de données passent par un nouveau fichier `supabase/migrations/000N_*.sql`, à lancer à la main dans le SQL Editor de Supabase (et ajouté à `supabase/setup-complet.sql`).
