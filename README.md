# Mariama

Mariama est une assistante IA vocale bilingue **wolof / français**, pensée pour les utilisateurs sénégalais, ouest-africains et francophones.

Elle propose :

- une inscription email + mot de passe et / ou Google Auth,
- un chat conversationnel avec une IA (mock par défaut, OpenAI optionnel),
- la synthèse vocale wolof via Hugging Face Inference API,
- un historique de conversations et des préférences utilisateur,
- une interface mobile-first,
- une base PostgreSQL avec Prisma,
- une protection des routes via NextAuth + middleware.

---

## Stack

- [Next.js 14 (App Router)](https://nextjs.org/) + TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- [Auth.js / NextAuth](https://next-auth.js.org/) (Google + Credentials)
- [Prisma ORM](https://www.prisma.io/) + PostgreSQL
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) pour le hash des mots de passe
- [Zod](https://zod.dev/) + [react-hook-form](https://react-hook-form.com/)
- [Hugging Face Inference API](https://huggingface.co/) pour le TTS wolof
- [Vitest](https://vitest.dev/) pour les tests
- Docker Compose pour PostgreSQL en local

---

## Pré-requis

- Node.js 18.18+ (ou 20+)
- Docker et Docker Compose
- Un compte Hugging Face avec un token (optionnel, sinon TTS désactivé)
- Un compte Google Cloud si tu veux l'auth Google (optionnel)
- Une clé OpenAI si tu veux remplacer le mode mock (optionnel)

---

## Installation

```bash
git clone <repo>
cd mariamaAi
npm install
cp .env.example .env
```

Puis remplis les variables d'environnement décrites plus bas.

---

## Variables d'environnement

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL (auto avec Docker Compose). |
| `AUTH_SECRET` / `NEXTAUTH_SECRET` | Secret pour signer les JWT. Génère avec `openssl rand -base64 32`. |
| `AUTH_URL` / `NEXTAUTH_URL` | URL publique de l'app (ex : `http://localhost:3000`). |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Identifiants Google OAuth (laisse vide pour désactiver). |
| `HF_API_TOKEN` | Token Hugging Face (laisse vide pour désactiver le TTS). |
| `HF_TTS_MODEL` | Modèle TTS, par défaut `galsenai/xTTS-v2-wolof`. |
| `AI_PROVIDER` | `mock` (défaut), `openai` ou `huggingface`. |
| `OPENAI_API_KEY` | Requise si `AI_PROVIDER=openai`. |
| `OPENAI_MODEL` | Modèle OpenAI (défaut `gpt-4o-mini`). |
| `HF_LLM_MODEL` | Modèle LLM via HF router si `AI_PROVIDER=huggingface` (défaut `Qwen/Qwen2.5-7B-Instruct`). |
| `NEXT_PUBLIC_APP_NAME` | Nom affiché dans l'UI. |

Aucun secret ne doit être committé. `.env` est ignoré par git.

---

## Démarrer la base PostgreSQL

```bash
docker compose up -d
```

Cela démarre PostgreSQL 16 sur `localhost:5432` avec :

- DB : `mariama_db`
- user : `mariama`
- password : `mariama_password`

Pour arrêter : `docker compose down`.

---

## Initialiser Prisma

```bash
npx prisma generate
npx prisma migrate dev --name init
# (optionnel) npm run prisma:seed   # crée un user demo : demo@mariama.app / demo1234
```

---

## Lancer l'app en dev

```bash
npm run dev
```

L'application est disponible sur [http://localhost:3000](http://localhost:3000).

Routes principales :

- `/` — accueil
- `/register` — inscription
- `/login` — connexion
- `/chat` — chat avec Mariama (protégé)
- `/dashboard` — tableau de bord (protégé)
- `/settings` — préférences utilisateur (protégé)
- `/api/health` — état de l'app et des intégrations

---

## Configurer Google OAuth (optionnel)

1. Sur [Google Cloud Console](https://console.cloud.google.com/), crée un projet.
2. Active l'API _OAuth consent screen_, puis crée un identifiant **OAuth Client ID** de type _Web application_.
3. Dans _Authorized redirect URIs_, ajoute :
   - `http://localhost:3000/api/auth/callback/google`
   - (Plus tard, ajoute aussi l'URL de production : `https://<ton-domaine>/api/auth/callback/google`)
4. Copie `Client ID` et `Client Secret` dans ton `.env` :

```
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
```

5. Redémarre `npm run dev`. Le bouton "Continuer avec Google" devient actif sur `/login`.

---

## Configurer Hugging Face TTS (optionnel)

1. Crée un compte [huggingface.co](https://huggingface.co/).
2. Génère un token d'accès dans _Settings → Access Tokens_ (rôle `read` suffit).
3. Ajoute-le dans `.env` :

```
HF_API_TOKEN="hf_..."
HF_TTS_MODEL="galsenai/xTTS-v2-wolof"
```

4. Sans token, le bouton "Écouter" affiche une erreur explicite — l'app reste fonctionnelle.

---

## Tester l'app

### Tests unitaires

```bash
npm run test
```

Ils couvrent : hash + verify password, validateurs Zod, parsing fallback Mariama.

### Test manuel

1. `docker compose up -d`
2. `npx prisma migrate dev --name init`
3. `npm run dev`
4. Ouvre [http://localhost:3000](http://localhost:3000).
5. Clique sur _Commencer_, crée un compte.
6. Tu es redirigé vers `/chat`. Envoie « Salaam » → Mariama répond en wolof.
7. Clique sur _Écouter_ : si `HF_API_TOKEN` est configuré, l'audio se génère.
8. Va dans `/settings`, change la langue préférée et le mode de réponse.
9. Va dans `/dashboard` pour voir tes conversations.
10. Déconnexion via la barre du haut, puis re-login avec email/password ou Google.

---

## Déploiement Vercel

1. Pousse le repo sur GitHub.
2. Crée un projet Vercel et lie-le au repo.
3. Configure une base PostgreSQL (Vercel Postgres, Neon, Supabase, etc.).
4. Dans Vercel _Project Settings → Environment Variables_, copie toutes les variables de `.env.example` :
   - `DATABASE_URL` (pointant vers ta DB de prod)
   - `AUTH_SECRET`, `NEXTAUTH_SECRET`
   - `AUTH_URL` / `NEXTAUTH_URL` = ton URL Vercel (ex : `https://mariama.vercel.app`)
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (et ajoute la redirect URI prod côté Google)
   - `HF_API_TOKEN` / `HF_TTS_MODEL`
   - `AI_PROVIDER`, `OPENAI_API_KEY`, etc.
5. Avant le premier déploiement, pousse les migrations Prisma sur la DB de prod :
   ```bash
   DATABASE_URL="<url-prod>" npx prisma migrate deploy
   ```
6. Déploie. Vercel exécute automatiquement `prisma generate` (déclaré dans `postinstall`).

---

## Limites du MVP

- Aucune file d'attente / cache long pour le TTS : chaque clic refait un appel Hugging Face.
- Pas de streaming des réponses IA (réponse complète renvoyée en une fois).
- Mode mock par défaut : sans `OPENAI_API_KEY`, Mariama suit des heuristiques simples.
- Le rate-limiter est en mémoire (par instance) — à remplacer par Redis pour la prod multi-instances.
- Pas de Web Speech / reconnaissance vocale entrante (seulement TTS sortant).
- Pas de modération avancée — uniquement détection de patterns sensibles + filtre côté prompt.
- Pas de tests E2E ni d'authent flow complet en CI.

---

## Pistes d'amélioration

- Streaming SSE des réponses IA pour une expérience plus fluide.
- Reconnaissance vocale (mic + STT wolof) côté client.
- Cache audio durable (S3 / Vercel Blob) avec déduplication par hash.
- Conversations multiples et navigation par historique côté UI.
- Système de partage / export des échanges.
- Internationalisation (i18n) du UI texte (FR / WO / EN).
- Limitation par utilisateur côté Redis + alerting sur abus.
- Tests E2E avec Playwright + tests d'intégration Prisma sur DB éphémère.

---

## Commandes utiles

```bash
npm install
docker compose up -d
npx prisma generate
npx prisma migrate dev --name init
npm run dev
npm run test
npm run typecheck
npm run build
```
