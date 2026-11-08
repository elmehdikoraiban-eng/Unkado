# Mamanona v2 : Astro + NestJS, tout sur Vercel

| Dossier | Rôle | Hébergement |
|---|---|---|
| `apps/web` | Site Astro (pages rendues sur le serveur, îlots React) | Vercel, une fonction de rendu |
| `apps/api` | API NestJS en 5 services : auth, catalogue, dossiers, paiements, admin | Vercel, une fonction par service |
| `packages/shared` | Catalogue, quiz, moteur, schémas Zod, types | partagé |

Un seul projet Vercel (dossier racine = racine du dépôt). `scripts/vercel-build.mjs` construit le site et les 5 services puis les réunit dans `.vercel/output` : `/api/<service>/*` va à la fonction du service, le reste au site. Même adresse pour tout, le cookie de session suit tout seul.

## Variables

- `DATABASE_URL` : fournie par l'intégration Neon. Les tables se mettent à jour à chaque déploiement (`npm run migrate`).
- `PUBLIC_SITE_URL` (facultatif) : adresse publique, par défaut `https://mamanona.vercel.app`.

## En local

```bash
npm install
LOCAL_DATABASE_URL=postgres://… npm run dev -w @mamanona/api   # API sur :4000
npm run dev -w @mamanona/web                                    # site sur :4321, /api relayé vers :4000
```

Tests : `npm test -w @mamanona/shared` et `LOCAL_DATABASE_URL=… npm test -w @mamanona/api`.
