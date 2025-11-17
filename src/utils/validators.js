const moment = require('moment');

/**
 * Valida el formato de fecha y hora
 * @param {string} dateTime - Fecha y hora en formato YYYY-MM-DD HH:MM
 * @returns {boolean} - True si es válido
 */
const isValidDateTime = (dateTime) => {
  return moment(dateTime, 'YYYY-MM-DD HH:mm', true).isValid();
};

/**
 * Valida el formato de fecha
 * @param {string} date - Fecha en formato YYYY-MM-DD
 * @returns {boolean} - True si es válido
 */
const isValidDate = (date) => {
  return moment(date, 'YYYY-MM-DD', true).isValid();
};

/**
 * Valida el formato de hora
 * @param {string} time - Hora en formato HH:MM
 * @returns {boolean} - True si es válido
 */
const isValidTime = (time) => {
  return moment(time, 'HH:mm', true).isValid();
};

/**
 * Valida que una fecha no sea en el pasado
 * @param {string} dateTime - Fecha y hora
 * @returns {boolean} - True si es en el futuro
 */
const isFutureDateTime = (dateTime) => {
  return moment(dateTime).isAfter(moment());
};

/**
 * Valida un número de teléfono (formato básico)
 * @param {string} phoneNumber - Número de teléfono
 * @returns {boolean} - True si es válido
 */
const isValidPhoneNumber = (phoneNumber) => {
  // Remover caracteres especiales y verificar que tenga al menos 10 dígitos
  const digits = phoneNumber.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
};

/**
 * Normaliza un número de teléfono
 * @param {string} phoneNumber - Número de teléfono
 * @returns {string} - Número normalizado
 */
const normalizePhoneNumber = (phoneNumber) => {
  return phoneNumber.replace(/\D/g, '');
};

/**
 * Valida que un rango de tiempo sea válido
 * @param {string} startTime - Hora de inicio
 * @param {string} endTime - Hora de fin
 * @returns {boolean} - True si el rango es válido
 */
const isValidTimeRange = (startTime, endTime) => {
  const start = moment(startTime);
  const end = moment(endTime);
  return end.isAfter(start);
};

/**
 * Extrae fecha y hora de un string usando múltiples formatos
 * @param {string} dateTimeString - String con fecha y hora
 * @returns {Object|null} - Objeto con date y time, o null si no se puede parsear
 */
const parseDateTime = (dateTimeString) => {
  // Intentar múltiples formatos
  const formats = [
    'YYYY-MM-DD HH:mm',
    'DD/MM/YYYY HH:mm',
    'MM/DD/YYYY HH:mm',
    'YYYY-MM-DD',
    'DD/MM/YYYY',
    'MM/DD/YYYY'
  ];

  for (const format of formats) {
    const parsed = moment(dateTimeString, format, true);
    if (parsed.isValid()) {
      return {
        date: parsed.format('YYYY-MM-DD'),
        time: parsed.format('HH:mm'),
        datetime: parsed.format('YYYY-MM-DD HH:mm')
      };
    }
  }

  return null;
};

module.exports = {
  isValidDateTime,
  isValidDate,
  isValidTime,
  isFutureDateTime,
  isValidPhoneNumber,
  normalizePhoneNumber,
  isValidTimeRange,
  parseDateTime
};

