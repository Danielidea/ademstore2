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

### 1.2 Créer un fichier `railway.json` à la racine

Le fichier `railway.json` est déjà créé à la racine du projet pour configurer le déploiement.

### 1.3 Commiter et pousser sur GitHub

```powershell
git add .
git commit -m "Add Railway deployment configuration"
git push origin main
```

## Étape 2: Déployer sur Railway

### Option A: Via l'interface web Railway

1. Connectez-vous sur https://railway.app/
2. Cliquez sur "New Project"
3. Sélectionnez "Deploy from GitHub repo"
4. Choisissez le repository `Danielidea/ademstore2`
5. Railway détectera automatiquement les services

### Option B: Via CLI Railway

```powershell
# Installer Railway CLI
npm install -g @railway/cli

# Se connecter
railway login

# Initialiser le projet
railway init

# Ajouter les services
railway add --service postgresql
railway add --service backend
railway add --service frontend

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

## Étape 4: Configurer les commandes de build et start

### Backend Service

- **Build Command**: `cd backend && pip install -r requirements.txt`
- **Start Command**: `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### Frontend Service

- **Build Command**: `cd frontend && npm install && npm run build`
- **Start Command**: `cd frontend && npm run preview`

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
