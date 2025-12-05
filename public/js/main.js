// === SISTEMA DE TRADUCCIONES ===

const translations = {
  es: {
    title: 'Actualizar fecha de viaje en CSV',
    languageLabel: 'Idioma:',
    section1Title: '1. Cargar archivo CSV',
    uploadButton: 'Cargar archivo',
    uploadPreviewTitle: 'Vista previa original',
    section2Title: '2. Seleccionar nueva fecha de viaje y procesar',
    newDateLabel: 'Nueva fecha de viaje:',
    processButton: 'Actualizar fecha',
    processPreviewTitle: 'Vista previa procesada',
    downloadLink: 'Descargar archivo CSV procesado',

    // Mensajes de estado
    msgNoFile: 'Por favor selecciona un archivo CSV.',
    msgUploading: 'Cargando archivo...',
    msgUploadOk: 'Archivo cargado correctamente.',
    msgUploadError: 'Error en la carga del archivo.',
    msgNeedCsv: 'Primero debes cargar un archivo CSV.',
    msgNeedDate: 'Selecciona una nueva fecha de viaje.',
    msgProcessing: 'Procesando viajes...',
    msgProcessOk: 'Fechas actualizadas correctamente.',
    msgProcessError: 'Error al procesar las fechas.',
    msgNoData: 'No hay datos para mostrar.',
    msgShowingFirst: (shown, total) =>
      `Mostrando solo las primeras ${shown} filas de ${total} viajes.`,

    // Conteos
    tripsCount: (n) => `${n} viajes`
  },
  en: {
    title: 'Update trip date in CSV',
    languageLabel: 'Language:',
    section1Title: '1. Upload CSV file',
    uploadButton: 'Upload file',
    uploadPreviewTitle: 'Original preview',
    section2Title: '2. Select new trip date and process',
    newDateLabel: 'New trip date:',
    processButton: 'Assign new date',
    processPreviewTitle: 'Processed preview',
    downloadLink: 'Download processed CSV file',

    // Messages
    msgNoFile: 'Please select a CSV file.',
    msgUploading: 'Uploading file...',
    msgUploadOk: 'File uploaded successfully.',
    msgUploadError: 'Error while uploading file.',
    msgNeedCsv: 'You must upload a CSV file first.',
    msgNeedDate: 'Please select a new trip date.',
    msgProcessing: 'Processing trips...',
    msgProcessOk: 'Dates updated successfully.',
    msgProcessError: 'Error while processing dates.',
    msgNoData: 'No data to display.',
    msgShowingFirst: (shown, total) =>
      `Showing only the first ${shown} rows out of ${total} trips.`,

    // Counts
    tripsCount: (n) => `${n} trips`
  }
};

let currentLang = 'es';
let lastUploadRowCount = 0;
let lastProcessRowCount = 0;

// Aplica las traducciones a los textos estáticos
function applyTranslations() {
  const t = translations[currentLang];

  document.getElementById('txtTitle').textContent = t.title;
  document.getElementById('txtLanguageLabel').textContent = t.languageLabel;
  document.getElementById('txtSection1Title').textContent = t.section1Title;
  document.getElementById('uploadButton').textContent = t.uploadButton;
  document.getElementById('txtUploadPreviewTitle').textContent =
    t.uploadPreviewTitle;
  document.getElementById('txtSection2Title').textContent = t.section2Title;
  document.getElementById('txtNewDateLabel').textContent = t.newDateLabel;
  document.getElementById('processButton').textContent = t.processButton;
  document.getElementById('txtProcessPreviewTitle').textContent =
    t.processPreviewTitle;
  document.getElementById('downloadLink').textContent = t.downloadLink;

  // Actualizar conteos si ya había datos cargados/procesados
  const uploadCount = document.getElementById('uploadCount');
  const processCount = document.getElementById('processCount');

  if (lastUploadRowCount > 0) {
    uploadCount.textContent = t.tripsCount(lastUploadRowCount);
  }

  if (lastProcessRowCount > 0) {
    processCount.textContent = t.tripsCount(lastProcessRowCount);
  }
}

function setLanguage(lang) {
  currentLang = lang;
  applyTranslations();

  // Actualizar estado visual de los botones
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    if (btn.dataset.lang === lang) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// === RENDERIZADO DE TABLA ===

function renderTable(containerId, headers, rows, maxRows = 7) {
  const container = document.getElementById(containerId);
  const t = translations[currentLang];
  container.innerHTML = '';

  if (!headers || headers.length === 0 || !rows || rows.length === 0) {
    container.innerHTML = `<p>${t.msgNoData}</p>`;
    return;
  }

  const table = document.createElement('table');

  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  headers.forEach((h) => {
    const th = document.createElement('th');
    th.textContent = h;
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);

  const tbody = document.createElement('tbody');
  rows.slice(0, maxRows).forEach((row) => {
    const tr = document.createElement('tr');
    headers.forEach((h) => {
      const td = document.createElement('td');
      td.textContent = row[h] !== undefined && row[h] !== null ? row[h] : '';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);
  container.appendChild(table);

  if (rows.length > maxRows) {
    const note = document.createElement('p');
    note.className = 'small-note';
    note.textContent = t.msgShowingFirst(maxRows, rows.length);
    container.appendChild(note);
  }
}

// === LÓGICA PRINCIPAL ===

document.addEventListener('DOMContentLoaded', () => {
  const uploadForm = document.getElementById('uploadForm');
  const uploadStatus = document.getElementById('uploadStatus');
  const uploadCount = document.getElementById('uploadCount');
  const processStatus = document.getElementById('processStatus');
  const processCount = document.getElementById('processCount');
  const processButton = document.getElementById('processButton');
  const downloadLink = document.getElementById('downloadLink');
  const newDateInput = document.getElementById('newDate');

  let csvLoaded = false;

  // Idioma por defecto ES
  setLanguage('es');

  // Listener para botones de idioma
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      setLanguage(lang);
    });
  });

  // Subir CSV
  uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const t = translations[currentLang];
    const fileInput = document.getElementById('csvFileInput');

    if (!fileInput.files || fileInput.files.length === 0) {
      uploadStatus.textContent = t.msgNoFile;
      uploadStatus.className = 'status-message error';
      return;
    }

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);

    uploadStatus.textContent = t.msgUploading;
    uploadStatus.className = 'status-message';

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || t.msgUploadError);
      }

      csvLoaded = true;
      uploadStatus.textContent = t.msgUploadOk;
      uploadStatus.className = 'status-message success';

      lastUploadRowCount = data.rowCount;
      uploadCount.textContent = t.tripsCount(data.rowCount);

      renderTable('uploadPreview', data.headers, data.rows);

      // Limpiar estado de procesado previo
      processStatus.textContent = '';
      processStatus.className = 'status-message';
      processCount.textContent = '';
      document.getElementById('processPreview').innerHTML = '';
      downloadLink.style.display = 'none';
      lastProcessRowCount = 0;
    } catch (err) {
      console.error(err);
      uploadStatus.textContent = err.message;
      uploadStatus.className = 'status-message error';
      uploadCount.textContent = '';
      document.getElementById('uploadPreview').innerHTML = '';
      lastUploadRowCount = 0;
    }
  });

  // Procesar fechas
  processButton.addEventListener('click', async () => {
    const t = translations[currentLang];

    processStatus.textContent = '';
    processStatus.className = 'status-message';
    processCount.textContent = '';

    if (!csvLoaded) {
      processStatus.textContent = t.msgNeedCsv;
      processStatus.className = 'status-message error';
      return;
    }

    const newDate = newDateInput.value; // formato YYYY-MM-DD (HTML date)
    if (!newDate) {
      processStatus.textContent = t.msgNeedDate;
      processStatus.className = 'status-message error';
      return;
    }

    try {
      processStatus.textContent = t.msgProcessing;
      processStatus.className = 'status-message';

      const res = await fetch('/api/process-date', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newDate })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || t.msgProcessError);
      }

      processStatus.textContent = t.msgProcessOk;
      processStatus.className = 'status-message success';

      lastProcessRowCount = data.rowCount;
      processCount.textContent = t.tripsCount(data.rowCount);

      renderTable('processPreview', data.headers, data.rows);

      // Mostrar link de descarga
      downloadLink.style.display = 'inline-block';
    } catch (err) {
      console.error(err);
      processStatus.textContent = err.message;
      processStatus.className = 'status-message error';
      processCount.textContent = '';
      document.getElementById('processPreview').innerHTML = '';
      downloadLink.style.display = 'none';
      lastProcessRowCount = 0;
    }
  });
});
