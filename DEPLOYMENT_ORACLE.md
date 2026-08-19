# Guide de déploiement sur Oracle Cloud Free Tier

Ce guide explique comment déployer AdemStore gratuitement sur Oracle Cloud Free Tier avec Docker Compose.

## Prérequis

- Compte Oracle Cloud (gratuit sur [cloud.oracle.com](https://cloud.oracle.com))
- Carte bancaire (pour vérification uniquement, pas de débit)
- Client SSH installé
- Docker installé localement (pour construire les images)

---

## Étape 1: Créer un compte Oracle Cloud

1. Aller sur [cloud.oracle.com](https://cloud.oracle.com)
2. Cliquer sur "Sign Up" → "Free Tier"
3. Remplir les informations:
   - Email
   - Mot de passe
   - Informations de carte bancaire (pour vérification)
4. Vérifier l'email
5. Parfois: vérification d'identité supplémentaire (téléphone ou document)

**Note:** La carte bancaire est requise pour la vérification, mais vous ne serez pas débité si vous restez dans les limites du Free Tier.

---

## Étape 2: Créer une instance Compute (VPS)

1. Se connecter au [Oracle Cloud Console](https://console.cloud.oracle.com)
2. Cliquer sur le menu hamburger (☰) → "Compute" → "Instances"
3. Cliquer sur "Create Instance"
4. Configurer l'instance:

### Nom et compartiment
- **Name:** `ademstore-server`
- **Compartment:** Sélectionner ou créer un compartiment

### Placement
- **Availability Domain:** Choisir la première disponible
- **Fault Domain:** Préférence: "No Preference"

### Shape (Type d'instance)
- **Shape:** Sélectionner "VM.Standard.A1.Flex" (ARM Ampere)
- **OCPUs:** 4 (maximum gratuit)
- **Memory:** 24 GB (maximum gratuit)

### Image
- **Image:** Sélectionner "Oracle Linux" ou "Ubuntu"
- **Version:** Dernière version (ex: Oracle Linux 9 ou Ubuntu 22.04)

### SSH Key
- **SSH Key Type:** "Paste SSH Keys"
- **Générer une clé SSH localement:**

```powershell
# Sur Windows (PowerShell)
ssh-keygen -t rsa -b 4096 -C "your_email@example.com"
# Sauvegarder dans: C:\Users\ademp\.ssh\id_rsa
```

- **Copier la clé publique:** `type $env:USERPROFILE\.ssh\id_rsa.pub`
- **Coller la clé publique dans le champ "SSH public keys"

### Networking
- **Virtual Cloud Network:** Créer un nouveau VCN
- **Subnet:** Créer un nouveau subnet
- **Assign Public IP:** Cocher "Assign a public IPv4 address"

### Boot Volume
- **Size:** 50 GB (limite gratuite: 200 GB)

5. Cliquer sur "Create"
6. Attendre que l'instance soit provisionnée (5-10 minutes)

---

## Étape 3: Se connecter au serveur

1. Une fois l'instance "Running", noter l'**Public IP Address**
2. Se connecter via SSH:

```powershell
ssh -i C:\Users\ademp\.ssh\id_rsa ubuntu@<PUBLIC_IP>
# Ou pour Oracle Linux:
ssh -i C:\Users\ademp\.ssh\id_rsa opc@<PUBLIC_IP>
```

**Note:** Remplacer `<PUBLIC_IP>` par l'IP publique de votre instance.

---

## Étape 4: Installer Docker sur le serveur

Exécuter les commandes suivantes sur le serveur:

```bash
# Mettre à jour le système
sudo apt update && sudo apt upgrade -y

# Installer Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Ajouter l'utilisateur au groupe docker
sudo usermod -aG docker $USER

# Installer Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Se déconnecter et se reconnecter pour appliquer les groupes
exit
# Se reconnecter via SSH
```

Vérifier l'installation:

```bash
docker --version
docker-compose --version
```

---

## Étape 5: Préparer les fichiers Docker localement

### 5.1 Créer `Dockerfile` pour le backend

Créer `backend/Dockerfile`:

```dockerfile
FROM python:3.12-slim

WORKDIR /app

# Copier les requirements et installer les dépendances
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copier le code
COPY . .

# Exposer le port
EXPOSE 8000

# Commande de démarrage
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 5.2 Créer `Dockerfile` pour le frontend

Créer `frontend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copier package files
COPY package*.json ./

# Installer les dépendances
RUN npm install

# Copier le code
COPY . .

# Builder l'application
RUN npm run build

# Stage de production avec nginx
FROM nginx:alpine

# Copier les fichiers build
COPY --from=builder /app/dist /usr/share/nginx/html

# Copier la configuration nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### 5.3 Créer `nginx.conf` pour le frontend

Créer `frontend/nginx.conf`:

```nginx
server {
    listen 80;
    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### 5.4 Créer `docker-compose.yml` à la racine

Créer `docker-compose.yml`:

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    container_name: ademstore-db
    environment:
      POSTGRES_USER: ademstore
      POSTGRES_PASSWORD: ademstore_password
      POSTGRES_DB: ademstore
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  backend:
    build: ./backend
    container_name: ademstore-backend
    environment:
      DATABASE_URL: postgresql://ademstore:ademstore_password@db:5432/ademstore
      CORS_ORIGINS: https://your-frontend-domain.com
      JWT_SECRET_KEY: change-me-in-production
      JWT_ALGORITHM: HS256
      ACCESS_TOKEN_EXPIRE_MINUTES: 60
      DEBUG: false
    depends_on:
      - db
    restart: unless-stopped

  frontend:
    build: ./frontend
    container_name: ademstore-frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
```

### 5.5 Ajouter PostgreSQL au requirements.txt

Modifier `backend/requirements.txt` et ajouter:
```
psycopg2-binary>=2.9.0
```

---

## Étape 6: Transférer les fichiers sur le serveur

### Option A: Via Git (Recommandé)

1. Pousser le code sur GitHub
2. Sur le serveur:

```bash
# Installer Git
sudo apt install git -y

# Cloner le repo
git clone https://github.com/your-username/AdemStore.git
cd AdemStore
```

### Option B: Via SCP

```powershell
# Depuis votre machine locale
scp -r -i C:\Users\ademp\.ssh\id_rsa C:\Users\ademp\Documents\ADEM$\Projet\potentiel\AdemStore ubuntu@<PUBLIC_IP>:~/AdemStore
```

---

## Étape 7: Lancer Docker Compose sur le serveur

```bash
cd AdemStore

# Construire et lancer les conteneurs
docker-compose up -d --build

# Vérifier les conteneurs
docker-compose ps

# Voir les logs
docker-compose logs -f
```

---

## Étape 8: Exécuter les migrations de base de données

```bash
# Exécuter les migrations dans le conteneur backend
docker-compose exec backend alembic upgrade head
```

---

## Étape 9: Configurer le firewall Oracle Cloud

1. Aller sur la console Oracle Cloud
2. Menu → "Networking" → "Virtual Cloud Networks"
3. Sélectionner votre VCN
4. Cliquer sur "Security Lists"
5. Sélectionner la "Default Security List"
6. Ajouter des "Ingress Rules":

| Source | Type | Port | Description |
|--------|------|------|-------------|
| 0.0.0.0/0 | TCP | 22 | SSH |
| 0.0.0.0/0 | TCP | 80 | HTTP |
| 0.0.0.0/0 | TCP | 443 | HTTPS |

---

## Étape 10: Configurer un domaine (Optionnel)

Si vous avez un domaine:

### Option A: Via DNS A Record

1. Aller sur votre registrar de domaine
2. Ajouter un enregistrement A:
   - **Name:** `@` ou `www`
   - **Value:** `<PUBLIC_IP>`
   - **TTL:** 300

### Option B: Via Cloudflare (Gratuit, recommandé)

1. Créer un compte Cloudflare
2. Ajouter votre domaine
3. Configurer les DNS:
   - **Type:** A
   - **Name:** `@`
   - **Content:** `<PUBLIC_IP>`
   - **Proxy:** Activé (orange nuage)
4. Configurer SSL/TLS: "Full" mode

---

## Étape 11: Configurer HTTPS avec Let's Encrypt (Optionnel)

### Installer Certbot

```bash
sudo apt install certbot python3-certbot-nginx -y
```

### Obtenir un certificat

```bash
sudo certbot --nginx -d your-domain.com
```

### Renouvellement automatique

```bash
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

---

## Étape 12: Mettre à jour CORS et variables d'environnement

Modifier `docker-compose.yml`:

```yaml
backend:
  environment:
    CORS_ORIGINS: https://your-domain.com  # Remplacer par votre domaine
```

Redémarrer:

```bash
docker-compose down
docker-compose up -d
```

---

## Étape 13: Tester le déploiement

1. Ouvrir `http://<PUBLIC_IP>` dans votre navigateur
2. Vérifier que:
   - La page se charge
   - L'API backend est accessible
   - Les requêtes fonctionnent

3. Tester l'API:
   - `http://<PUBLIC_IP>/docs` (Swagger UI)

---

## Maintenance

### Voir les logs

```bash
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f db
```

### Redémarrer les services

```bash
docker-compose restart
```

### Mettre à jour l'application

```bash
cd AdemStore
git pull
docker-compose down
docker-compose up -d --build
docker-compose exec backend alembic upgrade head
```

### Sauvegarder la base de données

```bash
docker-compose exec db pg_dump -U ademstore ademstore > backup.sql
```

### Restaurer la base de données

```bash
docker-compose exec -T db psql -U ademstore ademstore < backup.sql
```

---

## Limitations Oracle Cloud Free Tier

- **4 VMs ARM:** 4 OCPU, 24 GB RAM chacune
- **200 GB Block Storage**
- **200 GB Object Storage**
- **10 TB Bandwidth/mois**

**Attention:** Oracle peut suspendre les instances inactives pendant longtemps. Pour éviter cela:

```bash
# Créer un cron job pour keep-alive
crontab -e
# Ajouter:
*/5 * * * * curl -s http://localhost > /dev/null
```

---

## Dépannage

### L'instance ne démarre pas

- Vérifier que vous avez utilisé la shape "VM.Standard.A1.Flex"
- Vérifier que vous avez assez de crédit gratuit
- Consulter les logs dans la console Oracle Cloud

### SSH ne fonctionne pas

- Vérifier que la clé SSH est correcte
- Vérifier le security list (port 22 ouvert)
- Vérifier que vous utilisez le bon utilisateur (ubuntu ou opc)

### Docker ne démarre pas

```bash
sudo systemctl start docker
sudo systemctl enable docker
```

### La base de données ne se connecte pas

- Vérifier que le conteneur db est en cours: `docker-compose ps`
- Vérifier les logs: `docker-compose logs db`
- Vérifier la chaîne de connexion dans docker-compose.yml

### CORS errors

- Vérifier CORS_ORIGINS dans docker-compose.yml
- Redémarrer les conteneurs après modification

---

## Sécurité

### Changer le mot de passe PostgreSQL

Modifier `docker-compose.yml`:

```yaml
db:
  environment:
    POSTGRES_PASSWORD: votre_mot_de_passe_secure
```

Et mettre à jour `DATABASE_URL` dans le backend.

### Configurer fail2ban (Optionnel)

```bash
sudo apt install fail2ban -y
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### Désactiver l'accès root SSH

Sur le serveur:

```bash
sudo nano /etc/ssh/sshd_config
# Modifier:
PermitRootLogin no
PasswordAuthentication no
# Sauvegarder et redémarrer SSH
sudo systemctl restart sshd
```

---

## Alternatives

Si Oracle Cloud ne convient pas:
- **Fly.io:** Plus simple, Docker natif
- **Koyeb:** Similaire à Fly.io
- **Render:** Plus simple mais ne fonctionne pas chez vous
- **Railway:** Plus simple mais nécessite carte bancaire
