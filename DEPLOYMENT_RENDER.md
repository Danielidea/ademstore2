# Guide de déploiement sur Render

Ce guide explique comment déployer AdemStore sur Render gratuitement.

## Prérequis

- Compte GitHub avec votre projet AdemStore
- Compte Render (gratuit sur [render.com](https://render.com))
- Code poussé sur GitHub

---

## Étape 1: Préparer le code pour Render

### 1.1 Ajouter PostgreSQL au backend

Modifier `backend/requirements.txt` et ajouter:
```
psycopg2-binary>=2.9.0
```

### 1.2 Créer un fichier `render.yaml` à la racine

Créer le fichier `render.yaml` à la racine du projet:

```yaml
services:
  # Service PostgreSQL
  - type: pserv
    name: ademstore-db
    databaseName: ademstore
    user: ademstore_user
    
  # Service Backend FastAPI
  - type: web
    name: ademstore-backend
    env: python
    buildCommand: cd backend && pip install -r requirements.txt
    startCommand: cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: ademstore-db
          property: connectionString
      - key: CORS_ORIGINS
        value: https://ademstore-frontend.onrender.com
      - key: JWT_SECRET_KEY
        generateValue: true
      - key: JWT_ALGORITHM
        value: HS256
      - key: ACCESS_TOKEN_EXPIRE_MINUTES
        value: 60
      - key: DEBUG
        value: false

  # Service Frontend React
  - type: web
    name: ademstore-frontend
    env: node
    buildCommand: cd frontend && npm install && npm run build
    startCommand: cd frontend && npm run preview
    envVars:
      - key: VITE_API_URL
        value: https://ademstore-backend.onrender.com
```

### 1.3 Créer un fichier `.gitignore` (si pas déjà présent)

```gitignore
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
env/
venv/
ENV/
.venv
node_modules/
dist/
build/
.env
*.db
*.sqlite
```

### 1.4 Commiter et pousser sur GitHub

```powershell
git add .
git commit -m "Add Render deployment configuration"
git push origin main
```

---

## Étape 2: Créer un compte Render

1. Aller sur [render.com](https://render.com)
2. Cliquer sur "Sign Up"
3. S'inscrire avec GitHub (recommandé)
4. Pas de carte bancaire requise pour le plan gratuit

---

## Étape 3: Créer la base de données PostgreSQL

1. Sur le dashboard Render, cliquer sur "New +"
2. Sélectionner "PostgreSQL"
3. Configurer:
   - **Name:** `ademstore-db`
   - **Database:** `ademstore`
   - **User:** `ademstore_user`
   - **Region:** choisir la région la plus proche (ex: Frankfurt)
   - **Plan:** Free (inclut 1GB)
4. Cliquer sur "Create Database"
5. Attendre que la base de données soit créée (statut "Available")

**Note:** Copier la "Internal Database URL" depuis les settings de la base de données (format: `postgresql://ademstore_user:password@host:5432/ademstore`)

---

## Étape 4: Déployer le Backend

1. Sur le dashboard Render, cliquer sur "New +"
2. Sélectionner "Web Service"
3. Connecter votre repo GitHub:
   - Cliquer sur "Connect GitHub"
   - Autoriser Render à accéder à votre compte
   - Sélectionner le repo `AdemStore`
   - Sélectionner la branche `main`
4. Configurer le service:
   - **Name:** `ademstore-backend`
   - **Environment:** `Python 3`
   - **Build Command:** `cd backend && pip install -r requirements.txt`
   - **Start Command:** `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Configurer les variables d'environnement:
   - Cliquer sur "Advanced" → "Add Environment Variable"
   - Ajouter les variables suivantes:

| Variable | Valeur |
|----------|--------|
| `DATABASE_URL` | Coller l'URL interne de la base de données (étape 3) |
| `CORS_ORIGINS` | `https://ademstore-frontend.onrender.com` (à ajuster après déploiement frontend) |
| `JWT_SECRET_KEY` | Générer une clé secrète (ex: `openssl rand -base64 32`) |
| `JWT_ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` |
| `DEBUG` | `false` |

6. Cliquer sur "Create Web Service"
7. Attendre le déploiement (premier déploiement prend ~5-10 minutes)

**Note:** L'URL du backend sera: `https://ademstore-backend.onrender.com`

---

## Étape 5: Exécuter les migrations de base de données

Render n'exécute pas automatiquement les migrations Alembic. Deux options:

### Option A: Via Render Shell (Recommandé)

1. Aller sur le service backend sur Render
2. Cliquer sur "Shell" (en haut à droite)
3. Exécuter:
```bash
cd backend
alembic upgrade head
```

### Option B: Ajouter un script de démarrage

Modifier `backend/app/main.py` pour exécuter les migrations au démarrage:

```python
from alembic.config import Config
from alembic import command

# Au démarrage de l'application
def run_migrations():
    alembic_cfg = Config("alembic.ini")
    command.upgrade(alembic_cfg, "head")

# Appeler run_migrations() dans lifespan ou au démarrage
```

---

## Étape 6: Déployer le Frontend

1. Sur le dashboard Render, cliquer sur "New +"
2. Sélectionner "Web Service"
3. Connecter le même repo GitHub
4. Configurer le service:
   - **Name:** `ademstore-frontend`
   - **Environment:** `Node`
   - **Build Command:** `cd frontend && npm install && npm run build`
   - **Start Command:** `cd frontend && npm run preview`
5. Configurer les variables d'environnement:
   - Cliquer sur "Advanced" → "Add Environment Variable"
   - Ajouter:

| Variable | Valeur |
|----------|--------|
| `VITE_API_URL` | `https://ademstore-backend.onrender.com` |

6. Cliquer sur "Create Web Service"
7. Attendre le déploiement (~3-5 minutes)

**Note:** L'URL du frontend sera: `https://ademstore-frontend.onrender.com`

---

## Étape 7: Mettre à jour CORS sur le backend

1. Retourner sur le service backend
2. Cliquer sur "Environment"
3. Modifier la variable `CORS_ORIGINS`:
   - Remplacer par l'URL réelle du frontend: `https://ademstore-frontend.onrender.com`
4. Cliquer sur "Save Changes"
5. Le backend redémarrera automatiquement

---

## Étape 8: Tester le déploiement

1. Ouvrir l'URL du frontend: `https://ademstore-frontend.onrender.com`
2. Vérifier que:
   - La page se charge correctement
   - L'API backend est accessible
   - Les requêtes fonctionnent (ouvrir la console F12 pour vérifier)

3. Tester l'API backend directement:
   - Ouvrir `https://ademstore-backend.onrender.com/docs`
   - Tester les endpoints via Swagger UI

---

## Étape 9: Créer l'utilisateur admin

Via le shell du backend:

```bash
cd backend
python scripts/create_admin.py
```

Ou via l'endpoint d'inscription sur l'application déployée.

---

## Limitations du plan gratuit Render

- **Web Services:** Dormance après 15 min d'inactivité (cold start ~30 sec)
- **PostgreSQL:** 1GB maximum
- **Bandwidth:** 100GB/mois
- **Build hours:** 750 heures/mois

---

## Dépannage

### Le backend ne démarre pas

- Vérifier les logs dans Render
- Vérifier que `DATABASE_URL` est correctement configuré
- Vérifier que les migrations ont été exécutées

### Erreur CORS

- Vérifier que `CORS_ORIGINS` contient l'URL exacte du frontend
- Pas de wildcard `*` autorisé

### Le frontend ne peut pas contacter le backend

- Vérifier `VITE_API_URL` dans les variables d'environnement du frontend
- Vérifier que le backend est en ligne (pas en dormance)

### Base de données inaccessible

- Vérifier que la base de données est "Available"
- Vérifier que `DATABASE_URL` utilise l'URL interne (pas externe)

---

## Mises à jour futures

Pour déployer une nouvelle version:

1. Commiter et pousser sur GitHub
2. Render détectera automatiquement le nouveau commit
3. Les services se redéploieront automatiquement
4. Si modifications de la base de données: exécuter `alembic upgrade head` via le shell

---

## Alternatives

Si Render ne convient pas, envisager:
- **Railway:** Plus simple mais nécessite carte bancaire
- **Vercel + Supabase:** Frontend sur Vercel, Backend + BDD sur Supabase
- **Self-hosted:** VPS (ex: Hetzner) avec Docker Compose
