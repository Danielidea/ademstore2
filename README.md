# Adem$tore

Application de gestion commerciale MVP permettant à un commerçant de gérer ses produits, clients, ventes, paiements et factures.

## Stack

| Couche    | Technologies                                      |
|-----------|---------------------------------------------------|
| Backend   | Python 3.12+, FastAPI, SQLAlchemy 2.x, Pydantic 2.x, SQLite, Alembic, pytest |
| Frontend  | React, TypeScript, Vite, Tailwind CSS, React Router |
| Serveur   | Uvicorn (backend), Vite dev server (frontend)     |

## Structure du projet

```text
Adem$tore/
├── backend/
│   ├── app/
│   │   ├── main.py          # Point d'entrée FastAPI
│   │   ├── database.py      # Configuration SQLAlchemy
│   │   ├── config.py        # Variables d'environnement
│   │   ├── models/          # Modèles SQLAlchemy
│   │   ├── schemas/         # Schémas Pydantic
│   │   ├── routers/         # Endpoints HTTP
│   │   ├── services/        # Logique métier
│   │   └── utils/           # Utilitaires (sécurité, helpers)
│   ├── alembic/             # Migrations de base de données
│   ├── tests/               # Tests pytest
│   ├── requirements.txt
│   └── alembic.ini
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── layouts/
│       ├── hooks/
│       ├── services/        # Client API (api.ts)
│       └── types/           # Types TypeScript
├── .env.example
├── .gitignore
└── README.md
```

## Prérequis

- Python 3.12 ou supérieur
- Node.js 20+ et npm
- PowerShell (Windows)

## Installation — Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copier les variables d'environnement :

```powershell
cd ..
Copy-Item .env.example .env
```

Appliquer la migration initiale :

```powershell
cd backend
alembic upgrade head
```

## Lancement — Backend

Depuis le dossier `backend` avec l'environnement virtuel activé :

```powershell
uvicorn app.main:app --reload
```

L'API est disponible sur [http://127.0.0.1:8000](http://127.0.0.1:8000).

Documentation interactive : [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

## Installation — Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

## Lancement — Frontend

```powershell
npm run dev
```

L'application est disponible sur [http://localhost:5173](http://localhost:5173).

## Tests

Depuis le dossier `backend` avec l'environnement virtuel activé :

```powershell
pytest
```

## Configuration CORS

Les origines autorisées sont définies via la variable `CORS_ORIGINS` dans `.env`.
Par défaut, seuls les ports de développement Vite (`5173`) sont autorisés — pas de wildcard `*`.

## Communication Frontend ↔ Backend

- Le frontend utilise `VITE_API_URL` (défaut : `http://127.0.0.1:8000`)
- Le service centralisé se trouve dans `frontend/src/services/api.ts`
- La page d'accueil vérifie automatiquement le endpoint `GET /`

## Migrations Alembic

```powershell
# Appliquer toutes les migrations
alembic upgrade head

# Créer une nouvelle migration (après modification des modèles)
alembic revision --autogenerate -m "description"

# Revenir en arrière d'une migration
alembic downgrade -1
```

## Phase actuelle

Cette phase couvre uniquement la **structure du projet**. Les fonctionnalités métier (CRUD, authentification, ventes, paiements) seront développées dans les phases suivantes.
