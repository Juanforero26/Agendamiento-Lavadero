const express = require('express');
const router = express.Router();
const AIService = require('../services/aiService');
const MessageService = require('../services/messageService');
const CalendarService = require('../services/calendarService');
const { getAvailableServices, getBusinessHoursFormatted } = require('../config/businessConfig');

/**
 * Endpoint para enviar mensajes desde el frontend
 */
router.post('/messages', async (req, res) => {
  try {
    const { message, phoneNumber } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'El mensaje es requerido' });
    }

    if (!phoneNumber) {
      return res.status(400).json({ error: 'phoneNumber es requerido' });
    }

    console.log(`📨 Mensaje recibido del frontend de ${phoneNumber}: ${message}`);

    // Obtener historial de conversación
    const conversationHistory = MessageService.getFormattedHistory(phoneNumber);

    // Procesar mensaje con IA
    const result = await AIService.processMessage(
      phoneNumber,
      message,
      conversationHistory
    );

    // Agregar mensajes al historial
    MessageService.addToHistory(phoneNumber, 'user', message);
    MessageService.addToHistory(phoneNumber, 'assistant', result.response);

    // Enviar respuesta
    res.json({
      success: true,
      response: result.response,
      intent: result.intent,
      actionResult: result.actionResult
    });
  } catch (error) {
    console.error('Error al procesar mensaje:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error al procesar el mensaje'
    });
  }
});

/**
 * Endpoint para obtener las citas agendadas
 * IMPORTANTE: Solo devuelve citas del usuario especificado
 */
router.get('/appointments', async (req, res) => {
  try {
    const { phoneNumber } = req.query;
    
    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        error: 'phoneNumber es requerido'
      });
    }
    
    // Solo obtener citas del usuario especificado
    const filters = { whatsapp_number: phoneNumber };
    const result = await CalendarService.queryCalendar(filters);

    res.json({
      success: true,
      appointments: result.appointments,
      count: result.count
    });
  } catch (error) {
    console.error('Error al obtener citas:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error al obtener las citas'
    });
  }
});

/**
 * Endpoint para limpiar el historial de conversación
 */
router.post('/conversation/clear', (req, res) => {
  try {
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({ 
        success: false, 
        error: 'phoneNumber es requerido' 
      });
    }
    
    MessageService.clearHistory(phoneNumber);
    res.json({ success: true, message: 'Historial limpiado' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Endpoint para obtener servicios disponibles
 */
router.get('/services', (req, res) => {
  try {
    const services = getAvailableServices();
    res.json({
      success: true,
      services: services,
      businessHours: getBusinessHoursFormatted()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Error al obtener servicios'
    });
  }
});

module.exports = router;

