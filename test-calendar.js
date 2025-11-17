/**
 * Script de diagnóstico para Google Calendar
 */

require('dotenv').config();
const { initializeGoogleCalendar, getCalendarId } = require('./src/config/googleCalendar');
const Appointment = require('./src/models/Appointment');
const moment = require('moment');

async function testCalendar() {
  try {
    console.log('🔍 DIAGNÓSTICO DE GOOGLE CALENDAR\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // 1. Inicializar
    console.log('1️⃣  Inicializando Google Calendar...');
    await initializeGoogleCalendar();
    const calendarId = getCalendarId();
    console.log('   ✅ Conectado');
    console.log('   📅 Calendar ID:', calendarId);
    console.log('');

    // 2. Crear cita de prueba
    console.log('2️⃣  Creando cita de prueba...');
    const tomorrow = moment().add(1, 'day');
    const startTime = tomorrow.clone().hour(15).minute(0).second(0).toISOString();
    const endTime = tomorrow.clone().hour(16).minute(0).second(0).toISOString();

    const testAppointment = await Appointment.create({
      whatsapp_number: '1234567890',
      customer_name: 'Test - ' + moment().format('DD/MM HH:mm'),
      service_type: 'Prueba del Sistema',
      start_time: startTime,
      end_time: endTime,
      notes: 'Cita de prueba creada el ' + moment().format('DD/MM/YYYY HH:mm')
    });

    console.log('   ✅ Cita creada');
    console.log('   🆔 ID:', testAppointment.id);
    console.log('   📅 Fecha:', moment(testAppointment.start_time).format('DD/MM/YYYY HH:mm'));
    console.log('   👤 Cliente:', testAppointment.customer_name);
    console.log('');

    // 3. Buscar la cita
    console.log('3️⃣  Buscando la cita creada...');
    const found = await Appointment.findById(testAppointment.id);
    if (found) {
      console.log('   ✅ Cita encontrada');
      console.log('   📊 Estado:', found.status);
    } else {
      console.log('   ❌ Cita NO encontrada');
    }
    console.log('');

    // 4. Listar todas las citas
    console.log('4️⃣  Listando todas las citas (próximos 30 días)...');
    const startDate = moment().format('YYYY-MM-DD');
    const endDate = moment().add(30, 'days').format('YYYY-MM-DD');
    const allAppointments = await Appointment.findByDateRange(startDate, endDate);
    
    console.log('   📊 Total de citas:', allAppointments.length);
    if (allAppointments.length > 0) {
      console.log('');
      allAppointments.slice(0, 5).forEach((apt, index) => {
        console.log(`   ${index + 1}. ${apt.service_type || 'Servicio'}`);
        console.log(`      👤 ${apt.customer_name || 'N/A'} | 📅 ${moment(apt.start_time).format('DD/MM/YYYY HH:mm')}`);
      });
      if (allAppointments.length > 5) {
        console.log(`   ... y ${allAppointments.length - 5} más`);
      }
    }
    console.log('');

    // 5. Verificar permisos
    console.log('5️⃣  Verificación de permisos...');
    console.log('   💡 Asegúrate de que el calendario esté compartido con:');
    const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_PATH 
      ? require('fs').readFileSync(process.env.GOOGLE_SERVICE_ACCOUNT_PATH, 'utf8')
      : 'N/A';
    
    if (serviceAccountEmail !== 'N/A') {
      try {
        const key = JSON.parse(serviceAccountEmail);
        console.log('   📧', key.client_email);
      } catch (e) {
        console.log('   ⚠️  No se pudo leer el email de la Service Account');
      }
    }
    console.log('   🔑 Permisos necesarios: "Make changes to events"');
    console.log('');

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Diagnóstico completado');
    console.log('');
    console.log('💡 Si las citas se crean pero no las ves en Google Calendar:');
    console.log('   1. Verifica que estés viendo el calendario correcto:', calendarId);
    console.log('   2. Asegúrate de que el calendario esté visible (checkbox marcado)');
    console.log('   3. Verifica que el calendario esté compartido con la Service Account');
    console.log('   4. Revisa la zona horaria - las citas se crean en UTC');
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ ERROR EN EL DIAGNÓSTICO\n');
    console.error('Mensaje:', error.message);
    if (error.code) {
      console.error('Código:', error.code);
    }
    if (error.response) {
      console.error('Detalles:', JSON.stringify(error.response.data, null, 2));
    }
    console.error('\nStack:', error.stack);
    process.exit(1);
  }
}

testCalendar();

