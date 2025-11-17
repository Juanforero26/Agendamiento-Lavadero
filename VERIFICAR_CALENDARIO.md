# 🔍 Verificar que las Citas se Reflejen en Google Calendar

Si las citas no aparecen en Google Calendar, sigue estos pasos:

## ✅ Paso 1: Verificar el Calendar ID

El sistema está usando el Calendar ID configurado en `.env`:
- Si es `primary`, usa tu calendario principal
- Si es un email (ej: `panaderiadelimasa@gmail.com`), usa ese calendario específico

**Verifica en tu `.env`:**
```env
GOOGLE_CALENDAR_ID=panaderiadelimasa@gmail.com
```

## ✅ Paso 2: Verificar que el Calendario esté Compartido

1. **Abre Google Calendar:** https://calendar.google.com/
2. **Ve a Settings (Configuración):**
   - Haz clic en el engranaje ⚙️
   - Selecciona "Settings"
3. **Selecciona el calendario correcto** en "Settings for my calendars"
4. **Ve a "Share with specific people"**
5. **Verifica que el email de la Service Account esté en la lista:**
   - El email se encuentra en tu archivo JSON de credenciales
   - Ejemplo: `calendar-bot-745@poc-interprete-panaderia.iam.gserviceaccount.com`
6. **Asegúrate de que tenga permisos:**
   - ✅ "Make changes to events" (mínimo necesario)
   - O "Make changes and manage sharing" (más permisos)

## ✅ Paso 3: Verificar los Logs del Servidor

Cuando agendes una cita, deberías ver en los logs:

```
📅 Creando evento en Google Calendar: { ... }
✅ Evento creado exitosamente: { id: '...', htmlLink: '...' }
✅ Cita creada en Google Calendar: { ... }
```

Si ves errores, revisa:
- Que la Service Account tenga permisos
- Que el Calendar ID sea correcto
- Que Google Calendar API esté habilitada

## ✅ Paso 4: Verificar en Google Calendar

1. **Abre Google Calendar:** https://calendar.google.com/
2. **Asegúrate de estar viendo el calendario correcto:**
   - En la barra lateral, verifica que el calendario esté visible (checkbox marcado)
   - Si usas un calendario específico, asegúrate de seleccionarlo
3. **Busca las citas:**
   - Las citas deberían aparecer inmediatamente
   - Verifica la fecha y hora correctas

## ✅ Paso 5: Probar Crear una Cita Manualmente

Ejecuta este comando para probar:

```bash
node -e "
require('dotenv').config();
const { initializeGoogleCalendar } = require('./src/config/googleCalendar');
const Appointment = require('./src/models/Appointment');
const moment = require('moment');

(async () => {
  try {
    await initializeGoogleCalendar();
    const tomorrow = moment().add(1, 'day').format('YYYY-MM-DD');
    const startTime = moment(\`\${tomorrow} 15:00\`).toISOString();
    const endTime = moment(\`\${tomorrow} 16:00\`).toISOString();
    
    const appointment = await Appointment.create({
      whatsapp_number: '1234567890',
      customer_name: 'Prueba Manual',
      service_type: 'Prueba',
      start_time: startTime,
      end_time: endTime,
      notes: 'Cita de prueba'
    });
    
    console.log('✅ Cita creada:', appointment.id);
    console.log('🔗 Link:', appointment.htmlLink || 'N/A');
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
})();
"
```

Si esto funciona, el problema puede estar en el frontend o en cómo se procesan los mensajes.

## 🐛 Problemas Comunes

### Error: "Calendar not found"
- Verifica que el `GOOGLE_CALENDAR_ID` sea correcto
- Asegúrate de que el calendario exista

### Error: "Insufficient Permission"
- Verifica que el calendario esté compartido con la Service Account
- Asegúrate de que tenga permisos de "Make changes to events"

### Las citas se crean pero no aparecen
- Verifica que estés viendo el calendario correcto en Google Calendar
- Asegúrate de que el calendario esté visible (checkbox marcado)
- Verifica que la fecha de la cita no esté en el pasado

### No se ven los logs de creación
- Verifica que el servidor esté corriendo
- Revisa la consola donde ejecutaste `npm run dev`

---

Si después de seguir estos pasos aún no ves las citas, revisa los logs del servidor para ver errores específicos.

