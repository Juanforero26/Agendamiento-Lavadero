require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const apiRoutes = require('./src/routes/api');
const { initializeGoogleCalendar } = require('./src/config/googleCalendar');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Servidor funcionando correctamente' });
});

// API routes for frontend
app.use('/api', apiRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// Initialize Google Calendar and start server
initializeGoogleCalendar()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
      console.log(`📅 Google Calendar conectado`);
      console.log(`🌐 API disponible en: http://localhost:${PORT}/api`);
    });
  })
  .catch((error) => {
    console.error('Error al inicializar Google Calendar:', error);
    process.exit(1);
  });

module.exports = app;

