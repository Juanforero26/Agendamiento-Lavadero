const { getCalendar, getCalendarId, googleEventToAppointment, appointmentToGoogleEvent } = require('../config/googleCalendar');
const moment = require('moment');

class Appointment {
  /**
   * Crea una nueva cita en Google Calendar
   * @param {Object} appointmentData - Datos de la cita
   * @returns {Promise<Object>} - Cita creada
   */
  static async create(appointmentData) {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      const event = appointmentToGoogleEvent(appointmentData);
      
      console.log('📅 Creando evento en Google Calendar:', {
        calendarId: calendarId,
        summary: event.summary,
        start: event.start.dateTime,
        end: event.end.dateTime
      });

      const response = await calendar.events.insert({
        calendarId: calendarId,
        resource: event
      });

      console.log('✅ Evento creado exitosamente:', {
        id: response.data.id,
        htmlLink: response.data.htmlLink
      });

      return googleEventToAppointment(response.data);
    } catch (error) {
      console.error('Error al crear cita en Google Calendar:', error);
      throw error;
    }
  }

  /**
   * Obtiene una cita por ID de Google Calendar
   * @param {string} id - ID del evento en Google Calendar
   * @returns {Promise<Object|null>} - Cita encontrada
   */
  static async findById(id) {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      const response = await calendar.events.get({
        calendarId: calendarId,
        eventId: id
      });

      return googleEventToAppointment(response.data);
    } catch (error) {
      if (error.code === 404) {
        return null;
      }
      console.error('Error al buscar cita en Google Calendar:', error);
      throw error;
    }
  }

  /**
   * Obtiene todas las citas de un número de WhatsApp
   * @param {string} whatsappNumber - Número de WhatsApp
   * @returns {Promise<Array>} - Lista de citas
   */
  static async findByWhatsAppNumber(whatsappNumber) {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      // Buscar eventos que contengan el número de WhatsApp en la descripción o extendedProperties
      const response = await calendar.events.list({
        calendarId: calendarId,
        timeMin: new Date().toISOString(),
        maxResults: 2500,
        singleEvents: true,
        orderBy: 'startTime'
      });

      const events = response.data.items || [];
      
      // Filtrar eventos que pertenezcan a este número de WhatsApp
      const appointments = events
        .map(event => googleEventToAppointment(event))
        .filter(apt => apt.whatsapp_number === whatsappNumber && apt.status === 'scheduled');

      return appointments;
    } catch (error) {
      console.error('Error al buscar citas por WhatsApp:', error);
      throw error;
    }
  }

  /**
   * Obtiene citas en un rango de fechas
   * @param {string} startDate - Fecha de inicio (YYYY-MM-DD)
   * @param {string} endDate - Fecha de fin (YYYY-MM-DD)
   * @returns {Promise<Array>} - Lista de citas
   */
  static async findByDateRange(startDate, endDate) {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      // Convertir fechas a formato ISO 8601 si no lo están
      const timeMin = startDate.includes('T') ? startDate : `${startDate}T00:00:00Z`;
      const timeMax = endDate.includes('T') ? endDate : `${endDate}T23:59:59Z`;
      
      const response = await calendar.events.list({
        calendarId: calendarId,
        timeMin: timeMin,
        timeMax: timeMax,
        maxResults: 2500,
        singleEvents: true,
        orderBy: 'startTime'
      });

      const events = response.data.items || [];
      
      return events
        .map(event => googleEventToAppointment(event))
        .filter(apt => apt.status === 'scheduled');
    } catch (error) {
      console.error('Error al buscar citas por rango de fechas:', error);
      throw error;
    }
  }

  /**
   * Verifica si hay conflictos de horario
   * @param {string} startTime - Hora de inicio (ISO 8601)
   * @param {string} endTime - Hora de fin (ISO 8601)
   * @param {string} excludeId - ID de evento a excluir (para ediciones)
   * @returns {Promise<Array>} - Citas que se solapan
   */
  static async findConflicts(startTime, endTime, excludeId = null) {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      // Buscar eventos en el rango de tiempo
      const response = await calendar.events.list({
        calendarId: calendarId,
        timeMin: startTime,
        timeMax: endTime,
        maxResults: 2500,
        singleEvents: true,
        orderBy: 'startTime'
      });

      const events = response.data.items || [];
      
      // Filtrar eventos que se solapen y excluir el evento actual si se especifica
      const conflicts = events
        .filter(event => {
          if (excludeId && event.id === excludeId) {
            return false;
          }
          
          // Verificar si el evento está cancelado
          if (event.status === 'cancelled') {
            return false;
          }
          
          // Verificar solapamiento
          const eventStart = new Date(event.start.dateTime || event.start.date);
          const eventEnd = new Date(event.end.dateTime || event.end.date);
          const checkStart = new Date(startTime);
          const checkEnd = new Date(endTime);
          
          // Dos eventos se solapan si: start1 < end2 && start2 < end1
          return eventStart < checkEnd && checkStart < eventEnd;
        })
        .map(event => googleEventToAppointment(event));

      return conflicts;
    } catch (error) {
      console.error('Error al buscar conflictos:', error);
      throw error;
    }
  }

  /**
   * Actualiza una cita en Google Calendar
   * @param {string} id - ID del evento en Google Calendar
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object|null>} - Cita actualizada
   */
  static async update(id, updateData) {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      // Obtener el evento actual
      const existingEvent = await calendar.events.get({
        calendarId: calendarId,
        eventId: id
      });

      if (!existingEvent.data) {
        return null;
      }

      // Convertir a formato de appointment para facilitar la actualización
      const currentAppointment = googleEventToAppointment(existingEvent.data);
      
      // Actualizar campos
      const updatedData = {
        ...currentAppointment,
        ...updateData
      };

      // Convertir de vuelta a formato de Google Calendar
      const updatedEvent = appointmentToGoogleEvent(updatedData);
      
      // Mantener el ID y otros campos importantes
      updatedEvent.id = id;
      updatedEvent.etag = existingEvent.data.etag;

      const response = await calendar.events.update({
        calendarId: calendarId,
        eventId: id,
        resource: updatedEvent
      });

      return googleEventToAppointment(response.data);
    } catch (error) {
      if (error.code === 404) {
        return null;
      }
      console.error('Error al actualizar cita en Google Calendar:', error);
      throw error;
    }
  }

  /**
   * Cancela una cita (elimina el evento de Google Calendar)
   * @param {string} id - ID del evento en Google Calendar
   * @returns {Promise<Object|null>} - Cita cancelada
   */
  static async cancel(id) {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      // Obtener el evento antes de cancelarlo
      const existingEvent = await calendar.events.get({
        calendarId: calendarId,
        eventId: id
      });

      if (!existingEvent.data) {
        return null;
      }

      console.log('🗑️  Eliminando evento de Google Calendar:', {
        id: id,
        summary: existingEvent.data.summary
      });

      // Eliminar el evento de Google Calendar
      await calendar.events.delete({
        calendarId: calendarId,
        eventId: id
      });

      console.log('✅ Evento eliminado exitosamente');

      // Retornar la cita cancelada
      const appointment = googleEventToAppointment(existingEvent.data);
      return {
        ...appointment,
        status: 'cancelled'
      };
    } catch (error) {
      if (error.code === 404) {
        console.log('⚠️  Evento no encontrado (puede que ya haya sido eliminado)');
        return null;
      }
      console.error('Error al cancelar cita en Google Calendar:', error);
      throw error;
    }
  }

  /**
   * Elimina una cita permanentemente (igual que cancelar en Google Calendar)
   * @param {string} id - ID del evento en Google Calendar
   * @returns {Promise<boolean>} - True si se eliminó
   */
  static async delete(id) {
    try {
      await Appointment.cancel(id);
      return true;
    } catch (error) {
      console.error('Error al eliminar cita:', error);
      return false;
    }
  }

  /**
   * Obtiene todas las citas programadas
   * @returns {Promise<Array>} - Lista de citas
   */
  static async findAll() {
    try {
      const calendar = getCalendar();
      const calendarId = getCalendarId();
      
      const response = await calendar.events.list({
        calendarId: calendarId,
        timeMin: new Date().toISOString(),
        maxResults: 2500,
        singleEvents: true,
        orderBy: 'startTime'
      });

      const events = response.data.items || [];
      
      return events
        .map(event => googleEventToAppointment(event))
        .filter(apt => apt.status === 'scheduled');
    } catch (error) {
      console.error('Error al obtener todas las citas:', error);
      throw error;
    }
  }
}

module.exports = Appointment;
