// Copied from src/notes.js - manages notes with fallback to localStorage. The backend calls will fail on a static host but the UI still works with the local fallback.
// ... existing code ...
/**
 * Notes Management System
 * Handles note editing and storage using Val Town blob storage (calls will fail on static host but localStorage fallback still works)
 */

// Configuration
const NOTES_CONFIG = {
  TOAST_DURATION: 3000,
  STORAGE_KEYS: {
    NOTE_CONTENT: "note-content",
    NOTE_CREATED: "note-created",
    NOTE_MODIFIED: "note-modified"
  }
};

class NotesApiClient {
  async fetchNotes() {
    try {
      const response = await fetch("/api/notes");
      if (!response.ok) throw new Error("Failed to fetch notes");
      return await response.json();
    } catch (error) {
      console.error("Error fetching notes:", error);
      return null;
    }
  }

  async saveNotes(content) {
    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content })
      });
      if (!response.ok) throw new Error("Failed to save notes");
      const result = await response.json();
      return result.notes;
    } catch (error) {
      console.error("Error saving notes:", error);
      return null;
    }
  }
}

class NotesManager {
  constructor() {
    this.isEditMode = false;
    this.apiClient = new NotesApiClient();
  }

  showToast(message, type = "info") {
    const existingToast = document.querySelector(".toast");
    if (existingToast) existingToast.remove();
    const toast = document.createElement("div");
    toast.className = "toast toast-end";
    toast.innerHTML = `<div class="alert alert-${type}"><span>${message}</span></div>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), NOTES_CONFIG.TOAST_DURATION);
  }

  getStorageValue(key) {
    return localStorage.getItem(NOTES_CONFIG.STORAGE_KEYS[key]);
  }

  setStorageValue(key, value) {
    localStorage.setItem(NOTES_CONFIG.STORAGE_KEYS[key], value);
  }

  async loadNotes() {
    try {
      this.showToast("Loading notes...", "info");
      const data = await this.apiClient.fetchNotes();
      if (data) {
        this.updateNoteUI(data);
        this.saveNoteToLocalStorage(data);
        this.showToast("Notes loaded successfully!", "success");
      } else {
        this.loadNoteFromLocalStorage();
        this.showToast("Using local backup", "warning");
      }
    } catch (error) {
      this.showToast("Error loading notes", "error");
      this.loadNoteFromLocalStorage();
    }
  }

  loadNoteFromLocalStorage() {
    const noteContent = this.getStorageValue('NOTE_CONTENT') || "";
    const noteCreated = this.getStorageValue('NOTE_CREATED') || "-";
    const noteModified = this.getStorageValue('NOTE_MODIFIED') || "-";
    this.updateNoteUI({ content: noteContent, created_date: noteCreated, last_modified_date: noteModified });
  }

  updateNoteUI(data) {
    document.getElementById("note-content-view").textContent = data.content || "";
    document.getElementById("note-content-edit").value = data.content || "";
    document.getElementById("note-created").textContent = data.created_date || "-";
    document.getElementById("note-modified").textContent = data.last_modified_date || "-";
  }

  saveNoteToLocalStorage(data) {
    this.setStorageValue('NOTE_CONTENT', data.content || "");
    this.setStorageValue('NOTE_CREATED', data.created_date || "");
    this.setStorageValue('NOTE_MODIFIED', data.last_modified_date || "");
  }

  toggleEditMode() {
    this.isEditMode = !this.isEditMode;
    const viewElement = document.getElementById("note-content-view");
    const editElement = document.getElementById("note-content-edit");
    const editIcon = document.getElementById("edit-note-icon");
    if (this.isEditMode) {
      viewElement.style.display = "none";
      editElement.style.display = "block";
      editElement.focus();
      editIcon.setAttribute("data-icon", "material-symbols:close");
    } else {
      viewElement.style.display = "block";
      editElement.style.display = "none";
      editIcon.setAttribute("data-icon", "material-symbols:edit");
      viewElement.textContent = editElement.value;
    }
  }

  async saveNote() {
    const content = document.getElementById("note-content-edit").value;
    this.setStorageValue('NOTE_CONTENT', content);
    this.setStorageValue('NOTE_MODIFIED', new Date().toISOString());
    this.showToast("Saving note...", "info");
    const result = await this.apiClient.saveNotes(content);
    if (result) {
      this.updateNoteUI(result);
      this.saveNoteToLocalStorage(result);
      this.showToast("Note saved successfully!", "success");
    } else {
      this.showToast("Failed to save note to server, saved locally", "warning");
    }
    if (this.isEditMode) this.toggleEditMode();
  }

  initialize() {
    this.loadNotes();
  }
}

const notesManager = new NotesManager();

function toggleEditNote() { notesManager.toggleEditMode(); }
function saveNote() { notesManager.saveNote(); }
function initializeNotes() { notesManager.initialize(); }

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeNotes);
} else {
  initializeNotes();
} 