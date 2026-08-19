# Guide de déploiement sur Render

Ce guide explique comment déployer AdemStore sur Render.

## Prérequis

- Compte Render (https://render.com/)
- Git et GitHub configurés
- Carte bancaire (pour vérification uniquement, le plan free est disponible)

## Étape 1: Préparer le code pour Render

### 1.1 Vérifier les dépendances

Le fichier `backend/requirements.txt` doit contenir:
```
psycopg2-binary>=2.9.0
```

Déjà présent dans votre fichier.

### 1.2 Configurer render.yaml

Le fichier `render.yaml` à la racine du projet configure:
- Base de données PostgreSQL
- Service Backend FastAPI
- Service Frontend React/Vite

### 1.3 Commiter et pousser sur GitHub

```powershell
git add .
git commit -m "Add Render deployment configuration"
git push origin main
```

## Étape 2: Déployer sur Render

### Option A: Via l'interface web Render (Recommandé)

1. Connectez-vous sur https://dashboard.render.com/
2. Cliquez sur "New +" → "Blueprint"
3. Connectez votre compte GitHub si ce n'est pas déjà fait
4. Sélectionnez votre repository (ex: `Danielidea/ademstore2`)
5. Render détectera automatiquement le fichier `render.yaml`
6. Cliquez sur "Apply" pour créer les services
7. Attendez que le déploiement se termine

### Option B: Via l'interface web Render (Manuel)

#### 2.1 Créer la base de données PostgreSQL

1. Cliquez sur "New +" → "PostgreSQL"
2. Nom: `ademstore-db`
3. Database: `ademstore`
4. User: `ademstore`
5. Region: Oregon (ou la plus proche de vous)
6. Plan: Free
7. Cliquez sur "Create Database"

#### 2.2 Créer le service Backend

1. Cliquez on "New +" → "Web Service"
2. Connectez votre repository GitHub
3. Configurez:
   - **Name:** `ademstore-backend`
   - **Region:** Oregon (même que la DB)
   - **Branch:** main
   - **Root Directory:** `backend`
   - **Runtime:** Python
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Cliquez sur "Advanced" → "Add Environment Variable":
   - `DATABASE_URL`: (sélectionnez depuis la DB ademstore-db)
   - `CORS_ORIGINS`: `https://ademstore-frontend.onrender.com`
   - `JWT_SECRET_KEY`: (générez une clé secrète forte)
   - `JWT_ALGORITHM`: `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: `60`
   - `DEBUG`: `false`
5. Cliquez sur "Create Web Service"

#### 2.3 Créer le service Frontend

1. Cliquez on "New +" → "Web Service"
2. Connectez votre repository GitHub
3. Configurez:
   - **Name:** `ademstore-frontend`
   - **Region:** Oregon (même que les autres services)
   - **Branch:** main
   - **Root Directory:** `frontend`
   - **Runtime:** Node
   - **Build Command:** `npm run build`
   - **Start Command:** `npm run preview -- --port $PORT --host 0.0.0.0`
4. Cliquez sur "Advanced" → "Add Environment Variable":
   - `VITE_API_URL`: (URL de votre backend, ex: `https://ademstore-backend.onrender.com`)
5. Cliquez sur "Create Web Service"

## Étape 3: Exécuter les migrations de base de données

Une fois le backend déployé, vous devez exécuter les migrations:

### Option A: Via Render Shell

1. Allez dans le service backend sur Render
2. Cliquez on "Shell" en haut à droite
3. Exécutez:
```bash
alembic upgrade head
```

### Option B: Via Render CLI

```powershell
# Installer Render CLI
npm install -g @renderinc/cli

# Se connecter
render login

# Ouvrir un shell dans le backend
render shell ademstore-backend

# Exécuter les migrations
alembic upgrade head
```

## Étape 4: Créer l'administrateur

Via le Render Shell du backend:

```bash
python scripts/create_admin.py
```

Suivez les instructions pour créer l'utilisateur administrateur.

## Étape 5: Mettre à jour CORS

Une fois le frontend déployé, vous aurez une URL comme:
`https://ademstore-frontend.onrender.com`

1. Allez dans le service backend sur Render
2. Cliquez on "Environment"
3. Modifiez `CORS_ORIGINS` avec l'URL exacte du frontend
4. Cliquez on "Save Changes"
5. Le backend redémarrera automatiquement

## Étape 6: Accéder à l'application

Une fois déployé, Render vous fournira des URLs pour:
- Backend: `https://ademstore-backend.onrender.com`
- Frontend: `https://ademstore-frontend.onrender.com`
- API Docs: `https://ademstore-backend.onrender.com/docs`

## Étape 7: Configurer un domaine personnalisé (Optionnel)

### 7.1 Pour le Frontend

1. Allez dans le service frontend sur Render
2. Cliquez on "Custom Domains"
3. Cliquez on "Add Custom Domain"
4. Entrez votre domaine (ex: `ademstore.com`)
5. Configurez les DNS selon les instructions Render:
   - **Type:** CNAME
   - **Name:** `@` ou `www`
   - **Value:** `ademstore-frontend.onrender.com`

### 7.2 Pour le Backend

1. Allez dans le service backend sur Render
2. Cliquez on "Custom Domains"
3. Cliquez on "Add Custom Domain"
4. Entrez votre sous-domaine (ex: `api.ademstore.com`)
5. Configurez les DNS:
   - **Type:** CNAME
   - **Name:** `api`
   - **Value:** `ademstore-backend.onrender.com`

### 7.3 Mettre à jour CORS

Après avoir configuré les domaines personnalisés, mettez à jour `CORS_ORIGINS` dans le backend avec votre nouveau domaine.

## Maintenance

### Voir les logs

1. Allez dans le service sur Render
2. Cliquez on "Logs"
3. Vous pouvez filtrer par date et chercher des erreurs

### Redémarrer un service

1. Allez dans le service sur Render
2. Cliquez on "Manual Deploy" → "Deploy latest commit"

### Mettre à jour l'application

```powershell
git add .
git commit -m "Update application"
git push origin main
```

Render déploiera automatiquement la nouvelle version.

### Sauvegarder la base de données

Render effectue des sauvegardes automatiques quotidiennes pour les bases PostgreSQL. Vous pouvez aussi:

1. Allez dans la base de données sur Render
2. Cliquez on "Backups"
3. Téléchargez une sauvegarde manuelle

## Limitations du plan Free Render

- **512 MB RAM** par service
- **750 heures** de runtime par mois
- **Spin-up time:** Les services free peuvent mettre ~30 secondes à démarrer après inactivité
- **Timeout:** Les requêtes timeout après 90 secondes
- **Pas de domaine personnalisé SSL** sur le plan free (nécessite plan payant)

## Dépannage

### Le service ne démarre pas

- Vérifiez les logs dans l'interface Render
- Vérifiez que les variables d'environnement sont correctes
- Vérifiez que la commande de start est correcte

### Erreur de connexion à la base de données

- Vérifiez que `DATABASE_URL` est correctement liée à la base de données
- Vérifiez que la base de données est en cours d'exécution
- Vérifiez que les migrations ont été exécutées

### Erreurs CORS

- Vérifiez que `CORS_ORIGINS` contient l'URL exacte du frontend
- Redémarrez le backend après modification
- Vérifiez les logs du backend pour voir les erreurs CORS

### Le frontend ne se connecte pas au backend

- Vérifiez que `VITE_API_URL` est correct
- Vérifiez que le backend est accessible via son URL
- Vérifiez les logs du navigateur (F12) pour les erreurs réseau

### Timeout sur le plan free

- Les services free peuvent mettre du temps à démarrer après inactivité
- C'est normal, attendez ~30 secondes et réessayez
- Pour éviter cela, envisagez de passer au plan payant

## Sécurité

### Changer le JWT_SECRET_KEY

1. Allez dans le service backend
2. Cliquez on "Environment"
3. Supprimez l'ancienne `JWT_SECRET_KEY`
4. Ajoutez une nouvelle valeur générée
5. Redémarrez le service

### Utiliser des secrets forts

Générez des secrets forts avec:
```powershell
# Générer un JWT secret
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

## Alternatives

Si Render ne convient pas:
- **Railway:** Plus simple, mais nécessite carte bancaire
- **Fly.io:** Docker natif, bon pour les apps conteneurisées
- **Oracle Cloud Free Tier:** Gratuit mais plus complexe
- **Vercel + Supabase:** Bon pour frontend + backend séparés
