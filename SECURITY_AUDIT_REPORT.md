# Rapport d'audit de sécurité et de corrections

> Type d'audit : revue de code complète (boîte blanche) + tests API sur base locale + vérification navigateur locale
> Projet : Mamanona (nom provisoire), dépôt `elmehdikoraiban-eng/mamanona`
> Date : 2026-11-09
> Environnement : **local uniquement** (Postgres 16 local, données fictives). Production non touchée.
> Base de départ : `main` au commit `13ffd7e`
> Autorisation : demande d'El Mehdi (propriétaire) du 2026-11-09 — « Ne touche pas à la production sans mon autorisation explicite ».
> Méthode : « Enterprise Cybersecurity Expert » (Scope → Discover → Audit → Validate → Prioritize → Fix → Retest → Report)

## 1. Résumé

- **Niveau de risque global avant corrections : Moyen à Élevé.** Les bases sont bonnes (requêtes SQL paramétrées, mots de passe en scrypt, jetons de session hachés, cookies `HttpOnly`/`SameSite=Lax`, protection CSRF d'Astro, validation zod partout). Mais une session volée suffisait à prendre un compte, le stock commun pouvait être bloqué par un seul compte, et plusieurs chemins faisaient perdre la trace de l'argent ou du stock.
- **Après corrections : Moyen-faible.** Ce qui reste demande surtout des réglages Vercel (limitation de débit, base séparée pour les aperçus), que je n'ai pas faits car ils touchent la production.

| Gravité | Trouvés | Corrigés et vérifiés | Ouverts |
|---|---|---|---|
| Critique | 0 | 0 | 0 |
| Haute | 1 | 1 | 0 |
| Moyenne | 10 | 10 (dont 1 partiel) | 0 (+1 partiel) |
| Basse | 6 | 1 (partiel) | 5 |
| Info | 3 | 0 | 3 |

**Ce qui n'a pas été testé :** le vrai site (mamanona.vercel.app), la vraie base Neon, les réglages du projet Vercel (variables d'environnement, pare-feu, protection des aperçus). Mon environnement n'a pas accès à ce projet Vercel. Aucun test de charge ni d'attaque active n'a été lancé contre le site en ligne.

## 2. Périmètre et règles

**Dans le périmètre :** tout le code du dépôt (`apps/api` NestJS, `apps/web` Astro, `packages/shared`, `scripts/`, `vercel.json`, migrations SQL), les dépendances npm, l'historique git (recherche de secrets).

**Hors périmètre :** production Vercel, base Neon réelle, DNS, comptes tiers (WhatsApp, Google). Aucune donnée réelle consultée.

**Règles :** corrections sur la branche `claude/project-thread-yobkh1`, tests en local uniquement, pas de fusion ni de déploiement (règle du projet : un seul déploiement par « publie »).

## 3. Architecture et surfaces d'attaque

```
Navigateur ──HTTPS──> Vercel (fra1)
                        ├─ Astro SSR (_render)  pages /fr|ar|en/*, formulaires POST (admin, fournisseur, affiliation, contact)
                        └─ 5 fonctions NestJS   /api/auth · /api/catalogue · /api/dossiers · /api/paiements · /api/admin (+ /api/contact)
                                   └──> Neon Postgres (Francfort), tables mn_*
```

| Surface | Entrées | Qui |
|---|---|---|
| Comptes | `POST /api/auth/signup`, `login`, `logout`, `PUT account`, `PUT avatar` (image base64) | visiteur / connecté |
| Listes | `POST /api/dossiers`, `GET /:code`, `POST /:code/unlock` (code à 6 chiffres), partage, livraison, suppression | connecté / proche |
| Paiements | réservations, reçus de virement (image base64 ≤ 1,4 Mo), virement groupé, cagnotte | proche |
| Admin | tableau de bord, virements (confirmer/refuser), utilisateurs (suppression), rôles (propriétaire), produits, réglages bancaires, messages | admin / propriétaire |
| Boutiques | demande, produits, stock, photos (≤ 4) ; validation admin | connecté / admin |
| Affiliation | demande de code, lien `?ref=` (cookie `mn_ref` 30 j), approbation et taux | connecté / admin |
| Contact | formulaire public (pot de miel + 5/h par e-mail) | visiteur |
| Build | `scripts/vercel-build.mjs` lance les migrations en production | Vercel |

**Identité et rôles :** session = jeton aléatoire 24 octets dans le cookie `mn_s` (HttpOnly), seule son empreinte SHA-256 est en base. Admin = table `mn_admins` ; propriétaire = compte dont l'e-mail est `OWNER_EMAILS`. Accès à une liste partagée = cookie HMAC signé du code à 6 chiffres.

## 4. Méthode et outils

- Lecture ligne à ligne de tous les contrôleurs et services de l'API (≈ 2 000 lignes), des gardes, de la gestion des cookies, des schémas zod, des migrations, du script de build et des pages Astro qui reçoivent des formulaires.
- Recherche de failles classiques : injection SQL (toutes les requêtes passent par des paramètres ; les seules chaînes construites sont des constantes), XSS (`set:html` unique et échappé, React ailleurs), redirections ouvertes (`?retour=` filtré par regex), CSRF (`checkOrigin` d'Astro actif par défaut en v7, cookies `SameSite=Lax`, API en JSON seulement), IDOR (chaque écriture filtre par `owner_id`/`user_id`).
- `npm audit` (avant/après), recherche de secrets dans l'historique git (aucun trouvé).
- Tests automatiques Vitest + Supertest sur Postgres local : `apps/api/test/api.test.ts` (existant) et **`apps/api/test/security.test.ts` (nouveau, 9 tests)**.
- Navigateur Chromium (Playwright) sur le site local : page « Mon compte » et Admin → Virements.

## 5. Tableau des problèmes

| ID | Problème | Gravité | Confiance | Statut |
|---|---|---|---|---|
| SEC-001 | Changer le mot de passe ou l'e-mail ne demandait pas le mot de passe actuel (prise de compte avec une session volée) | Haute | Haute | **Corrigé et vérifié** |
| SEC-002 | Un nouveau mot de passe ne fermait pas les autres sessions | Moyenne | Haute | **Corrigé et vérifié** |
| SEC-003 | Accès propriétaire lié à un e-mail qui pouvait changer de main | Moyenne | Haute | **Corrigé et vérifié** (partiel, voir SEC-013) |
| SEC-004 | Supprimer une liste avec des réservations faisait perdre du stock | Moyenne | Haute | **Corrigé et vérifié** |
| SEC-005 | Supprimer un compte : participations de cagnotte payées effacées, stock perdu | Moyenne | Haute | **Corrigé et vérifié** |
| SEC-006 | Admin → Virements recopiait chaque capture (jusqu'à 300 × 1,4 Mo) dans la page : page bloquée au-delà de ~4,5 Mo | Moyenne | Haute | **Corrigé et vérifié** |
| SEC-007 | Un seul compte pouvait réserver sans limite et bloquer le stock commun ; réservation d'articles possible dans une cagnotte | Moyenne | Haute | **Corrigé et vérifié** |
| SEC-008 | Une boutique refusée ou remise en attente continuait à vendre et à modifier ses produits | Moyenne | Haute | **Corrigé et vérifié** |
| SEC-009 | En-têtes HSTS et CSP absents | Basse | Haute | **Corrigé** (CSP partielle, voir SEC-018) |
| SEC-010 | Dépendances vulnérables (10 alertes npm) | Moyenne | Haute | **Partiellement corrigé** (4 corrigées ; 6 restantes, outils de build seulement) |
| SEC-011 | Aucune limitation de débit par adresse IP (inscription, connexion, code de liste, contact) | Moyenne | Haute | **Corrigé** (règle du pare-feu Vercel, 2026-11-09) |
| SEC-012 | Blocages après erreurs utilisables pour gêner les autres (compte : 5 essais ; liste : 10 essais) | Basse | Haute | Ouvert (compromis accepté) |
| SEC-013 | E-mail jamais vérifié ; on peut savoir si un e-mail ou un numéro a un compte | Basse | Haute | Ouvert |
| SEC-014 | Les sessions n'expirent jamais côté serveur (cookie de 2 ans) | Basse | Haute | Ouvert |
| SEC-015 | Les aperçus Vercel utilisaient la vraie base | Moyenne | Haute | **Corrigé et vérifié** (dans le code) |
| SEC-016 | Une boutique validée peut changer la photo d'un produit déjà validé sans nouvelle vérification | Basse | Haute | Ouvert (choix de modération) |
| SEC-017 | Affiliation : un affilié peut créer un second compte pour toucher une commission sur ses propres listes | Basse | Moyenne | Ouvert (versements manuels) |
| SEC-018 | CSP sans `script-src` (scripts en ligne d'Astro) | Info | Haute | Ouvert |
| SEC-019 | Images (reçus, photos, avatars) gardées en base64 dans Postgres | Info | Haute | Ouvert |
| SEC-020 | Une admin ajoutée peut supprimer le compte d'une autre admin | Info | Haute | Ouvert |

## 6. Détail des problèmes

### SEC-001 — Prise de compte avec une session volée
- **Gravité :** Haute · **Statut :** Corrigé et vérifié · CWE-620 (changement de mot de passe non vérifié) · OWASP A07
- **Où :** `PUT /api/auth/account` (`auth.controller.ts`, `account`).
- **Preuve :** sur `main`, `PUT /api/auth/account` avec `{ email: "pirate@…", password: "nouveau" }` et le seul cookie de session réussissait. Test `SEC-001` : échoue sur `main`, passe après correction.
- **Impact :** quiconque obtient une session (téléphone prêté, ordinateur partagé, cookie volé) change l'e-mail et le mot de passe et garde le compte pour toujours. Pour un compte admin, cela donne la validation des virements et le RIB affiché aux familles.
- **Correction :** l'API exige `currentPassword` quand on change le mot de passe ou l'e-mail d'un compte qui a déjà un mot de passe. Les essais ratés comptent dans le même blocage que la connexion (5 essais, 15 minutes). Le formulaire « Mon compte » affiche le champ « Mot de passe actuel » seulement dans ces deux cas (FR, AR, EN). Nom, téléphone et photo se changent toujours sans mot de passe.
- **Vérification :** tests `SEC-001` et `api.test.ts` ; capture navigateur du champ et du message d'erreur.

### SEC-002 — Les autres sessions restaient ouvertes après un changement de mot de passe
- **Gravité :** Moyenne · **Statut :** Corrigé et vérifié · CWE-613
- **Où :** `auth.service.ts`, `update`.
- **Impact :** changer son mot de passe ne chassait pas la personne qui avait volé la session. (Point 7 de l'audit du 2026-11-08.)
- **Correction :** un nouveau mot de passe supprime toutes les sessions du compte sauf celle qui fait le changement, et invalide l'ancien jeton de compte invité (`mn_users.token_hash`).
- **Vérification :** test `SEC-002` (une deuxième session est déconnectée, la session courante reste ouverte).

### SEC-003 — Accès propriétaire lié à l'e-mail
- **Gravité :** Moyenne · **Statut :** Corrigé et vérifié (partiel) · CWE-284
- **Où :** `session.ts` (`isOwnerEmail`), `PUT /api/auth/account`.
- **Impact :** si le propriétaire changeait son e-mail, n'importe quel compte pouvait ensuite prendre `elmehdikoraiban@gmail.com` et devenir propriétaire (donner l'accès admin, etc.). (Point 4 de l'audit du 2026-11-08.)
- **Correction :** l'e-mail du propriétaire est réservé : aucun autre compte ne peut le prendre, et le compte propriétaire ne peut pas le quitter (réponse « e-mail déjà pris »).
- **Reste :** sur une base neuve, le premier qui s'inscrit avec cet e-mail devient propriétaire (pas de vérification d'e-mail, voir SEC-013). En production le compte existe déjà, donc ce cas ne se produit pas.
- **Vérification :** test `SEC-003`.

### SEC-004 — Supprimer une liste faisait perdre du stock
- **Gravité :** Moyenne · **Statut :** Corrigé et vérifié · intégrité métier
- **Où :** `dossiers.service.ts`, `remove`.
- **Preuve :** stock 5, réservation de 1, suppression de la liste → le stock restait à 4 (test `SEC-004`).
- **Impact :** stock du catalogue qui fond sans vente ; en boucle (créer, réserver, supprimer), un compte pouvait vider le stock d'un produit pour tout le monde.
- **Correction :** les réservations encore « réservées » rendent leur stock quand la liste est supprimée.

### SEC-005 — Suppression d'un compte par l'admin
- **Gravité :** Moyenne · **Statut :** Corrigé et vérifié · CWE-404 / traçabilité financière
- **Où :** `admin.service.ts`, `deleteUser`.
- **Impact :** la vérification « argent en jeu » ne regardait que les cadeaux, pas la cagnotte. Supprimer un compte qui avait participé (ou dont la cagnotte avait reçu des virements) effaçait les participations payées et leurs reçus. Les réservations supprimées ne rendaient pas leur stock.
- **Correction :** la suppression est refusée s'il existe un cadeau **ou une participation** payé, en vérification, ou avec reçu, fait par la personne ou reçu sur ses listes ; le stock des réservations supprimées revient.
- **Vérification :** test `SEC-005` (stock rendu ; suppression refusée avec une participation à reçu).

### SEC-006 — Captures de virement recopiées dans la page admin
- **Gravité :** Moyenne · **Statut :** Corrigé et vérifié · CWE-400 (consommation de ressources)
- **Où :** `admin.service.ts` (`claims`), `admin.astro` / `AdminViews.tsx`.
- **Impact :** la liste des virements renvoyait le contenu complet de chaque capture (jusqu'à 300 lignes × 1,4 Mo). Une fonction Vercel ne peut pas répondre plus de 4,5 Mo : avec une quinzaine de reçus en attente, l'onglet Virements ne s'affiche plus, donc plus personne ne peut confirmer les paiements. N'importe quel proche connecté pouvait provoquer cela en envoyant des reçus lourds.
- **Correction :** la liste donne seulement l'adresse `/api/admin/receipts/<id>` ; cette nouvelle route est réservée aux admins et répond avec `Cache-Control: private, no-store` et `X-Content-Type-Options: nosniff`. L'interface n'a pas changé (l'image et le lien utilisent cette adresse ; le lien « ouvrir le reçu » marche maintenant aussi, les navigateurs bloquant l'ouverture directe d'une adresse `data:`).
- **Vérification :** tests `SEC-006` et `api.test.ts` (admin : 200 ; proche et visiteur : 403) ; navigateur : l'image du reçu se charge dans Admin → Virements.

### SEC-007 — Stock bloqué par un seul compte
- **Gravité :** Moyenne · **Statut :** Corrigé et vérifié · OWASP API6 (accès illimité à un flux métier)
- **Où :** `paiements.service.ts`, `claim`.
- **Impact :** le stock est commun à toutes les listes. Un compte pouvait créer sa propre liste avec tout le catalogue et tout réserver ; chaque réservation bloque le stock pendant le délai (48 h par défaut), renouvelable à volonté. Il était aussi possible de réserver un article dans une liste en mode cagnotte, ce qui mélangeait les deux modes de paiement.
- **Correction :** au plus **30 réservations en attente** (sans reçu) par compte, toutes listes confondues (réponse `limit`) ; les articles d'une cagnotte ne se réservent plus un par un. Les cadeaux en vérification ou payés ne comptent pas.
- **Vérification :** test `SEC-007` (30 acceptées, la 31ᵉ refusée ; réservation dans une cagnotte refusée).
- **Note :** plusieurs comptes peuvent toujours contourner la limite, d'où SEC-011.

### SEC-008 — Boutique non validée qui continue à vendre
- **Gravité :** Moyenne · **Statut :** Corrigé et vérifié · CWE-285 (autorisation incorrecte)
- **Où :** `catalogue.service.ts` (`preview`), `dossiers.service.ts` (`create`), `paiements.service.ts` (`claim`), `fournisseur.service.ts` (`owns`).
- **Impact :** quand l'admin remettait une boutique « en attente » ou « refusée », ses produits restaient proposés dans le quiz, réservables et payables, et la boutique pouvait toujours changer leur stock et leurs photos.
- **Correction :** un produit de boutique n'est proposé, ajouté à une liste ou réservable que si sa boutique est « active » ; seule une boutique active peut modifier ses produits.
- **Vérification :** test `SEC-008`.

### SEC-009 — En-têtes de sécurité
- **Gravité :** Basse · **Statut :** Corrigé · OWASP A05
- **Où :** `scripts/vercel-build.mjs` (route d'en-têtes appliquée à tout le site et à l'API).
- **Correction :** ajout de `Strict-Transport-Security: max-age=63072000; includeSubDomains` et d'une CSP prudente : `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'`. Elle ne touche pas aux scripts, donc ne peut pas casser les pages. `X-Frame-Options`, `nosniff`, `Referrer-Policy` et `Permissions-Policy` étaient déjà là.
- **Vérification :** `npm run build` puis lecture de `.vercel/output/config.json` (en-têtes présents). Vérifier en ligne après publication.

### SEC-010 — Dépendances
- **Gravité :** Moyenne · **Statut :** Partiellement corrigé
- **Avant :** 10 alertes (6 hautes, 4 moyennes). **Après `npm audit fix` (sans changement majeur) :** 6 alertes (3 hautes, 3 moyennes).
- **Corrigé :** `multer` 2.4.0 → 2.5.0 (DoS ; non utilisé par nos routes, aucun envoi multipart), `@nestjs/platform-express` 11.2.8 → 11.2.9, `postcss` (XSS / lecture de fichiers, outil de build), `next` (dépendance optionnelle de `@vercel/analytics`, jamais chargée par le site).
- **Restant :** `path-to-regexp` 6.1.0, `glob`, `minimatch` via `@astrojs/vercel` (`@vercel/routing-utils`, `@vercel/nft`). Ce sont des outils du **build**, pas du site en ligne. La seule correction proposée est un retour à une ancienne version majeure de `@astrojs/vercel` (`--force`), plus risqué que l'alerte : à refaire quand l'adaptateur publiera une version à jour.
- **Vérification :** `npm run typecheck` (0 erreur), `npm run build` (OK), tests (OK).

### SEC-011 — Pas de limitation de débit par adresse IP
- **Gravité :** Moyenne · **Statut :** Corrigé le 2026-11-09 par El Mehdi dans le pare-feu Vercel, sur ses consignes : règle « Limite connexion et codes », `POST` sur `^/api/(auth/(login|signup)|dossiers/[a-z2-9]{8}/unlock|contact)$`, 20 requêtes par 60 s par IP, `Deny`. 20 plutôt que 10 car beaucoup de téléphones au Maroc partagent une adresse IP. Vérifiée sur capture ; pas testée en ligne (site injoignable d'ici).
- **Impact :** création de comptes en masse (ce qui contourne SEC-007), essais de mots de passe sur beaucoup de comptes à la fois, essais du code à 6 chiffres sur beaucoup de listes, spam du formulaire Contact en changeant d'e-mail.
- **Recommandation :** règles de limitation de débit du pare-feu Vercel (gratuit sur le plan Hobby dans une certaine limite) : par exemple 10 requêtes/minute par IP sur `/api/auth/(login|signup)` et `/api/dossiers/*/unlock`, 3/minute sur `/api/contact`. **Je ne l'ai pas fait : c'est un changement de production qui demande ton accord.** Une limitation en mémoire dans le code serait peu fiable sur des fonctions serverless.

### SEC-012 — Blocages après erreurs
- **Gravité :** Basse · **Statut :** Ouvert
- **Impact :** connaître l'e-mail ou le téléphone de quelqu'un suffit pour bloquer sa connexion 15 minutes (5 essais) ; connaître le lien d'une liste suffit pour bloquer l'entrée de toute la famille 15 minutes (10 essais). C'est le prix de la protection contre la force brute (point 5 de l'audit du 2026-11-08).
- **Recommandation :** compter les essais par liste **et** par IP (avec SEC-011), ou ajouter une vérification anti-robot après quelques erreurs.

### SEC-013 — E-mail non vérifié, énumération de comptes
- **Gravité :** Basse · **Statut :** Ouvert
- **Impact :** on peut créer un compte avec l'e-mail d'une autre personne ; les messages « Cet e-mail a déjà un compte » et « bloqué » révèlent qu'un compte existe.
- **Recommandation :** e-mail de confirmation (nécessite un service d'envoi d'e-mails), et à terme une réinitialisation de mot de passe par e-mail (il n'y en a pas aujourd'hui).

### SEC-014 — Sessions sans expiration côté serveur
- **Gravité :** Basse · **Statut :** Ouvert
- **Recommandation :** durée maximale côté serveur (par exemple 1 an, ou 90 jours d'inactivité), et un bouton « Me déconnecter partout ». À décider avec toi, car cela déconnecte des familles.

### SEC-015 — Aperçus Vercel et vraie base
- **Gravité :** Moyenne · **Confiance :** Haute · **Statut :** Corrigé et vérifié (dans le code)
- **Constat (confirmé par une capture d'El Mehdi le 2026-11-09) :** toutes les variables de base des deux connexions Neon (`neon-carmine-ribbon` et `neon-claret-mountain`, préfixe `NEXT_PUBLIC_SITE_`) sont réglées sur « Production and Preview ». Tout aperçu d'une autre branche que `claude/**` lisait et écrivait dans la vraie base. Le tableau de bord Vercel ne permet pas de modifier les environnements d'une connexion Neon existante (la fenêtre ne propose que d'en ajouter une).
- **Correction :** `apps/api/src/common/db.ts` : quand `VERCEL_ENV = preview`, l'API refuse les variables de production et n'utilise que `PREVIEW_DATABASE_URL` (une branche Neon dédiée, à créer si un jour on veut des aperçus qui marchent). La production ne change pas.
- **Vérification :** `apps/api/test/db.test.ts` (3 tests).
- **À faire plus tard :** supprimer la connexion `neon-claret-mountain` (préfixe `NEXT_PUBLIC_SITE_`, ancien site) et la variable `ADMIN_PASSWORD`, que le code ne lit plus.

### SEC-016 — Photo changée après validation
- **Gravité :** Basse · **Statut :** Ouvert · Une boutique validée peut remplacer la photo d'un produit déjà en ligne. Recommandation : repasser le produit en « à valider » quand sa photo principale change, si tu veux modérer les images.

### SEC-017 — Auto-parrainage
- **Gravité :** Basse · **Statut :** Ouvert · Le code empêche un affilié de se parrainer lui-même, mais pas avec un second compte. Les versements étant manuels, vérifier les listes avant de payer une commission.

### SEC-018 — CSP sans `script-src` · Info
Astro ajoute des scripts en ligne ; une CSP `script-src` demande des empreintes ou des nonces. À faire dans un second temps, en mode « Report-Only » d'abord.

### SEC-019 — Images en base64 dans Postgres · Info
Reçus, photos de produits et avatars sont des textes base64 dans la base : base qui grossit vite (offre Neon gratuite limitée), sauvegardes lourdes. Piste : Vercel Blob en accès privé pour les reçus. Les formats sont bien limités à JPEG/PNG/WebP et servis avec le bon type.

### SEC-020 — Une admin peut supprimer une autre admin · Info
Seul le propriétaire est protégé. Si d'autres admins sont ajoutées, envisager de réserver la suppression d'un compte admin au propriétaire.

## 7. Changements faits

| Problème | Fichiers | Changement | Accord nécessaire ? |
|---|---|---|---|
| SEC-001, SEC-002, SEC-003 | `apps/api/src/services/auth/auth.controller.ts`, `auth.service.ts`, `packages/shared/src/schemas.ts`, `apps/web/src/components/AccountForms.tsx`, `apps/web/src/lib/i18n/v2.ts` | Mot de passe actuel exigé, autres sessions fermées, e-mail propriétaire réservé, champ « Mot de passe actuel » (FR/AR/EN) | Non (fusion par toi) |
| SEC-004 | `apps/api/src/services/dossiers/dossiers.service.ts` | Stock rendu à la suppression d'une liste | Non |
| SEC-005, SEC-006 | `apps/api/src/services/admin/admin.service.ts`, `admin.controller.ts`, `apps/api/src/common/http.ts` | Cagnotte prise en compte, stock rendu, route `/api/admin/receipts/:id` privée | Non |
| SEC-007 | `apps/api/src/services/paiements/paiements.service.ts` | 30 réservations en attente max par compte, pas de réservation dans une cagnotte | Non |
| SEC-008 | `catalogue.service.ts`, `fournisseur.service.ts`, `dossiers.service.ts`, `paiements.service.ts` | Produits de boutique seulement si la boutique est active | Non |
| SEC-009 | `scripts/vercel-build.mjs` | HSTS + CSP prudente | Non |
| SEC-010 | `package-lock.json` | `npm audit fix` (versions compatibles) | Non |
| Tests | `apps/api/test/security.test.ts` (nouveau), `apps/api/test/api.test.ts` | 9 tests de non-régression ; test existant adapté au reçu servi par adresse | Non |
| SEC-011 | Pare-feu Vercel | Règle de limitation posée par El Mehdi | Oui (donné le 2026-11-09) |
| SEC-015 | `apps/api/src/common/db.ts`, `apps/api/test/db.test.ts` | Aperçus coupés de la vraie base | Non |

Aucune migration de base n'est nécessaire.

## 8. Vérifications et non-régression

| Test | Commande | Résultat |
|---|---|---|
| Nouveaux tests de sécurité **sur `main` (avant)** | `npx vitest run test/security.test.ts` | **8 échecs / 9** (les failles sont bien reproduites) |
| Nouveaux tests de sécurité (après) | idem | 9/9 réussis |
| Tous les tests API (parcours complet + sécurité + choix de la base) | `cd apps/api && LOCAL_DATABASE_URL=… npx vitest run` | 26/26 réussis |
| Tests partagés (quiz, occasions) | `cd packages/shared && npx vitest run` | 22/22 réussis |
| Contrôle des types (API, site, partagé) | `npm run typecheck` | 0 erreur |
| Build complet Vercel (en local) | `npm run build` | OK, en-têtes présents dans `config.json` |
| Navigateur : « Mon compte » | Playwright + Chromium | Champ « Mot de passe actuel » visible seulement quand il faut, message d'erreur correct, aucune erreur JS |
| Navigateur : Admin → Virements | Playwright + Chromium | Le reçu s'affiche via `/api/admin/receipts/<id>` ; page de 111 Ko au lieu d'embarquer les captures |
| `npm audit` | `npm audit` | 10 → 6 alertes (restantes : outils de build) |
| Secrets dans l'historique git | `git grep` sur l'historique | Aucun trouvé |

## 9. Risques restants et limites

- La règle du pare-feu (SEC-011) n'a pas été testée en ligne depuis mon environnement.
- Le site en ligne, ses en-têtes réels et la base Neon n'ont pas été testés.
- Après publication, les sessions existantes restent valables (aucune déconnexion forcée).
- Changement visible : la personne qui veut changer son mot de passe ou son e-mail doit taper son mot de passe actuel ; au-delà de 30 réservations en attente, un proche voit le message d’erreur générique du site.

## 10. Plan d'action

**Tout de suite (0-7 jours)**
1. Relire et fusionner la PR, puis « publie ».
2. Fait : règle du pare-feu (SEC-011) et protection des aperçus dans le code (SEC-015).
3. Supprimer la connexion `neon-claret-mountain` et `ADMIN_PASSWORD` (inutilisées).

**Bientôt (8-30 jours)**
4. Vérification de l'e-mail et mot de passe oublié par e-mail (SEC-013).
5. Durée maximale des sessions + « Me déconnecter partout » (SEC-014).
6. Blocage par IP pour le code des listes (SEC-012).

**Plus tard (31-90 jours)**
7. CSP complète avec `script-src` (SEC-018), d'abord en « Report-Only ».
8. Reçus et photos dans un stockage privé (SEC-019).
9. Mettre à jour `@astrojs/vercel` dès qu'une version corrige `path-to-regexp` (SEC-010).

## 11. Annexes

- Points de l'audit du 2026-11-08 repris ici : 2 et 3 (stock, corrigés : SEC-004, SEC-005), 4 (propriétaire, corrigé : SEC-003), 5 (blocage de liste, SEC-012 ouvert), 7 (sessions, corrigé : SEC-002). Le point 1 (annulation après reçu) était déjà corrigé dans `main`. Le point 6 (`refillIfEmpty` remet des articles retirés) est fonctionnel, pas de sécurité, et reste ouvert.
- Contrôles déjà solides, vérifiés : SQL paramétré partout ; scrypt avec sel ; comparaison en temps constant ; jetons de session aléatoires et hachés ; cookies `HttpOnly`, `SameSite=Lax`, `Secure` en production ; `checkOrigin` d'Astro contre le CSRF des formulaires ; API en JSON seulement (pas de formulaire cross-site possible) ; validation zod de chaque entrée ; filtres `owner_id`/`user_id` contre les accès aux données d'autrui ; références de virement et montants visibles seulement par la personne qui paie ; `_access_secret` jamais renvoyé par `/api/catalogue/settings` ; redirection `?retour=` filtrée ; pas de `x-powered-by`.

## Avertissement

Cet audit reflète le code, les accès et les preuves disponibles le 2026-11-09. Il ne garantit pas l'absence de toute faille et ne vaut pas certification ou conformité à une norme.
