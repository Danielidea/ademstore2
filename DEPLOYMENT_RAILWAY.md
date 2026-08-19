# Déployment sur Railway

Ce guide explique comment déployer AdemStore sur Railway.

## Prérequis

- Compte Railway (https://railway.app/)
- Git et GitHub configurés
- CLI Railway installée (optionnel)

## Étape 1: Préparer le code pour Railway

### 1.1 Ajouter PostgreSQL au backend

Modifier `backend/requirements.txt` et ajouter:
```
psycopg2-binary>=2.9.0
```

### 1.2 Configurer les fichiers `railway.json` par service

Pour éviter que Nixpacks n'échoue à la racine du projet (faute de fichiers de langage détectables), les configurations de build ont été séparées et placées directement dans les sous-dossiers :
- `backend/railway.json` pour l'API Python
- `frontend/railway.json` pour l'application React/Vite

### 1.3 Commiter et pousser sur GitHub

```powershell
git add .
git commit -m "Configure separate Railway services for backend and frontend"
git push origin main
```

## Étape 2: Déployer sur Railway

### Option A: Via l'interface web Railway (Recommandé)

1. Connectez-vous sur https://railway.app/
2. Cliquez sur "New Project"
3. Sélectionnez "Deploy from GitHub repo"
4. Choisissez votre repository (ex: `Danielidea/ademstore2`)
5. Railway créera un premier service.
6. **Configurer le service Backend :**
   - Renommez le service en `backend` (ou `ademstore-backend`).
   - Allez dans l'onglet **Settings** du service.
   - Sous la section **General**, configurez le **Root Directory** à `/backend`.
   - Railway détectera automatiquement `backend/railway.json` et configurera le build Nixpacks pour Python.
7. **Ajouter et configurer le service Frontend :**
   - Sur l'interface du projet, cliquez sur **+ New** → **Github Repo** pour ajouter un second service lié au même dépôt.
   - Renommez ce nouveau service en `frontend` (ou `ademstore-frontend`).
   - Allez dans l'onglet **Settings** de ce service.
   - Sous la section **General**, configurez le **Root Directory** à `/frontend`.
   - Railway détectera automatiquement `frontend/railway.json` et configurera le build Nixpacks pour Node.js.

### Option B: Via CLI Railway

```powershell
# Installer Railway CLI
npm install -g @railway/cli

# Se connecter
railway login

# Initialiser le projet
railway init

# Ajouter la base de données PostgreSQL
railway add --service postgresql

# Ajouter le service backend
railway add --service backend
railway environment edit --service-config backend source.rootDirectory /backend

# Ajouter le service frontend
railway add --service frontend
railway environment edit --service-config frontend source.rootDirectory /frontend

# Déployer
railway up
```

## Étape 3: Configurer les variables d'environnement

### Backend Variables

Dans Railway, configurez ces variables pour le service backend:

- `DATABASE_URL`: (automatiquement liée à PostgreSQL)
- `CORS_ORIGINS`: `https://<votre-frontend-url>.railway.app`
- `JWT_SECRET_KEY`: (générer une clé secrète forte)
- `JWT_ALGORITHM`: `HS256`
- `ACCESS_TOKEN_EXPIRE_MINUTES`: `60`
- `DEBUG`: `false`

### Frontend Variables

Configurez ces variables pour le service frontend:

- `VITE_API_URL`: `https://<votre-backend-url>.railway.app`

## Étape 4: Commandes de build et start (Gérées automatiquement)

Grâce aux fichiers `railway.json` locaux, Railway configure automatiquement ces commandes dans le contexte approprié pour chaque service :

### Backend Service (`/backend`)
- **Build Command** : `pip install -r requirements.txt`
- **Start Command** : `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### Frontend Service (`/frontend`)
- **Build Command** : `npm run build`
- **Start Command** : `npm run preview -- --port $PORT --host 0.0.0.0`

## Étape 5: Exécuter les migrations de base de données

Une fois le backend déployé, exécutez les migrations:

```powershell
# Via Railway CLI
railway run "cd backend && alembic upgrade head"
```

Ou via l'interface Railway:
1. Allez dans le service backend
2. Cliquez sur "Console"
3. Exécutez: `cd backend && alembic upgrade head`

## Étape 6: Créer l'administrateur

```powershell
# Via Railway CLI
railway run "cd backend && python scripts/create_admin.py"
```

Ou via l'interface Railway:
1. Allez dans le service backend
2. Cliquez sur "Console"
3. Exécutez: `cd backend && python scripts/create_admin.py`

## Étape 7: Accéder à l'application

Une fois déployé, Railway vous fournira des URLs pour:
- Backend: `https://<backend-id>.railway.app`
- Frontend: `https://<frontend-id>.railway.app`

## Dépannage

### Problèmes de base de données

Si vous avez des problèmes de connexion, vérifiez que:
- La variable `DATABASE_URL` est correctement configurée
- Les migrations ont été exécutées
- Le service PostgreSQL est en cours d'exécution

### Problèmes de CORS

Vérifiez que `CORS_ORIGINS` contient l'URL exacte de votre frontend Railway.

### Logs

Consultez les logs dans l'interface Railway ou via CLI:
```powershell
railway logs
```
