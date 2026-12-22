const CONFIG_FILE = 'neoApp-quick-notes1.config.json';
const VISITS_FILE = 'neoApp-visits.json';
const THIS_PAGE = 'neoApp-quick-notes1.html';
let DATA_FILE;

const elements = {
  notifications: document.getElementById('notifications'),
  noteContent: document.getElementById('noteContent'),
  createBtn: document.getElementById('createBtn'),
  notesContainer: document.getElementById('notesContainer'),
};

function showNotification(message, type) {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()">×</button>
  `;
  elements.notifications.appendChild(notification);
  setTimeout(() => notification.remove(), 4000);
}

async function loadConfig() {
  try {
    const config = await readFile(CONFIG_FILE);
    return JSON.parse(config.content);
  } catch (error) {
    return { dataFile: 'quick-notes-data.json' };
  }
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

function generateNoteId() {
  return `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

async function saveNotes(notes) {
  const data = { notes };
  const content = JSON.stringify(data);
  
  try {
    await createFile(DATA_FILE, content);
  } catch (error) {
    if (error.message.includes('already exists')) {
      await updateFile(DATA_FILE, content);
    } else {
      throw error;
    }
  }
}

async function loadNotes() {
  try {
    const file = await readFile(DATA_FILE);
    const data = JSON.parse(file.content);
    const notes = data.notes || [];
    
    if (notes.length === 0) {
      elements.notesContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <h3>No notes yet</h3>
          <p>Create your first note above to get started</p>
        </div>
      `;
      return;
    }
    
    const sortedNotes = [...notes].sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
    renderNotes(sortedNotes);
  } catch (error) {
    elements.notesContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <h3>Failed to load notes</h3>
        <p>${error.message}</p>
      </div>
    `;
  }
}

function renderNotes(notes) {
  elements.notesContainer.innerHTML = '<div class="notes-grid" id="notesGrid"></div>';
  const notesGrid = document.getElementById('notesGrid');

  notes.forEach((note, index) => {
    const card = document.createElement('div');
    card.className = 'note-card';
    card.style.animationDelay = `${index * 0.05}s`;
    
    const displayId = note.id.replace('note_', '').slice(0, 8);
    
    card.innerHTML = `
      <div class="note-meta">
        <span class="note-date">${formatDate(note.createdAt)}</span>
        <span class="note-id">#${displayId}</span>
      </div>
      <div class="note-content">${escapeHtml(note.content)}</div>
      <div class="note-actions">
        <button class="secondary" data-action="delete" data-note-id="${note.id}">Delete</button>
      </div>
    `;
    notesGrid.appendChild(card);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function init() {
  await incrementVisit();
  const config = await loadConfig();
  DATA_FILE = config.dataFile;
  loadNotes();
}

elements.createBtn.addEventListener('click', async () => {
  const content = elements.noteContent.value.trim();
  
  if (!content) {
    showNotification('Please write something in your note', 'error');
    return;
  }

  const noteId = generateNoteId();
  const newNote = { 
    id: noteId, 
    content, 
    createdAt: new Date().toISOString() 
  };

  try {
    const notes = await loadNotes();
    notes.unshift(newNote);
    await saveNotes(notes);
    showNotification('Note saved successfully!', 'success');
    elements.noteContent.value = '';
    loadNotes();
  } catch (error) {
    showNotification(error.message, 'error');
  }
});

elements.notesContainer.addEventListener('click', async (e) => {
  if (e.target.tagName !== 'BUTTON' || e.target.dataset.action !== 'delete') return;

  const noteIdToDelete = e.target.dataset.noteId;
  const card = e.target.closest('.note-card');

  if (!confirm('Are you sure you want to delete this note?')) return;

  try {
    const notes = await loadNotes();
    const filtered = notes.filter(n => n.id !== noteIdToDelete);
    await saveNotes(filtered);
    card.style.transform = 'scale(0.9) translateY(10px)';
    card.style.opacity = '0';
    setTimeout(() => loadNotes(), 300);
    showNotification('Note deleted', 'success');
  } catch (error) {
    showNotification(error.message, 'error');
  }
});

init();
