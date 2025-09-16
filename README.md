# Projet Dernier Métro Paris

API minimaliste pour aider les usagers nocturnes à savoir s'ils peuvent attraper le dernier métro depuis une station donnée à Paris.

## Installation

```bash
npm install
npm start
```

## API Endpoints

### GET /health
```json
{ "status": "ok" }
```

### GET /next-metro?station=NAME[&n=COUNT]

**Paramètres :**
- `station` (obligatoire) : Nom de la station (doit être valide)
- `n` (optionnel) : Nombre de passages (1-5, défaut: 1)

**Réponse simple (n=1 ou omis) :**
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

**Réponse multiple (n>1) :**
```json
{
  "station": "Chatelet",
  "line": "M1",
  "headwayMin": 3,
  "tz": "Europe/Paris",
  "arrivals": [
    { "time": "12:34", "isLast": false },
    { "time": "12:37", "isLast": false },
    { "time": "12:40", "isLast": false }
  ]
}
```

**Erreurs :**
- 400 si station manquante : `{ "error": "missing station" }`
- 400 si n invalide : `{ "error": "n must be between 1 and 5" }`
- 404 station inconnue : `{ "error": "unknown station", "suggestions": ["Chatelet"] }`
- 404 pour routes inconnues : `{ "error": "not found" }`

## Configuration

### Variables d'environnement
- `PORT` : Port du serveur (défaut: 3000)
- `HEADWAY_MIN` : Fréquence en minutes (défaut: 3)
- `LAST_WINDOW_START` : Début des derniers métros HH:MM (défaut: 00:45)
- `SERVICE_END` : Fin de service HH:MM (défaut: 01:15)

### Stations valides
Chatelet, Concorde, Louvre, Palais-Royal, Tuileries, Charles-de-Gaulle-Etoile, George-V, Champs-Elysees, Franklin-Roosevelt, Bastille

## Règles métier

- Service : 05:30 → SERVICE_END
- Fréquence : HEADWAY_MIN minutes
- Derniers métros : LAST_WINDOW_START → SERVICE_END
- Hors service : `{ "service": "closed" }`

## Docker

```bash
docker build -f Dockerfile.v1 -t dernier-metro .
docker run -p 3000:3000 dernier-metro

# Avec configuration personnalisée
docker run -p 3000:3000 -e HEADWAY_MIN=5 -e LAST_WINDOW_START=00:40 dernier-metro
```

## Tests

```bash
# Tests de base
curl "http://localhost:3000/health"
curl "http://localhost:3000/next-metro?station=Chatelet"

# Tests des nouvelles fonctionnalités
curl "http://localhost:3000/next-metro?station=Chatelet&n=3"
curl "http://localhost:3000/next-metro?station=Chate"
curl "http://localhost:3000/next-metro?station=UnknownStation"
```
