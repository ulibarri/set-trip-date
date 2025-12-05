const express = require('express');
const path = require('path');
const multer = require('multer');
const Papa = require('papaparse');

const app = express();
const port = 4000;
let lastProcessedDate = null;


// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Configurar EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Configuración de multer (subida en memoria)
const upload = multer({ storage: multer.memoryStorage() });

// Variables en memoria (sin base de datos)
let currentHeaders = [];
let currentData = [];           // Datos cargados desde el CSV
let lastProcessedData = [];     // Última versión procesada

// Función para formatear fecha Event Date (MM/DD/YYYY) a partir de YYYY-MM-DD
function formatEventDate(isoDate) {
  // isoDate: '2025-12-04'
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-');
  return `${month.padStart(2, '0')}/${day.padStart(2, '0')}/${year}`;
}

// Remueve cualquier subcadena "<BR", "<BR>", "<BR ..." o similares
function sanitizeSuite(value) {
  if (!value) return "";
  return String(value).replace(/<BR.*?/gi, "").trim();
}
// Función para actualizar fechas de un viaje (fila)
function updateRowDates(row, newDate) {
  // newDate: 'YYYY-MM-DD'
  const eventDateFormatted = formatEventDate(newDate);

  // Event Date
  row['Event Date'] = eventDateFormatted;

  // Trip Date
  row['Trip Date'] = newDate;

  // Pickup Time
  const pickupValue = row['Pickup Time'] ? String(row['Pickup Time']).trim() : '';
  let pickupTimePart = '00:00:00';
  if (pickupValue) {
    const parts = pickupValue.split(' ');
    // Si ya viene "YYYY-MM-DD HH:MM:SS"
    if (parts.length > 1) {
      pickupTimePart = parts.slice(1).join(' ');
    } else {
      // Si solo viene la hora
      pickupTimePart = pickupValue;
    }
  }
  row['Pickup Time'] = `${newDate} ${pickupTimePart}`;

  // Dropoff Time
  const dropoffValue = row['Dropoff Time'] ? String(row['Dropoff Time']).trim() : '';
  let dropoffTimePart = '00:00:00';
  if (dropoffValue) {
    const parts = dropoffValue.split(' ');
    if (parts.length > 1) {
      dropoffTimePart = parts.slice(1).join(' ');
    } else {
      dropoffTimePart = dropoffValue;
    }
  }
  row['Dropoff Time'] = `${newDate} ${dropoffTimePart}`;
    // Limpiar Pickup Suite y Dropoff Suite removiendo "<BR"
    row["Pickup Suite"] = sanitizeSuite(row["Pickup Suite"]);
    row["Dropoff Suite"] = sanitizeSuite(row["Dropoff Suite"]);
  return row;
}

// Ruta principal (solo una página)
app.get('/', (req, res) => {
  res.render('index');
});

// API: subir CSV
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió ningún archivo.' });
    }

    const csvString = req.file.buffer.toString('utf8');

    const parsed = Papa.parse(csvString, {
      header: true,
      skipEmptyLines: true
    });

    if (parsed.errors && parsed.errors.length > 0) {
      console.error('Errores al parsear CSV:', parsed.errors);
    }

    currentHeaders = parsed.meta.fields || [];
    currentData = parsed.data || [];
    lastProcessedData = []; // Reset

    const rowCount = currentData.length;

    return res.json({
      headers: currentHeaders,
      rows: currentData,
      rowCount
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Error al procesar el archivo CSV.' });
  }
});

// API: procesar fechas
app.post('/api/process-date', (req, res) => {
  const { newDate } = req.body;

  if (!currentData || currentData.length === 0) {
    return res.status(400).json({
      error: 'Primero debes cargar un archivo CSV.'
    });
  }

  // Validar formato básico YYYY-MM-DD
  if (!newDate || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
    return res.status(400).json({
      error: 'La fecha no es válida. Usa el formato YYYY-MM-DD.'
    });
  }

  // Procesar cada fila
  lastProcessedData = currentData.map((row) => {
    lastProcessedDate = newDate;  // Guardamos la última fecha seleccionada
    const newRow = { ...row };
    return updateRowDates(newRow, newDate);
  });
  

  const rowCount = lastProcessedData.length;

  return res.json({
    headers: currentHeaders,
    rows: lastProcessedData,
    rowCount
  });
});

// API: descargar CSV procesado
app.get('/api/download', (req, res) => {
  if (!lastProcessedData || lastProcessedData.length === 0) {
    return res
      .status(400)
      .send('No hay datos procesados. Primero procesa las fechas.');
  }

  if (!lastProcessedDate) {
    return res
      .status(400)
      .send('No se encontró la fecha procesada. Procesa el archivo antes de descargarlo.');
  }

  // Convertir YYYY-MM-DD → YYYYMMDD
  const datePrefix = lastProcessedDate.replace(/-/g, '');

  const fileName = `${datePrefix}_West_Pace_Specialty.csv`;

  const csv = Papa.unparse(lastProcessedData, {
    columns: currentHeaders
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${fileName}"`
  );
  res.send(csv);
});


// Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
