# Projet Dernier Métro Paris

## 🚇 Description

API minimaliste pour aider les usagers nocturnes à savoir s'ils peuvent attraper le dernier métro depuis une station donnée à Paris. Ce projet est réalisé à des fins pédagogiques avec des horaires simulés.

## 🎯 Fonctionnalités

- **Health Check** : Vérification de l'état du service
- **Calcul du prochain métro** : Informations sur la prochaine rame et si c'est la dernière
- **Gestion des erreurs** : Réponses JSON structurées pour tous les cas d'erreur
- **Logging** : Suivi de toutes les requêtes avec méthode, chemin, statut et durée

## 📋 Règles métier (simulées)

- **Horaires de service** : 05:30 → 01:15
- **Fréquence** : 3 minutes entre chaque métro
- **Derniers métros** : Entre 00:45 et 01:15
- **Service fermé** : En dehors des horaires, retourne `{ "service": "closed" }`

## 🚀 Installation et utilisation

### Installation locale

```bash
# Installer les dépendances
npm install

# Démarrer le serveur
npm start

# Le serveur démarre sur http://localhost:3000
```

### Utilisation avec Docker

```bash
# Construire l'image Docker
docker build -f Dockerfile.v1 -t dernier-metro .

# Lancer le conteneur
docker run -p 3000:3000 dernier-metro

# Ou avec un port personnalisé
docker run -p 3001:3000 -e PORT=3000 dernier-metro
```

## 📡 API Endpoints

### GET /health

Vérification de l'état du service.

**Réponse :**
```json
{
  "status": "ok"
}
```

### GET /next-metro?station=NAME

Obtenir les informations sur le prochain métro.

**Paramètres :**
- `station` (obligatoire) : Nom de la station

**Réponse en service :**
```json
{
  "station": "Chatelet",
  "line": "M1",
  "headwayMin": 3,
  "nextArrival": "12:34",
  "isLast": false,
  "tz": "Europe/Paris"
}
```

**Réponse service fermé :**
```json
{
  "service": "closed",
  "tz": "Europe/Paris"
}
```

**Erreurs :**
```json
{
  "error": "missing station"
}
```

## 🧪 Tests et validation

### Exemples de requêtes cURL

```bash
# Test de santé
curl -i http://localhost:3000/health

# Test nominal
curl -s "http://localhost:3000/next-metro?station=Chatelet"

# Test d'erreur (station manquante)
curl -s "http://localhost:3000/next-metro"

# Test route inconnue
curl -s "http://localhost:3000/unknown-route"
```

### Exemples de logs

```
GET /health - 200 - 2ms
GET /next-metro - 200 - 5ms
GET /next-metro - 400 - 1ms
GET /unknown-route - 404 - 1ms
```

## 🔧 Configuration

### Variables d'environnement

- `PORT` : Port d'écoute du serveur (défaut: 3000)
- `NODE_ENV` : Environnement d'exécution (défaut: production dans Docker)

### Structure du projet

```
├── server.js          # Serveur Express principal
├── package.json       # Configuration Node.js et dépendances
├── Dockerfile.v1      # Configuration Docker
├── .dockerignore      # Exclusions pour le build Docker
└── README.md          # Cette documentation
```

## 🐛 Résolution de problèmes

### Port déjà utilisé
```bash
# Changer le mapping de port
docker run -p 3001:3000 dernier-metro
```

### Module Express non trouvé
```bash
# Réinstaller les dépendances
npm install
```

### Pas de réponse du serveur
- Vérifier que le port est correct
- Vérifier les logs du conteneur : `docker logs <container-id>`

## 📝 Notes

- Ce projet utilise des horaires fictifs à des fins pédagogiques
- Aucune intégration avec les données RATP en temps réel
- La ligne M1 est utilisée par défaut pour toutes les stations
- Le fuseau horaire est fixé à "Europe/Paris"

## 🎓 Objectifs pédagogiques

- Création d'API REST avec Express.js
- Gestion des erreurs et codes de statut HTTP
- Containerisation avec Docker
- Logging et observabilité
- Validation des paramètres de requête
- Réponses JSON structurées
