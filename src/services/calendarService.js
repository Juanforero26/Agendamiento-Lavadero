const Appointment = require('../models/Appointment');
const moment = require('moment');

class CalendarService {
  /**
   * Agenda una nueva cita con validación de conflictos
   * @param {Object} appointmentData - Datos de la cita
   * @returns {Promise<Object>} - Resultado de la operación
   */
  static async scheduleAppointment(appointmentData) {
    try {
      const { start_time, end_time } = appointmentData;

      // Validar formato de fechas
      if (!moment(start_time).isValid() || !moment(end_time).isValid()) {
        return {
          success: false,
          error: 'Formato de fecha/hora inválido. Use YYYY-MM-DD HH:MM'
        };
      }

      // Validar que la hora de fin sea después de la hora de inicio
      if (moment(end_time).isBefore(moment(start_time))) {
        return {
          success: false,
          error: 'La hora de fin debe ser posterior a la hora de inicio'
        };
      }

      // Verificar conflictos de horario
      const conflicts = await Appointment.findConflicts(start_time, end_time);
      
      if (conflicts.length > 0) {
        const conflictInfo = conflicts.map(c => 
          `${c.service_type || 'Servicio'} el ${moment(c.start_time).format('DD/MM/YYYY HH:mm')}`
        ).join(', ');
        
        return {
          success: false,
          error: `Ya existe una cita agendada en ese horario: ${conflictInfo}`,
          conflicts: conflicts
        };
      }

      // Crear la cita
      const appointment = await Appointment.create(appointmentData);
      
      console.log('✅ Cita creada en Google Calendar:', {
        id: appointment.id,
        customer: appointment.customer_name,
        service: appointment.service_type,
        date: moment(start_time).format('DD/MM/YYYY HH:mm')
      });
      
      let message = `✅ Cita agendada exitosamente!\n\n📅 Fecha: ${moment(start_time).format('DD/MM/YYYY')}\n🕐 Hora: ${moment(start_time).format('HH:mm')}\n👤 Cliente: ${appointment.customer_name || 'N/A'}\n`;
      
      if (appointment.address) {
        message += `📍 Dirección: ${appointment.address}\n`;
      }
      
      message += `📋 Servicio: ${appointment.service_type || 'Consulta'}\n\nLa cita ha sido agregada a tu calendario de Google.`;
      
      return {
        success: true,
        appointment: appointment,
        message: message
      };
    } catch (error) {
      console.error('Error al agendar cita:', error);
      return {
        success: false,
        error: error.message || 'Error al agendar la cita'
      };
    }
  }

  /**
   * Cancela una cita
   * @param {string} appointmentId - ID de la cita (Google Calendar event ID)
   * @param {string} whatsappNumber - Número de WhatsApp (para verificación)
   * @returns {Promise<Object>} - Resultado de la operación
   */
  static async cancelAppointment(appointmentId, whatsappNumber = null) {
    try {
      const appointment = await Appointment.findById(appointmentId);
      
      if (!appointment) {
        return {
          success: false,
          error: 'Cita no encontrada'
        };
      }

      // Verificar que la cita pertenece al usuario (si se proporciona el número)
      if (whatsappNumber && appointment.whatsapp_number !== whatsappNumber) {
        return {
          success: false,
          error: 'No tienes permiso para cancelar esta cita'
        };
      }

      if (appointment.status === 'cancelled') {
        return {
          success: false,
          error: 'La cita ya está cancelada'
        };
      }

      const cancelledAppointment = await Appointment.cancel(appointmentId);
      
      return {
        success: true,
        appointment: cancelledAppointment,
        message: `Cita cancelada exitosamente. La cita del ${moment(appointment.start_time).format('DD/MM/YYYY')} a las ${moment(appointment.start_time).format('HH:mm')} ha sido cancelada.`
      };
    } catch (error) {
      console.error('Error al cancelar cita:', error);
      return {
        success: false,
        error: error.message || 'Error al cancelar la cita'
      };
    }
  }

  /**
   * Edita una cita existente
   * @param {string} appointmentId - ID de la cita (Google Calendar event ID)
   * @param {Object} updateData - Datos a actualizar
   * @param {string} whatsappNumber - Número de WhatsApp (para verificación)
   * @returns {Promise<Object>} - Resultado de la operación
   */
  static async editAppointment(appointmentId, updateData, whatsappNumber = null) {
    try {
      const appointment = await Appointment.findById(appointmentId);
      
      if (!appointment) {
        return {
          success: false,
          error: 'Cita no encontrada'
        };
      }

      // Verificar que la cita pertenece al usuario (si se proporciona el número)
      if (whatsappNumber && appointment.whatsapp_number !== whatsappNumber) {
        return {
          success: false,
          error: 'No tienes permiso para editar esta cita'
        };
      }

      // Si se está cambiando el horario, verificar conflictos
      if (updateData.start_time || updateData.end_time) {
        const newStartTime = updateData.start_time || appointment.start_time;
        const newEndTime = updateData.end_time || appointment.end_time;

        // Validar formato
        if (!moment(newStartTime).isValid() || !moment(newEndTime).isValid()) {
          return {
            success: false,
            error: 'Formato de fecha/hora inválido'
          };
        }

        // Validar que la hora de fin sea después de la hora de inicio
        if (moment(newEndTime).isBefore(moment(newStartTime))) {
          return {
            success: false,
            error: 'La hora de fin debe ser posterior a la hora de inicio'
          };
        }

        // Verificar conflictos (excluyendo la cita actual)
        const conflicts = await Appointment.findConflicts(newStartTime, newEndTime, appointmentId);
        
        if (conflicts.length > 0) {
          const conflictInfo = conflicts.map(c => 
            `${c.service_type || 'Servicio'} el ${moment(c.start_time).format('DD/MM/YYYY HH:mm')}`
          ).join(', ');
          
          return {
            success: false,
            error: `El nuevo horario entra en conflicto con: ${conflictInfo}`,
            conflicts: conflicts
          };
        }
      }

      // Actualizar la cita
      const updatedAppointment = await Appointment.update(appointmentId, updateData);
      
      return {
        success: true,
        appointment: updatedAppointment,
        message: `Cita actualizada exitosamente.`
      };
    } catch (error) {
      console.error('Error al editar cita:', error);
      return {
        success: false,
        error: error.message || 'Error al editar la cita'
      };
    }
  }

  /**
   * Consulta citas del calendario
   * @param {Object} filters - Filtros de búsqueda
   * @returns {Promise<Object>} - Resultado con las citas encontradas
   */
  static async queryCalendar(filters = {}) {
    try {
      const { whatsapp_number, start_date, end_date, status = 'scheduled' } = filters;

      let appointments = [];

      if (whatsapp_number) {
        // Obtener citas de un usuario específico
        appointments = await Appointment.findByWhatsAppNumber(whatsapp_number);
      } else if (start_date && end_date) {
        // Obtener citas en un rango de fechas
        appointments = await Appointment.findByDateRange(start_date, end_date);
      } else {
        // Obtener todas las citas programadas
        appointments = await Appointment.findAll();
      }

      // Filtrar por status si se especifica
      if (status) {
        appointments = appointments.filter(apt => apt.status === status);
      }

      return {
        success: true,
        appointments: appointments,
        count: appointments.length
      };
    } catch (error) {
      console.error('Error al consultar calendario:', error);
      return {
        success: false,
        error: error.message || 'Error al consultar el calendario',
        appointments: [],
        count: 0
      };
    }
  }

  /**
   * Formatea las citas para mostrarlas al usuario
   * @param {Array} appointments - Lista de citas
   * @returns {string} - Texto formateado
   */
  static formatAppointmentsForDisplay(appointments) {
    if (!appointments || appointments.length === 0) {
      return 'No hay citas agendadas.';
    }

    return appointments.map((apt, index) => {
      const start = moment(apt.start_time);
      const end = moment(apt.end_time);
      // Mostrar solo los primeros caracteres del ID de Google Calendar para que sea más legible
      const shortId = apt.id ? apt.id.substring(0, 8) + '...' : 'N/A';
      return `${index + 1}. ${apt.service_type || 'Servicio'} - ${start.format('DD/MM/YYYY HH:mm')} a ${end.format('HH:mm')} (ID: ${shortId})`;
    }).join('\n');
  }
}

module.exports = CalendarService;

