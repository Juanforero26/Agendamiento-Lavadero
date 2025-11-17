// Almacenamiento simple de historial de conversaciones en memoria
// En producción, esto debería estar en una base de datos
const conversationHistory = new Map();

class MessageService {
  /**
   * Obtiene el historial de conversación de un usuario
   * @param {string} whatsappNumber - Número de WhatsApp
   * @param {number} maxMessages - Número máximo de mensajes a retornar
   * @returns {Array} - Historial de conversación
   */
  static getConversationHistory(whatsappNumber, maxMessages = 10) {
    const history = conversationHistory.get(whatsappNumber) || [];
    return history.slice(-maxMessages);
  }

  /**
   * Agrega un mensaje al historial de conversación
   * @param {string} whatsappNumber - Número de WhatsApp
   * @param {string} role - Rol del mensaje ('user' o 'assistant')
   * @param {string} content - Contenido del mensaje
   */
  static addToHistory(whatsappNumber, role, content) {
    if (!conversationHistory.has(whatsappNumber)) {
      conversationHistory.set(whatsappNumber, []);
    }

    const history = conversationHistory.get(whatsappNumber);
    history.push({ role, content });

    // Limitar el historial a los últimos 20 mensajes
    if (history.length > 20) {
      history.shift();
    }
  }

  /**
   * Limpia el historial de conversación de un usuario
   * @param {string} whatsappNumber - Número de WhatsApp
   */
  static clearHistory(whatsappNumber) {
    conversationHistory.delete(whatsappNumber);
  }

  /**
   * Formatea el historial para OpenAI
   * @param {string} whatsappNumber - Número de WhatsApp
   * @returns {Array} - Historial formateado
   */
  static getFormattedHistory(whatsappNumber) {
    const history = this.getConversationHistory(whatsappNumber);
    return history.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
  }
}

module.exports = MessageService;

