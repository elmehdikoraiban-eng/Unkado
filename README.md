# Mamanona — liste de naissance personnalisée au Maroc

La future maman répond à 12 questions (2-3 minutes, sans inscription) et reçoit une liste de naissance adaptée :
saison et région, logement, voiture, allaitement ou biberon, couchage, couches, budget, Sbou3.
Chaque article a une priorité (Indispensable / Pratique / Bonus), un prix indicatif en MAD selon trois niveaux
(Essentiel / Confort / Premium) et où l'acheter. La liste se partage par WhatsApp : la famille réserve ses cadeaux.

Next.js 15, React 19, Tailwind CSS v4, base Postgres Neon (offre gratuite), zod, Vitest. Interface en français,
darija (écriture arabe, de droite à gauche) et anglais.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # DATABASE_URL est facultatif : sans base, tout marche sauf le partage
npm run dev                  # http://localhost:3000
npm test                     # tests du moteur de liste
TEST_DATABASE_URL=postgres://… npm test   # + partage et réservation sur un Postgres local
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
db/schema.sql          tables mamanona_registries et mamanona_reservations (créées toutes seules au premier partage)
```

Les réponses et les cases cochées restent dans le navigateur. Seule une liste **partagée** est enregistrée dans
la base Neon, avec le prénom saisi, et les prénoms des proches qui réservent.

## Mettre en ligne

1. Importer le dépôt sur Vercel.
2. Onglet Storage → Create Database → Neon (Free), et la connecter au projet : `DATABASE_URL` est ajoutée toute seule.
3. Ajouter `NEXT_PUBLIC_SITE_URL` (adresse du site), puis redéployer. Les tables se créent au premier partage.

## À valider avant le lancement

- **Prix** : indicatifs, à vérifier en magasin et à mettre à jour régulièrement.
- **Exemples de marques** : leur disponibilité au Maroc est à confirmer.
- **Liens d'achat et affiliation** : pas encore branchés (aucun lien sortant pour l'instant).
- **Guides** : à traduire en darija et en anglais.
- **Anti-abus** : pas encore de limite de fréquence sur la création de listes et les réservations.
