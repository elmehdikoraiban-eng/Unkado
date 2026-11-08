# Mamanona v2 : Astro (Netlify) + NestJS (Vercel)

| Dossier | Rôle | Hébergement |
|---|---|---|
| `apps/web` | Site Astro (pages rendues sur le serveur, îlots React) | Netlify, dossier de base `apps/web` |
| `apps/api` | API NestJS en 5 services : auth, catalogue, dossiers, paiements, admin | Vercel, dossier racine `apps/api` |
| `packages/shared` | Catalogue, quiz, moteur, schémas Zod, types | partagé |

Le navigateur n'appelle que `/api/*` sur le site Netlify, qui relaie vers Vercel : un seul domaine, le cookie de session suit tout seul.

## Variables

- Netlify : `API_URL` (ex. `https://mamanona-api.vercel.app`), `PUBLIC_SITE_URL` (ex. `https://mamanona.netlify.app`).
- Vercel : `DATABASE_URL` (fournie par l'intégration Neon). Les tables se créent au déploiement (`npm run migrate`).

## En local

```bash
npm install
LOCAL_DATABASE_URL=postgres://… npm run dev -w @mamanona/api   # API sur :4000
npm run dev -w @mamanona/web                                    # site sur :4321, /api relayé vers :4000
```

Tests : `npm test -w @mamanona/shared` et `LOCAL_DATABASE_URL=… npm test -w @mamanona/api`.
