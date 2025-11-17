# Sistema de Agendamiento Automático - Lavado de Carros a Domicilio

Sistema inteligente de agendamiento de citas que utiliza un agente de IA conversacional (OpenAI GPT-4) para gestionar el calendario de un servicio de lavado de carros a domicilio. Incluye un frontend React que simula una interfaz tipo WhatsApp para interactuar con el sistema.

## 🚀 Características

- **Agendamiento de citas**: Los usuarios pueden agendar citas mediante conversación natural
- **Cancelación de citas**: Cancelación de citas existentes
- **Edición de citas**: Modificación de citas ya agendadas
- **Consulta de calendario**: Respuestas a preguntas sobre la agenda
- **Consulta de servicios**: Información sobre servicios disponibles, precios y horarios
- **Prevención de sobreagendamiento**: El sistema valida que no haya conflictos de horario
- **Validación de horarios**: Restricción de citas a horarios de atención
- **Agente de IA conversacional**: Utiliza OpenAI GPT-4 para entender y responder de manera natural
- **Frontend React**: Interfaz tipo WhatsApp para interactuar con el sistema
- **Múltiples usuarios**: Sistema de identificación por número de teléfono

## 📋 Requisitos Previos

- Node.js 18 o superior
- API Key de OpenAI
- Cuenta de Google Cloud Platform con Google Calendar API habilitada
- Service Account de Google Cloud

## 🛠️ Instalación

1. **Clonar el repositorio**:
```bash
git clone <url-del-repositorio>
cd Taller3
```

2. **Instalar dependencias del backend**:
```bash
npm install
```

3. **Instalar dependencias del frontend**:
```bash
cd frontend
npm install
cd ..
```

4. **Configurar variables de entorno**:
```bash
cp .env.example .env
```

Editar el archivo `.env` con tus credenciales:

```env
PORT=3000
OPENAI_API_KEY=tu_openai_api_key
OPENAI_MODEL=gpt-4

# Google Calendar
GOOGLE_SERVICE_ACCOUNT_PATH=./config/service-account-key.json
GOOGLE_CALENDAR_ID=tu_calendar_id@gmail.com
TIMEZONE=America/Bogota
```

**📅 Importante:** Consulta la documentación de Google Calendar para configurar el Service Account y compartir el calendario.

## 🏃 Ejecución Local

### Backend:
```bash
npm run dev
```

El servidor estará disponible en `http://localhost:3000`

### Frontend:
```bash
cd frontend
npm run dev
```

El frontend estará disponible en `http://localhost:5173` (o el puerto que Vite asigne)

## 📅 Google Calendar

El proyecto utiliza **Google Calendar** para almacenar y gestionar las citas. Todas las citas se sincronizan automáticamente con tu calendario de Google.

### Características:

- ✅ Sincronización en tiempo real con Google Calendar
- ✅ Prevención de conflictos de horario
- ✅ Acceso desde cualquier dispositivo
- ✅ Integración con otras aplicaciones de Google

### Configuración:

1. Crear un proyecto en Google Cloud Platform
2. Habilitar Google Calendar API
3. Crear una Service Account
4. Descargar las credenciales JSON
5. Compartir el calendario con el email de la Service Account
6. Configurar `GOOGLE_SERVICE_ACCOUNT_PATH` y `GOOGLE_CALENDAR_ID` en `.env`

## 🚗 Servicios Disponibles

El sistema ofrece los siguientes servicios de lavado de carros:

1. **Lavado básico** (30 min) - $25,000
2. **Lavado completo** (60 min) - $45,000
3. **Lavado premium** (90 min) - $70,000
4. **Lavado express** (20 min) - $15,000
5. **Encerado** (45 min) - $35,000
6. **Limpieza de motor** (40 min) - $30,000

## 🕐 Horarios de Atención

- **Lunes a Viernes**: 08:00 - 18:00
- **Sábado**: 09:00 - 16:00
- **Domingo**: Cerrado

## 🤖 Uso del Sistema

Los usuarios pueden interactuar con el sistema a través del frontend. El agente de IA entiende intenciones como:

### Consultar servicios:
```
Usuario: "¿Qué servicios ofreces?"
Bot: [Lista completa de servicios con precios y descripciones]
```

### Agendar una cita:
```
Usuario: "Quiero agendar un lavado completo para mañana a las 2pm en Calle 123 #45-67"
Bot: "Necesito tu nombre completo"
Usuario: "Juan Pérez"
Bot: "✅ Cita agendada exitosamente..."
```

### Consultar citas:
```
Usuario: "¿Tengo alguna cita esta semana?"
Bot: "Tus citas programadas:
1. Lavado completo - 20/11/2025 14:00 a 15:00"
```

### Cancelar una cita:
```
Usuario: "Quiero cancelar mi cita de lavado completo"
Bot: "Cita cancelada exitosamente..."
```

## 📁 Estructura del Proyecto

```
Taller3/
├── server.js                 # Servidor principal
├── package.json              # Dependencias del backend
├── .env.example              # Ejemplo de variables de entorno
├── .gitignore
├── README.md
├── src/
│   ├── config/
│   │   ├── openai.js         # Configuración de OpenAI
│   │   ├── googleCalendar.js # Configuración de Google Calendar
│   │   └── businessConfig.js # Configuración de servicios y horarios
│   ├── services/
│   │   ├── aiService.js      # Servicio de IA
│   │   ├── calendarService.js # Servicio de calendario
│   │   └── messageService.js # Servicio de mensajes
│   ├── models/
│   │   └── Appointment.js    # Modelo de citas
│   └── routes/
│       └── api.js            # Rutas de la API
└── frontend/
    ├── src/
    │   ├── App.jsx           # Componente principal
    │   ├── App.css           # Estilos
    │   └── main.jsx          # Punto de entrada
    ├── package.json          # Dependencias del frontend
    └── vite.config.js        # Configuración de Vite
```

## 🔒 Seguridad

- **Tokens**: Nunca compartas tus tokens de API. Mantén el archivo `.env` fuera del control de versiones.
- **Service Account**: Mantén las credenciales de Google Calendar seguras y fuera del repositorio.
- **HTTPS**: Asegúrate de usar HTTPS en producción.

## 🧪 Pruebas

El sistema incluye un frontend React que simula una interfaz tipo WhatsApp para probar todas las funcionalidades localmente.

### Características del Frontend:

- Interfaz tipo WhatsApp
- Identificación por número de teléfono
- Visualización de citas agendadas
- Chat en tiempo real con el agente de IA

## 📝 Notas

- El sistema utiliza **Google Calendar** para almacenar las citas, lo que permite sincronización en tiempo real y acceso desde cualquier dispositivo.
- El historial de conversaciones se almacena en memoria. Para producción, considera usar Redis o una base de datos.
- Asegúrate de tener suficiente crédito en tu cuenta de OpenAI para las llamadas a la API.
- Las citas se crean directamente en Google Calendar, por lo que puedes verlas y gestionarlas desde la aplicación de Google Calendar.
- El sistema valida automáticamente que las citas estén dentro del horario de atención.

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia ISC.

## 🆘 Soporte

Si encuentras algún problema o tienes preguntas, por favor abre un issue en el repositorio.

---

Desarrollado con ❤️ usando Node.js, Express, React, OpenAI y Google Calendar API
