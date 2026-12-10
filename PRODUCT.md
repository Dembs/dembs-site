# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Des créateurs et des débutants qui veulent créer avec l'IA : monter leurs vidéos par Claude Code (Motion Stack) ou créer leur première app et la publier (le guide). Ils arrivent par TikTok (lien en bio, sur téléphone), par YouTube et par Google, où une part lit plus en détail sur ordinateur. Ils veulent savoir vite ce qu'ils vont savoir faire, combien ça coûte et si c'est pour eux.

Second public : les membres qui ont acheté. Ils reviennent sur `/cours/` pour suivre leurs leçons.

## Product Purpose

dembs.fr est le site de Demba (Dembs). C'est là qu'il vend ses formations et qu'on les suit. Le message d'abord : « j'apprends à créer avec l'IA ». Les formations sont au centre, et ses apps servent de preuve de ce qu'il sait faire.

Le site réussit quand un visiteur comprend une formation, l'achète sans quitter le site (paiement Stripe) et la retrouve dans son espace membre.

## Positioning

Demba enseigne ce qu'il fait lui-même en public. Ses apps sont sur les stores, ses vidéos sont montées par son propre kit, et chaque formation montre son vrai processus : des épisodes refaits de A à Z, son kit, ses prompts. La seule spécialité est de faire faire le travail par l'IA (Claude Code, Codex), sans logiciel de montage ni code écrit à la main.

## Operating Context

- **Ventes.** Paiement par liens Stripe (compte Dembs), puis retour sur le site. Le Worker Cloudflare `dembs-livraison` vérifie chaque paiement.
- **Accès.** Le guide PDF arrive par mail et reste sur `/merci/`. Les formations se suivent dans `/cours/` : connexion par un lien envoyé par mail, vidéos Bunny Stream protégées.
- **Communauté.** Dembs Lab, gratuit, reste sur Klubizz et le site y renvoie.
- **Hébergement.** Site statique sur GitHub Pages, sans build. Le dépôt est public : aucun contenu payant n'y entre.

## Capabilities and Constraints

**Produits en vente**
- Le guide PDF « Crée ton app avec l'IA, de l'idée aux stores » : 10 €, 33 pages, avec le guide de publication en bonus.
- Motion Stack : 29 €.
- Motion Stack + 3D : 49 €.
- Ajout 3D : 25 €, seulement pour qui a déjà Motion Stack.

**Gratuit**
- Le guide de publication, sur ressources.dembs.fr/guide.
- Dembs Lab.

**Pages à garder**
- `/cours/` (espace membre), `/merci/`, `/guide-app/`, `/liens/` (lien en bio).
- `/cgv.html` et `/mentions-legales.html`.

**Sections à garder dans la refonte**
- Dembs Lab, les applications, le matériel (liens affiliés) et les ressources.
- Les « Accompagnements » sont retirés.

**Contraintes**
- Polices hébergées sur le site, aucune requête à Google Fonts.
- Mesure d'audience Umami sans cookie, avec les événements `data-umami-event` sur les achats.
- Le test `tests/liens.test.mjs` vérifie la page `/liens/`.

## Brand Commitments

- **Nom et marque.** « dembs. » en minuscules avec le point, le symbole `assets/symbole-dembs.svg`, et des pages qui signent « Demba, dembs.fr ».
- **Voix.** Le tutoiement, en français, des phrases courtes et concrètes, et des chiffres plutôt que des superlatifs.
- **Prix.** Pas de faux prix barrés ni de fausse urgence.
- **Kuts.** C'est l'avatar pixel de Demba (`assets/img/kuts-pixel.png`).

## Evidence on Hand

**Preuves**
- 2 apps sur les stores, StreetPark et Civi (icônes dans `assets/icons/`).
- Les pages du guide en aperçu (`assets/img/guide-app/`).
- Les vignettes Motion Stack (`assets/img/ms-*.webp`).
- La vidéo promo du Lab (`E:/MotionStack_tournage/lab/promo/`).
- Les photos de Demba (`assets/img/demba.*`).

**Ce qui n'existe pas encore**
- Aucun avis client, ni pour Motion Stack (personne ne l'a encore acheté) ni pour le guide. Il ne faut pas en inventer.

## Product Principles

1. **Montrer le vrai travail.** Des captures, des extraits et de vraies vidéos plutôt que des promesses.
2. **Acheter en trois gestes.** Comprendre, payer, ouvrir : sans compte à créer avant de payer ni mot de passe.
3. **Un visiteur de TikTok sur téléphone décide en quelques secondes.** Le haut de chaque page dit quoi, pour qui et combien.
4. **Le gratuit mène au payant sans le cacher.** Lab et ressources gratuites d'abord accessibles, formations clairement payantes.
5. **Rien de payant ne fuit.** Les contenus de formation ne vivent que derrière le Worker.
