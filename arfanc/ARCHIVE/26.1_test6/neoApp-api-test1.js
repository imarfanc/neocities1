const VISITS_FILE = 'neoApp-visits.json';
const THIS_PAGE = 'neoApp-api-test1.html';

const state = {
  currentFile: null,
};

const elements = {
  statusDot: document.getElementById('statusDot'),
  statusText: document.getElementById('statusText'),
  notifications: document.getElementById('notifications'),
  createForm: document.getElementById('createForm'),
  createFilename: document.getElementById('createFilename'),
  createContent: document.getElementById('createContent'),
  fileList: document.getElementById('fileList'),
  emptyState: document.getElementById('emptyState'),
  refreshBtn: document.getElementById('refreshBtn'),
  readForm: document.getElementById('readForm'),
  readFilename: document.getElementById('readFilename'),
  loadUpdateBtn: document.getElementById('loadUpdateBtn'),
  updateForm: document.getElementById('updateForm'),
  updateFilename: document.getElementById('updateFilename'),
  updateContent: document.getElementById('updateContent'),
  updateBtn: document.getElementById('updateBtn'),
  deleteBtn: document.getElementById('deleteBtn'),
  fileContent: document.getElementById('fileContent'),
};

function setStatus(status, text) {
  elements.statusDot.className = 'status-dot ' + status;
  elements.statusText.textContent = text;
}

function showNotification(message, type) {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()">✕</button>
  `;
  elements.notifications.appendChild(notification);
  setTimeout(() => notification.remove(), 5000);
}

async function incrementVisit() {
  try {
    const file = await readFile(VISITS_FILE);
    const visits = JSON.parse(file.content);
    visits[THIS_PAGE] = (visits[THIS_PAGE] || 0) + 1;
    await updateFile(VISITS_FILE, JSON.stringify(visits));
  } catch (error) {
    const visits = {};
    visits[THIS_PAGE] = 1;
    await createFile(VISITS_FILE, JSON.stringify(visits));
  }
}

async function loadFiles() {
  try {
    const files = await listFiles();
    renderFiles(files);
    setStatus('connected', 'CONNECTED');
  } catch (error) {
    setStatus('error', 'ERROR');
    showNotification(error.message, 'error');
  }
}

function renderFiles(files) {
  elements.fileList.innerHTML = '';
  
  if (files.length === 0) {
    elements.emptyState.style.display = 'block';
    return;
  }
  
  elements.emptyState.style.display = 'none';
  
  files.forEach(file => {
    const li = document.createElement('li');
    li.className = 'file-item';
    li.innerHTML = `
      <div class="file-info">
        <div class="file-name">${file.filename}</div>
        <div class="file-meta">Created: ${new Date(file.created_at).toLocaleString()}</div>
      </div>
      <div class="file-actions">
        <button class="secondary" data-action="read" data-filename="${file.filename}">Read</button>
        <button class="secondary" data-action="load" data-filename="${file.filename}">Edit</button>
      </div>
    `;
    elements.fileList.appendChild(li);
  });
}

elements.createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const filename = elements.createFilename.value.trim();
  const content = elements.createContent.value;
  
  try {
    await createFile(filename, content);
    showNotification(`File "${filename}" created successfully`, 'success');
    elements.createForm.reset();
    loadFiles();
  } catch (error) {
    showNotification(error.message, 'error');
  }
});

elements.refreshBtn.addEventListener('click', loadFiles);

elements.readForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const filename = elements.readFilename.value.trim();
  
  try {
    const file = await readFile(filename);
    elements.fileContent.textContent = file.content;
    showNotification(`File "${filename}" loaded`, 'success');
  } catch (error) {
    showNotification(error.message, 'error');
  }
});

elements.loadUpdateBtn.addEventListener('click', async () => {
  const filename = elements.readFilename.value.trim();
  
  try {
    const file = await readFile(filename);
    state.currentFile = file;
    elements.updateFilename.value = file.filename;
    elements.updateContent.value = file.content;
    elements.updateBtn.disabled = false;
    elements.deleteBtn.disabled = false;
    elements.fileContent.textContent = file.content;
    showNotification(`File "${filename}" loaded for editing`, 'success');
  } catch (error) {
    showNotification(error.message, 'error');
  }
});

elements.fileList.addEventListener('click', async (e) => {
  if (e.target.tagName !== 'BUTTON') return;
  
  const action = e.target.dataset.action;
  const filename = e.target.dataset.filename;
  
  if (action === 'read') {
    try {
      const file = await readFile(filename);
      elements.readFilename.value = filename;
      elements.fileContent.textContent = file.content;
      showNotification(`File "${filename}" loaded`, 'success');
    } catch (error) {
      showNotification(error.message, 'error');
    }
  } else if (action === 'load') {
    try {
      const file = await readFile(filename);
      state.currentFile = file;
      elements.updateFilename.value = file.filename;
      elements.updateContent.value = file.content;
      elements.updateBtn.disabled = false;
      elements.deleteBtn.disabled = false;
      elements.fileContent.textContent = file.content;
      showNotification(`File "${filename}" loaded for editing`, 'success');
    } catch (error) {
      showNotification(error.message, 'error');
    }
  }
});

elements.updateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.currentFile) return;
  
  const content = elements.updateContent.value;
  
  try {
    await updateFile(state.currentFile.filename, content);
    showNotification(`File "${state.currentFile.filename}" updated successfully`, 'success');
    loadFiles();
  } catch (error) {
    showNotification(error.message, 'error');
  }
});

elements.deleteBtn.addEventListener('click', async () => {
  if (!state.currentFile) return;
  
  if (!confirm(`Are you sure you want to delete "${state.currentFile.filename}"?`)) return;
  
  try {
    await deleteFile(state.currentFile.filename);
    showNotification(`File "${state.currentFile.filename}" deleted successfully`, 'success');
    state.currentFile = null;
    elements.updateFilename.value = '';
    elements.updateContent.value = '';
    elements.updateBtn.disabled = true;
    elements.deleteBtn.disabled = true;
    elements.fileContent.textContent = 'No content loaded';
    loadFiles();
  } catch (error) {
    showNotification(error.message, 'error');
  }
});

incrementVisit();
loadFiles();
