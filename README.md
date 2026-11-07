# Mamanona — liste de naissance personnalisée au Maroc

La future maman répond à 12 questions (2-3 minutes, sans inscription) et reçoit une liste de naissance adaptée :
saison et région, logement, voiture, allaitement ou biberon, couchage, couches, budget, Sbou3.
Chaque article a une priorité (Indispensable / Pratique / Bonus), un prix indicatif en MAD selon trois niveaux
(Essentiel / Confort / Premium) et où l'acheter. La liste se partage par WhatsApp : la famille réserve ses cadeaux.

Même techno que himynona : Next.js 15, React 19, Tailwind CSS v4, Supabase, zod, Vitest. Interface en français,
darija (écriture arabe, de droite à gauche) et anglais.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # Supabase est facultatif : sans lui, tout marche sauf le partage
npm run dev                  # http://localhost:3000
npm test                     # tests du moteur de liste
```

## Organisation

```
src/lib/quiz.ts        les 12 questions, et l'encodage des réponses dans l'adresse (?r=…)
src/lib/catalog.ts     catégories et articles : textes FR/AR/EN, prix par niveau, conditions
src/lib/engine.ts      construit la liste à partir des réponses (quantités, jumeaux, seconde main…)
src/lib/guides.ts      guides SEO (français pour l'instant)
src/lib/i18n/          langues et textes de l'interface
src/app/[lang]/        pages : accueil, quiz, ma-liste, liste/[code] (vue famille), guides, confidentialité
src/app/actions.ts     créer une liste partagée, réserver un cadeau
supabase/migrations/   tables mamanona_registries et mamanona_reservations (préfixées pour pouvoir partager une base Supabase existante)
```

Les réponses et les cases cochées restent dans le navigateur. Seule une liste **partagée** est enregistrée dans
Supabase, avec le prénom saisi, et les prénoms des proches qui réservent.

## Mettre en ligne

1. Créer un projet Supabase et exécuter `supabase/migrations/20261107000000_listes.sql` (éditeur SQL).
2. Sur Vercel, importer le dépôt et renseigner `NEXT_PUBLIC_SITE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Brancher le domaine.

## À valider avant le lancement

- **Prix** : indicatifs, à vérifier en magasin et à mettre à jour régulièrement.
- **Exemples de marques** : leur disponibilité au Maroc est à confirmer.
- **Liens d'achat et affiliation** : pas encore branchés (aucun lien sortant pour l'instant).
- **Guides** : à traduire en darija et en anglais.
- **Anti-abus** : pas encore de limite de fréquence sur la création de listes et les réservations.
