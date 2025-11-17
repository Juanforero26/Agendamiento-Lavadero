const { generateAIResponse, extractIntent } = require('../config/openai');
const CalendarService = require('./calendarService');
const Appointment = require('../models/Appointment');
const { getServiceDuration, isWithinBusinessHours, getBusinessHoursForDay, getServiceByName, getAvailableServices, getBusinessHoursFormatted } = require('../config/businessConfig');

class AIService {
  /**
   * Procesa un mensaje del usuario y genera una respuesta con acciones
   * @param {string} whatsappNumber - Número de WhatsApp del usuario
   * @param {string} userMessage - Mensaje del usuario
   * @param {Array} conversationHistory - Historial de la conversación
   * @returns {Promise<Object>} - Respuesta y acciones a realizar
   */
  static async processMessage(whatsappNumber, userMessage, conversationHistory = []) {
    try {
      // Obtener contexto del calendario
      const calendarContext = await this.getCalendarContext(whatsappNumber);
      
      // Extraer intención del mensaje
      const intentData = await extractIntent(userMessage, conversationHistory);
      
      // Procesar según la intención
      let actionResult = null;
      let aiResponse = '';

      switch (intentData.intent) {
        case 'schedule':
          actionResult = await this.handleScheduleIntent(whatsappNumber, intentData, userMessage);
          break;
        
        case 'cancel':
          actionResult = await this.handleCancelIntent(whatsappNumber, intentData);
          break;
        
        case 'edit':
          actionResult = await this.handleEditIntent(whatsappNumber, intentData, userMessage);
          break;
        
        case 'query':
          actionResult = await this.handleQueryIntent(whatsappNumber, intentData);
          break;
        
        case 'services':
          actionResult = await this.handleServicesIntent();
          break;
        
        default:
          // Para otros casos, generar respuesta conversacional
          const updatedContext = await this.getCalendarContext(whatsappNumber);
          aiResponse = await generateAIResponse(userMessage, conversationHistory, updatedContext);
      }

      // Si hay una acción realizada, generar respuesta basada en el resultado
      if (actionResult) {
        if (actionResult.success) {
          aiResponse = actionResult.message || 'Operación realizada exitosamente.';
        } else {
          aiResponse = actionResult.error || 'Lo siento, no pude completar la operación.';
        }
      } else if (!aiResponse) {
        // Generar respuesta conversacional si no hubo acción
        const updatedContext = await this.getCalendarContext(whatsappNumber);
        aiResponse = await generateAIResponse(userMessage, conversationHistory, updatedContext);
      }

      return {
        response: aiResponse,
        intent: intentData.intent,
        actionResult: actionResult,
        entities: intentData.entities
      };
    } catch (error) {
      console.error('Error al procesar mensaje:', error);
      return {
        response: 'Lo siento, ocurrió un error al procesar tu mensaje. Por favor intenta de nuevo.',
        intent: 'unknown',
        actionResult: null,
        error: error.message
      };
    }
  }

  /**
   * Maneja la intención de agendar una cita
   */
  static async handleScheduleIntent(whatsappNumber, intentData, userMessage) {
    const { appointmentData: data } = intentData;
    
    // Verificar que tengamos toda la información necesaria
    const missingFields = [];
    if (!data.customer_name) missingFields.push('nombre completo');
    if (!data.address) missingFields.push('dirección donde se realizará el servicio');
    if (!data.date) missingFields.push('fecha');
    if (!data.start_time) missingFields.push('hora de inicio');
    if (!data.service_type) missingFields.push('tipo de servicio');

    if (missingFields.length > 0) {
      return {
        success: false,
        error: `Necesito más información para agendar tu cita. Por favor proporciona: ${missingFields.join(', ')}.`,
        needsMoreInfo: true,
        missingFields: missingFields
      };
    }

    // Validar que el servicio existe
    const service = getServiceByName(data.service_type);
    if (!service) {
      return {
        success: false,
        error: `El servicio "${data.service_type}" no está disponible. Por favor elige uno de los servicios disponibles.`,
        needsMoreInfo: true
      };
    }

    // Validar horario de atención
    if (!isWithinBusinessHours(data.date, data.start_time)) {
      const businessHours = getBusinessHoursForDay(data.date);
      if (!businessHours || !businessHours.open) {
        return {
          success: false,
          error: `Lo siento, no atendemos ese día. Por favor elige otro día.`,
          needsMoreInfo: true
        };
      }
      return {
        success: false,
        error: `Lo siento, la hora ${data.start_time} está fuera del horario de atención (${businessHours.open} - ${businessHours.close}). Por favor elige una hora dentro del horario.`,
        needsMoreInfo: true
      };
    }

    // El appointmentData ya viene normalizado del modelo de IA
    const moment = require('moment');
    
    // Usar la duración del servicio configurado
    const serviceDuration = getServiceDuration(data.service_type);
    
    // Calcular hora de fin basada en la duración del servicio
    const startMoment = moment(`${data.date} ${data.start_time}`, 'YYYY-MM-DD HH:mm');
    const finalEndTime = startMoment.clone().add(serviceDuration, 'minutes').toISOString();

    // Convertir start_time a formato ISO 8601 para Google Calendar
    const startTimeISO = moment(`${data.date} ${data.start_time}`, 'YYYY-MM-DD HH:mm').toISOString();

    const appointmentData = {
      whatsapp_number: whatsappNumber,
      customer_name: data.customer_name,
      address: data.address,
      service_type: data.service_type,
      start_time: startTimeISO,
      end_time: finalEndTime,
      notes: userMessage
    };

    return await CalendarService.scheduleAppointment(appointmentData);
  }

  /**
   * Maneja la intención de cancelar una cita
   */
  static async handleCancelIntent(whatsappNumber, intentData) {
    const { appointment_id, appointmentData: data } = intentData;

    // Buscar citas del usuario
    const userAppointments = await Appointment.findByWhatsAppNumber(whatsappNumber);
    const scheduledAppointments = userAppointments.filter(apt => apt.status === 'scheduled');
    
    if (scheduledAppointments.length === 0) {
      return {
        success: false,
        error: 'No tienes citas programadas para cancelar.'
      };
    }

    // Si hay un ID explícito, usarlo
    if (appointment_id) {
      return await CalendarService.cancelAppointment(appointment_id, whatsappNumber);
    }

    // Intentar identificar la cita por nombre de servicio, fecha o cliente
    let targetAppointment = null;
    
    if (data?.service_type) {
      // Buscar por nombre de servicio
      targetAppointment = scheduledAppointments.find(apt => 
        apt.service_type?.toLowerCase().includes(data.service_type.toLowerCase()) ||
        data.service_type.toLowerCase().includes(apt.service_type?.toLowerCase())
      );
    }
    
    if (!targetAppointment && data?.date) {
      // Buscar por fecha
      const moment = require('moment');
      const targetDate = moment(data.date).format('YYYY-MM-DD');
      targetAppointment = scheduledAppointments.find(apt => 
        moment(apt.start_time).format('YYYY-MM-DD') === targetDate
      );
    }
    
    if (!targetAppointment && data?.customer_name) {
      // Buscar por nombre de cliente
      targetAppointment = scheduledAppointments.find(apt => 
        apt.customer_name?.toLowerCase().includes(data.customer_name.toLowerCase())
      );
    }

    if (targetAppointment) {
      return await CalendarService.cancelAppointment(targetAppointment.id, whatsappNumber);
    }

    // Si no se pudo identificar y hay solo una, cancelarla
    if (scheduledAppointments.length === 1) {
      return await CalendarService.cancelAppointment(scheduledAppointments[0].id, whatsappNumber);
    }

    // Si hay varias y no se pudo identificar, pedir especificación
    const appointmentsList = CalendarService.formatAppointmentsForDisplay(scheduledAppointments);
    return {
      success: false,
      error: `Tienes varias citas programadas. Por favor especifica cuál deseas cancelar:\n\n${appointmentsList}`,
      needsMoreInfo: true,
      appointments: scheduledAppointments
    };
  }

  /**
   * Maneja la intención de editar una cita
   */
  static async handleEditIntent(whatsappNumber, intentData, userMessage) {
    const { appointment_id, appointmentData: data } = intentData;

    if (!appointment_id) {
      // Buscar citas del usuario
      const userAppointments = await Appointment.findByWhatsAppNumber(whatsappNumber);
      const scheduledAppointments = userAppointments.filter(apt => apt.status === 'scheduled');
      
      if (scheduledAppointments.length === 0) {
        return {
          success: false,
          error: 'No tienes citas programadas para editar.'
        };
      }

      if (scheduledAppointments.length === 1) {
        // Si solo hay una, usar su ID
        const moment = require('moment');
        const updateData = {};
        if (data && data.date && data.start_time) {
          updateData.start_time = moment(`${data.date} ${data.start_time}`, 'YYYY-MM-DD HH:mm').toISOString();
        }
        if (data && data.end_time) {
          updateData.end_time = moment(`${data.date || ''} ${data.end_time}`, 'YYYY-MM-DD HH:mm').toISOString();
        }
        if (data && data.duration && data.date && data.start_time) {
          const startMoment = moment(`${data.date} ${data.start_time}`, 'YYYY-MM-DD HH:mm');
          updateData.end_time = startMoment.add(data.duration, 'minutes').toISOString();
        }
        if (data && data.service_type) updateData.service_type = data.service_type;
        if (data && data.customer_name) updateData.customer_name = data.customer_name;

        if (Object.keys(updateData).length === 0) {
          return {
            success: false,
            error: 'Por favor especifica qué deseas cambiar de la cita (fecha, hora, tipo de servicio, etc.).'
          };
        }

        return await CalendarService.editAppointment(scheduledAppointments[0].id, updateData, whatsappNumber);
      } else {
        const appointmentsList = CalendarService.formatAppointmentsForDisplay(scheduledAppointments);
        return {
          success: false,
          error: `Tienes varias citas programadas. Por favor especifica cuál deseas editar:\n\n${appointmentsList}`,
          needsMoreInfo: true
        };
      }
    }

    const moment = require('moment');
    const updateData = {};
    if (data && data.date && data.start_time) {
      updateData.start_time = moment(`${data.date} ${data.start_time}`, 'YYYY-MM-DD HH:mm').toISOString();
    }
    if (data && data.end_time) {
      updateData.end_time = moment(`${data.date || ''} ${data.end_time}`, 'YYYY-MM-DD HH:mm').toISOString();
    }
    if (data && data.duration && data.date && data.start_time) {
      const startMoment = moment(`${data.date} ${data.start_time}`, 'YYYY-MM-DD HH:mm');
      updateData.end_time = startMoment.add(data.duration, 'minutes').toISOString();
    }
    if (data && data.service_type) updateData.service_type = data.service_type;
    if (data && data.customer_name) updateData.customer_name = data.customer_name;

    if (Object.keys(updateData).length === 0) {
      return {
        success: false,
        error: 'Por favor especifica qué deseas cambiar de la cita.'
      };
    }

    return await CalendarService.editAppointment(appointment_id, updateData, whatsappNumber);
  }

  /**
   * Maneja la intención de consultar el calendario
   */
  static async handleQueryIntent(whatsappNumber, intentData) {
    const { appointmentData: data } = intentData;
    const date = data?.date;
    const moment = require('moment');

    let filters = {
      whatsapp_number: whatsappNumber,
      status: 'scheduled'
    };

    if (date) {
      filters.start_date = date;
      filters.end_date = moment(date).add(1, 'day').format('YYYY-MM-DD');
    }

    const result = await CalendarService.queryCalendar(filters);
    
    if (result.success && result.appointments.length > 0) {
      const formatted = CalendarService.formatAppointmentsForDisplay(result.appointments);
      return {
        success: true,
        message: `Tus citas programadas:\n\n${formatted}`,
        appointments: result.appointments
      };
    } else {
      return {
        success: true,
        message: 'No tienes citas programadas.',
        appointments: []
      };
    }
  }

  /**
   * Maneja la intención de consultar servicios disponibles
   */
  static async handleServicesIntent() {
    try {
      const services = getAvailableServices();
      const businessHours = getBusinessHoursFormatted();
      
      let servicesText = '🚗 SERVICIOS DISPONIBLES:\n\n';
      services.forEach((service, index) => {
        servicesText += `${index + 1}. ${service.name}\n`;
        servicesText += `   📝 ${service.description}\n`;
        servicesText += `   ⏱️ Duración: ${service.duration} minutos\n`;
        servicesText += `   💰 Precio: $${service.price.toLocaleString()}\n\n`;
      });
      
      servicesText += `\n🕐 HORARIOS DE ATENCIÓN:\n${businessHours}\n\n`;
      servicesText += `💡 Para agendar una cita, solo dime:\n`;
      servicesText += `- Tu nombre\n`;
      servicesText += `- La dirección donde se realizará el servicio\n`;
      servicesText += `- La fecha y hora deseada\n`;
      servicesText += `- El servicio que necesitas\n\n`;
      servicesText += `¡Estaré encantado de ayudarte! 😊`;
      
      return {
        success: true,
        message: servicesText,
        services: services
      };
    } catch (error) {
      console.error('Error al obtener servicios:', error);
      return {
        success: false,
        error: 'Lo siento, no pude obtener la información de servicios en este momento.'
      };
    }
  }

  /**
   * Obtiene el contexto del calendario para el agente de IA
   */
  static async getCalendarContext(whatsappNumber) {
    try {
      // Obtener citas del usuario y citas generales próximas
      const userAppointments = await Appointment.findByWhatsAppNumber(whatsappNumber);
      const allAppointments = await Appointment.findAll();
      
      // Combinar y limitar a las próximas 10 citas
      const upcoming = [...userAppointments, ...allAppointments]
        .filter(apt => apt.status === 'scheduled')
        .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
        .slice(0, 10);

      return upcoming;
    } catch (error) {
      console.error('Error al obtener contexto del calendario:', error);
      return [];
    }
  }
}

module.exports = AIService;

