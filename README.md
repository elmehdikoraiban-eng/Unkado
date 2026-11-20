# Mamanona — liste de naissance personnalisée au Maroc

La future maman choisit un sujet (valise maternité, Sbou3, sommeil…), répond à quelques questions et reçoit une liste
de produits en MAD. Elle la partage par WhatsApp : la famille choisit un cadeau, paie par virement et envoie son reçu ;
l'admin confirme et prépare la livraison. Interface en français, darija (de droite à gauche) et anglais.

Astro + îlots React, Tailwind CSS v4, API NestJS en 5 services, Postgres Neon, Zod, Vitest. Tout sur Vercel.

| Dossier | Rôle | Hébergement |
|---|---|---|
| `apps/web` | Site Astro (pages rendues sur le serveur, îlots React) | Vercel, une fonction de rendu |
| `apps/api` | API NestJS en 5 services : auth, catalogue, dossiers, paiements, admin | Vercel, une seule fonction pour les 5 services (moins de démarrages à froid) |
| `packages/shared` | Catalogue, quiz, moteur, schémas Zod, types | partagé |

Un seul projet Vercel (dossier racine = racine du dépôt). `scripts/vercel-build.mjs` construit le site et les 5 services puis les réunit dans `.vercel/output` : `/api/<service>/*` va à la fonction de l'API (les 5 services ensemble), le reste au site. Même adresse pour tout, le cookie de session suit tout seul.

## Variables

- `DATABASE_URL` : fournie par l'intégration Neon. Les tables se mettent à jour à chaque déploiement (`npm run migrate`).
- `PUBLIC_SITE_URL` (facultatif) : adresse publique, par défaut `https://unkado.com`.

## En local

```bash
npm install
LOCAL_DATABASE_URL=postgres://… npm run dev -w @mamanona/api   # API sur :4000
npm run dev -w @mamanona/web                                    # site sur :4321, /api relayé vers :4000
```

Tests : `npm test -w @mamanona/shared` et `LOCAL_DATABASE_URL=… npm test -w @mamanona/api`.
