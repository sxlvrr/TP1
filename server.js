const express = require('express');
const app = express();

// Configuration du port via variable d'environnement
const PORT = process.env.PORT || 3000;

// Configuration des variables métier via environnement
const HEADWAY_MIN = parseInt(process.env.HEADWAY_MIN) || 3;
const LAST_WINDOW_START = process.env.LAST_WINDOW_START || '00:45';
const SERVICE_END = process.env.SERVICE_END || '01:15';

// Helper pour parser les heures HH:MM
function parseTime(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return { hours, minutes };
}

// Liste des stations valides pour la validation
const VALID_STATIONS = [
  'Chatelet', 'Concorde', 'Louvre', 'Palais-Royal',
  'Tuileries', 'Charles-de-Gaulle-Etoile', 'George-V',
  'Champs-Elysees', 'Franklin-Roosevelt', 'Bastille'
];

// Fonction pour trouver des suggestions de stations
function findStationSuggestions(query) {
  const lowerQuery = query.toLowerCase();
  return VALID_STATIONS.filter(station => 
    station.toLowerCase().includes(lowerQuery) || 
    station.toLowerCase().startsWith(lowerQuery)
  );
}

// Middleware de logging pour chaque requête
app.use((req, res, next) => {
  const start = Date.now();
  
  // Intercepter la fin de la réponse pour calculer la durée
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
  });
  
  next();
});

// Middleware pour s'assurer que toutes les réponses sont en JSON
app.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

// Fonction pour calculer le prochain métro ou les N prochains
function nextArrival(now = new Date(), headwayMin = HEADWAY_MIN, count = 1) {
  const tz = 'Europe/Paris';
  
  // Helper pour formater l'heure en HH:MM
  const toHM = (d) => {
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  
  // Définir les horaires de service avec les variables d'environnement
  const serviceStart = new Date(now);
  serviceStart.setHours(5, 30, 0, 0);
  
  const serviceEndTime = parseTime(SERVICE_END);
  const serviceEnd = new Date(now);
  serviceEnd.setHours(serviceEndTime.hours, serviceEndTime.minutes, 0, 0);
  
  // Si on est après l'heure de fin, on considère que c'est le lendemain
  if (now.getHours() >= 2) {
    serviceEnd.setDate(serviceEnd.getDate() + 1);
  }
  
  // Fenêtre des derniers métros avec variable d'environnement
  const lastWindowTime = parseTime(LAST_WINDOW_START);
  const lastWindow = new Date(now);
  lastWindow.setHours(lastWindowTime.hours, lastWindowTime.minutes, 0, 0);
  
  // Vérifier si le service est fermé
  if (now.getHours() >= 2 && now.getHours() < 5) {
    return { service: 'closed', tz };
  }
  
  if (now.getHours() < 5 && now.getMinutes() < 30) {
    return { service: 'closed', tz };
  }
  
  if (now > serviceEnd) {
    return { service: 'closed', tz };
  }
  
  // Calculer les N prochains métros
  const arrivals = [];
  for (let i = 0; i < count; i++) {
    const nextTime = new Date(now.getTime() + (i + 1) * headwayMin * 60 * 1000);
    
    // Vérifier si ce métro dépasse l'heure de fin de service
    if (nextTime > serviceEnd) {
      break;
    }
    
    // Déterminer si c'est dans la fenêtre des derniers métros
    const isLast = nextTime >= lastWindow && nextTime <= serviceEnd;
    
    arrivals.push({
      time: toHM(nextTime),
      isLast
    });
  }
  
  // Si aucun métro n'est disponible
  if (arrivals.length === 0) {
    return { service: 'closed', tz };
  }
  
  return {
    arrivals,
    headwayMin,
    tz
  };
}

// Route de santé
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Route principale pour le prochain métro
app.get('/next-metro', (req, res) => {
  const { station, n } = req.query;
  
  // Vérifier que la station est fournie
  if (!station) {
    return res.status(400).json({ error: 'missing station' });
  }
  
  // Défi C : Validation de la station avec suggestions
  if (!VALID_STATIONS.includes(station)) {
    const suggestions = findStationSuggestions(station);
    return res.status(404).json({ 
      error: 'unknown station', 
      suggestions 
    });
  }
  
  // Défi B : Gérer le paramètre n (nombre de passages)
  let passageCount = 1; // Par défaut MVP inchangé
  if (n) {
    const parsedN = parseInt(n);
    if (isNaN(parsedN) || parsedN < 1 || parsedN > 5) {
      return res.status(400).json({ error: 'n must be between 1 and 5' });
    }
    passageCount = parsedN;
  }
  
  // Calculer les informations du/des prochain(s) métro(s)
  const metroInfo = nextArrival(new Date(), HEADWAY_MIN, passageCount);
  
  // Si le service est fermé
  if (metroInfo.service === 'closed') {
    return res.status(200).json(metroInfo);
  }
  
  // Réponse selon le nombre de passages demandés
  if (passageCount === 1) {
    // Format MVP pour un seul passage
    const firstArrival = metroInfo.arrivals[0];
    const response = {
      station: station,
      line: 'M1',
      headwayMin: metroInfo.headwayMin,
      nextArrival: firstArrival.time,
      isLast: firstArrival.isLast,
      tz: metroInfo.tz
    };
    res.status(200).json(response);
  } else {
    // Format étendu pour plusieurs passages (Défi B)
    const response = {
      station: station,
      line: 'M1',
      headwayMin: metroInfo.headwayMin,
      tz: metroInfo.tz,
      arrivals: metroInfo.arrivals
    };
    res.status(200).json(response);
  }
});

// Middleware 404 pour les routes non trouvées
app.use('*', (req, res) => {
  res.status(404).json({ error: 'not found' });
});

// Gestionnaire d'erreurs global
app.use((err, req, res, next) => {
  console.error('Erreur serveur:', err);
  res.status(500).json({ error: 'internal server error' });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`Serveur Dernier Métro démarré sur le port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Exemple: http://localhost:${PORT}/next-metro?station=Chatelet`);
});

module.exports = app;
