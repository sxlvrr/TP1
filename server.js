const express = require('express');
const app = express();

// Configuration du port via variable d'environnement
const PORT = process.env.PORT || 3000;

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

// Fonction pour calculer le prochain métro
function nextArrival(now = new Date(), headwayMin = 3) {
  const tz = 'Europe/Paris';
  
  // Helper pour formater l'heure en HH:MM
  const toHM = (d) => {
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  
  // Définir les horaires de service (fictifs)
  const serviceStart = new Date(now);
  serviceStart.setHours(5, 30, 0, 0);
  
  const serviceEnd = new Date(now);
  serviceEnd.setHours(1, 15, 0, 0);
  
  // Si on est après 01:15, on considère que c'est le lendemain
  if (now.getHours() >= 2) {
    serviceEnd.setDate(serviceEnd.getDate() + 1);
  }
  
  // Fenêtre des derniers métros (00:45 - 01:15)
  const lastWindow = new Date(now);
  lastWindow.setHours(0, 45, 0, 0);
  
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
  
  // Calculer le prochain métro
  const next = new Date(now.getTime() + headwayMin * 60 * 1000);
  
  // Déterminer si c'est le dernier métro
  const isLast = now >= lastWindow && now <= serviceEnd;
  
  return {
    nextArrival: toHM(next),
    isLast,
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
  const { station } = req.query;
  
  // Vérifier que la station est fournie
  if (!station) {
    return res.status(400).json({ error: 'missing station' });
  }
  
  // Calculer les informations du prochain métro
  const metroInfo = nextArrival();
  
  // Si le service est fermé
  if (metroInfo.service === 'closed') {
    return res.status(200).json(metroInfo);
  }
  
  // Réponse complète avec les informations du métro
  const response = {
    station: station,
    line: 'M1', // Ligne fixe pour la simplicité
    headwayMin: metroInfo.headwayMin,
    nextArrival: metroInfo.nextArrival,
    isLast: metroInfo.isLast,
    tz: metroInfo.tz
  };
  
  res.status(200).json(response);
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
  console.log(`🚇 Serveur Dernier Métro démarré sur le port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
  console.log(`🚊 Exemple: http://localhost:${PORT}/next-metro?station=Chatelet`);
});

module.exports = app;
