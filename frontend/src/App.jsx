import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import moment from 'moment';
import './App.css';

const API_URL = 'http://localhost:3000/api';

function App() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [showAppointments, setShowAppointments] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(() => {
    // Generar un número aleatorio al iniciar o usar uno guardado
    const saved = localStorage.getItem('userPhoneNumber');
    return saved || `57${Math.floor(1000000000 + Math.random() * 9000000000)}`;
  });
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Guardar número en localStorage
    localStorage.setItem('userPhoneNumber', phoneNumber);
    
    // Mensaje de bienvenida inicial
    setMessages([{
      id: Date.now(),
      text: `¡Hola! 👋 Soy tu asistente virtual para agendamiento de citas. Estás conectado como: ${phoneNumber}\n\n¿En qué puedo ayudarte?`,
      sender: 'bot',
      timestamp: new Date()
    }]);
    loadAppointments();
  }, [phoneNumber]);

  const loadAppointments = async () => {
    try {
      const response = await axios.get(`${API_URL}/appointments`, {
        params: { phoneNumber: phoneNumber }
      });
      if (response.data.success) {
        setAppointments(response.data.appointments);
      }
    } catch (error) {
      console.error('Error al cargar citas:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/messages`, {
        message: inputMessage,
        phoneNumber: phoneNumber
      });

      if (response.data.success) {
        const botMessage = {
          id: Date.now() + 1,
          text: response.data.response,
          sender: 'bot',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        
        // Recargar citas si se realizó una acción
        if (response.data.actionResult?.success) {
          loadAppointments();
        }
      }
    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: 'Lo siento, ocurrió un error al procesar tu mensaje. Por favor intenta de nuevo.',
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const clearConversation = async () => {
    try {
      await axios.post(`${API_URL}/conversation/clear`, {
        phoneNumber: phoneNumber
      });
      setMessages([{
        id: Date.now(),
        text: 'Conversación limpiada. ¿En qué puedo ayudarte?',
        sender: 'bot',
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error('Error al limpiar conversación:', error);
    }
  };

  const handlePhoneNumberChange = (e) => {
    e.preventDefault();
    const newPhone = e.target.phoneInput.value.trim();
    if (newPhone) {
      setPhoneNumber(newPhone);
      setShowPhoneInput(false);
      // Limpiar conversación al cambiar de usuario
      clearConversation();
    }
  };

  return (
    <div className="app-container">
      <div className="whatsapp-container">
        {/* Header */}
        <div className="chat-header">
          <div className="header-info">
            <div className="avatar">🤖</div>
            <div className="header-text">
              <h3>Asistente de Agendamiento</h3>
              <span className="status">En línea</span>
            </div>
          </div>
          <div className="header-actions">
            <div className="phone-badge" onClick={() => setShowPhoneInput(!showPhoneInput)} title="Cambiar número de usuario">
              📱 {phoneNumber}
            </div>
            <button 
              className="icon-button" 
              onClick={() => setShowAppointments(!showAppointments)}
              title="Ver citas"
            >
              📅
            </button>
            <button 
              className="icon-button" 
              onClick={clearConversation}
              title="Limpiar conversación"
            >
              🗑️
            </button>
          </div>
        </div>

        {/* Phone Number Input Modal */}
        {showPhoneInput && (
          <div className="phone-input-modal">
            <div className="phone-input-content">
              <h4>Cambiar Número de Usuario</h4>
              <p>Ingresa un número para simular un usuario diferente. Cada usuario solo verá sus propias citas.</p>
              <form onSubmit={handlePhoneNumberChange}>
                <input
                  type="text"
                  name="phoneInput"
                  placeholder="Ej: 573001234567"
                  defaultValue={phoneNumber}
                  className="phone-input-field"
                  autoFocus
                />
                <div className="phone-input-buttons">
                  <button type="submit" className="phone-input-btn primary">Cambiar</button>
                  <button 
                    type="button" 
                    className="phone-input-btn secondary"
                    onClick={() => setShowPhoneInput(false)}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Messages Area */}
        <div className="messages-container">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`message ${message.sender === 'user' ? 'user-message' : 'bot-message'}`}
            >
              <div className="message-bubble">
                <p>{message.text}</p>
                <span className="message-time">
                  {moment(message.timestamp).format('HH:mm')}
                </span>
              </div>
            </div>
          ))}
          {loading && (
            <div className="message bot-message">
              <div className="message-bubble">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <form className="input-container" onSubmit={sendMessage}>
          <input
            ref={inputRef}
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Escribe un mensaje..."
            className="message-input"
            disabled={loading}
          />
          <button
            type="submit"
            className="send-button"
            disabled={!inputMessage.trim() || loading}
          >
            ➤
          </button>
        </form>
      </div>

      {/* Appointments Sidebar */}
      {showAppointments && (
        <div className="appointments-sidebar">
          <div className="sidebar-header">
            <div>
              <h3>📅 Mis Citas</h3>
              <p className="sidebar-subtitle">Usuario: {phoneNumber}</p>
            </div>
            <button 
              className="close-button"
              onClick={() => setShowAppointments(false)}
            >
              ✕
            </button>
          </div>
          <div className="appointments-list">
            {appointments.length === 0 ? (
              <div className="empty-state">
                <p>No tienes citas agendadas</p>
                <p className="empty-state-hint">Agenda una cita para comenzar</p>
              </div>
            ) : (
              appointments.map((apt) => (
                <div key={apt.id} className="appointment-card">
                  <div className="appointment-header">
                    <h4>{apt.service_type || 'Servicio'}</h4>
                    <span className={`status-badge ${apt.status}`}>
                      {apt.status === 'scheduled' ? 'Programada' : 'Cancelada'}
                    </span>
                  </div>
                  <div className="appointment-details">
                    <p>📅 {moment(apt.start_time).format('DD/MM/YYYY')}</p>
                    <p>🕐 {moment(apt.start_time).format('HH:mm')} - {moment(apt.end_time).format('HH:mm')}</p>
                    {apt.customer_name && (
                      <p>👤 {apt.customer_name}</p>
                    )}
                    {apt.address && (
                      <p>📍 {apt.address}</p>
                    )}
                    {apt.notes && (
                      <p className="notes">📝 {apt.notes}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
