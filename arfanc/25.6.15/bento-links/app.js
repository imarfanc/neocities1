import { showToast } from "./ui.js";

/**
 * Firefox Launch Page - Static Version
 * Loads initial links from a bundled JSON file and then keeps
 * everything in localStorage so it can run on any static host.
 */

// -----------------------------------------------------------------------------
// Configuration & Constants
// -----------------------------------------------------------------------------
const CONFIG = {
  GRID_BREAKPOINTS: { MOBILE: 1028, TABLET: 1282 },
  GRID_COLUMNS: { DESKTOP: 8, TABLET: 4, MOBILE: 2 },
  GRID_WIDTHS: { DESKTOP: 1200, TABLET: 800, MOBILE: 400 },
  RESIZE_DEBOUNCE: 200,
  DEFAULT_LINK_PREFERENCE: "_blank",
  LOCAL_STORAGE_KEY: "links"
};

const GRID_SIZES = {
  desktop: {
    "1x1": { col: 1, row: 1 },
    "2x1": { col: 2, row: 1 },
    "2x2": { col: 2, row: 2 },
    "4x1": { col: 4, row: 1 },
    "4x2": { col: 4, row: 2 },
    "8x1": { col: 8, row: 1 }
  },
  tablet: {
    "1x1": { col: 1, row: 1 },
    "2x1": { col: 2, row: 1 },
    "2x2": { col: 2, row: 2 },
    "4x1": { col: 4, row: 1 },
    "4x2": { col: 4, row: 2 },
    "8x1": { col: 4, row: 1 }
  },
  mobile: {
    "1x1": { col: 1, row: 1 },
    "2x1": { col: 2, row: 1 },
    "2x2": { col: 2, row: 2 },
    "4x1": { col: 2, row: 1 },
    "4x2": { col: 2, row: 2 },
    "8x1": { col: 2, row: 1 }
  }
};

const CONTEXT_MENU_ITEMS = [
  {
    content: `<span class="iconify h-3 w-3 mr-2" data-icon="material-symbols:content-copy"></span>Copy Link`,
    events: { click: handleCopyLink }
  },
  {
    content: `<span class="iconify h-3 w-3 mr-2" data-icon="material-symbols:open-in-new"></span>Open in New Tab`,
    events: { click: handleOpenInNewTab }
  },
  {
    content: `<span class="iconify h-3 w-3 mr-2" data-icon="material-symbols:add"></span>Add New Link`,
    events: { click: handleAddBookmark }
  },
  {
    content: `<span class="iconify h-3 w-3 mr-2" data-icon="material-symbols:edit"></span>Edit`,
    events: { click: handleEditLink }
  },
  {
    content: `<span class="iconify h-3 w-3 mr-2" data-icon="material-symbols:delete"></span>Delete`,
    divider: "top",
    events: { click: handleDeleteLink }
  }
];

// -----------------------------------------------------------------------------
// Utility helpers
// -----------------------------------------------------------------------------
function getCurrentScreenSize() {
  const width = window.innerWidth;
  if (width <= CONFIG.GRID_BREAKPOINTS.MOBILE) return "mobile";
  if (width <= CONFIG.GRID_BREAKPOINTS.TABLET) return "tablet";
  return "desktop";
}

function createGridClasses(size, screenSize) {
  const gridSize = GRID_SIZES[screenSize][size] || GRID_SIZES[screenSize]["2x2"];
  const { col, row } = gridSize;
  const colClass = `col-span-${col}`;
  const rowClass = row > 1 ? ` row-span-${row}` : "";
  const heightClasses = { 1: "h-32", 2: "h-[272px]", 4: "h-[560px]" };
  const heightClass = heightClasses[row] || "h-32";
  return `${colClass}${rowClass} ${heightClass}`;
}

// -----------------------------------------------------------------------------
// Modal (Add / Edit Link) helpers
// -----------------------------------------------------------------------------
let editingLinkIndex = null;

function initializeLinkModal() {
  const modal = document.getElementById("link_modal");
  const form = document.getElementById("link-form");
  if (!modal || !form) return;
  form.addEventListener("submit", handleLinkFormSubmit);
}

function openLinkModal(linkData = null, index = null) {
  editingLinkIndex = index;
  const modal = document.getElementById("link_modal");
  const form = document.getElementById("link-form");
  if (!modal || !form) return;
  form.reset();
  if (linkData) {
    document.getElementById("link-title").value = linkData.title || "";
    document.getElementById("link-description").value = linkData.description || "";
    document.getElementById("link-url").value = linkData.url || "";
    document.getElementById("link-image").value = linkData.image || "";
    document.getElementById("link-size").value = linkData.size || "2x1";
    document.getElementById("link-overlay-title").checked = linkData.showTitle ?? linkData.overlay ?? false;
    document.getElementById("link-overlay-description").checked = linkData.showDescription ?? linkData.overlay ?? false;
  }
  const modalTitle = modal.querySelector("h3");
  if (modalTitle) modalTitle.textContent = linkData ? "Edit Link" : "Add New Link";
  modal.showModal();
}

async function handleLinkFormSubmit(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const linkData = {
    title: formData.get("title"),
    description: formData.get("description"),
    url: formData.get("url"),
    image: formData.get("image"),
    size: formData.get("size"),
    showTitle: formData.has("showTitle"),
    showDescription: formData.has("showDescription")
  };
  let updatedLinks;
  if (editingLinkIndex !== null) {
    updatedLinks = await updateLink(editingLinkIndex, linkData);
    if (updatedLinks) showToast("Link updated successfully!", "success");
  } else {
    updatedLinks = await addLink(linkData);
    if (updatedLinks) showToast("Link added successfully!", "success");
  }
  if (updatedLinks) {
    window.currentLinks = updatedLinks;
    renderGrid(updatedLinks);
    document.getElementById("link_modal").close();
  }
  editingLinkIndex = null;
}

// -----------------------------------------------------------------------------
// Context-menu handlers
// -----------------------------------------------------------------------------
function handleCopyLink(e) {
  e.stopPropagation();
  const card = window.__contextTarget || e.target.closest(".link-card");
  if (!card) return;
  const url = card.getAttribute("data-url");
  navigator.clipboard.writeText(url)
    .then(() => showToast("Link copied to clipboard!", "success"))
    .catch(() => showToast("Failed to copy link.", "error"));
}

function handleOpenInNewTab(e) {
  e.stopPropagation();
  const card = window.__contextTarget || e.target.closest(".link-card");
  if (!card) return;
  const url = card.getAttribute("data-url");
  window.open(url, "_blank");
}

function handleAddBookmark(e) {
  e.stopPropagation();
  openLinkModal();
}

function handleEditLink(e) {
  e.stopPropagation();
  const card = window.__contextTarget || e.target.closest(".link-card");
  if (!card) return;
  const index = parseInt(card.getAttribute("data-index"));
  const linkData = window.currentLinks[index];
  if (linkData) openLinkModal(linkData, index);
}

async function handleDeleteLink(e) {
  e.stopPropagation();
  const card = window.__contextTarget || e.target.closest(".link-card");
  if (!card) return;
  const index = parseInt(card.getAttribute("data-index"));
  const linkData = window.currentLinks[index];
  if (linkData && confirm(`Delete "${linkData.title}"?`)) {
    const updatedLinks = await deleteLink(index);
    if (updatedLinks) {
      window.currentLinks = updatedLinks;
      renderGrid(updatedLinks);
      showToast("Link deleted!", "success");
    }
  }
}

// -----------------------------------------------------------------------------
// Grid rendering
// -----------------------------------------------------------------------------
function renderGrid(links) {
  const screenSize = getCurrentScreenSize();
  const html = links.map((link, index) => {
    const { title, description, url, image, size, showTitle = false, showDescription = false, overlay } = link;
    const displayTitle = showTitle || overlay;
    const displayDescription = showDescription || overlay;
    const hasOverlay = displayTitle || displayDescription;
    const classes = createGridClasses(size, screenSize);
    return `
      <div id="card-${size}-${index}"
           class="${classes} link-card group overflow-hidden rounded-2xl shadow-xl transition-transform transform hover:scale-105 cursor-pointer relative hover:outline"
           data-url="${url}" data-title="${title}" data-index="${index}">
        <img src="${image}" alt="${title}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
        ${hasOverlay ? `
          <div class="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-60 transition-opacity group-hover:opacity-90"></div>
          <div class="absolute bottom-0 left-0 right-0 p-4 text-white">
            ${displayTitle ? `<h3 class="text-xl font-bold mb-1">${title}</h3>` : ""}
            ${displayDescription ? `<p class="text-sm opacity-90">${description}</p>` : ""}
          </div>
        ` : ""}
      </div>`;
  }).join("");
  document.getElementById("grid-container").innerHTML = html;
  initializeContextMenu();
  attachLinkClickHandlers();
}

function initializeContextMenu() {
  const contextMenu = new ContextMenu({ target: ".link-card", menuItems: CONTEXT_MENU_ITEMS, mode: "dark" });
  contextMenu.init();
}

// -----------------------------------------------------------------------------
// Link opening preference (same as dynamic version)
// -----------------------------------------------------------------------------
function loadLinkPreference() {
  return localStorage.getItem("link-preference") || CONFIG.DEFAULT_LINK_PREFERENCE;
}

function saveLinkPreference(preference) {
  localStorage.setItem("link-preference", preference);
  showToast("Link preference saved!", "success");
}

function applyLinkPreferenceToModal() {
  const currentPref = loadLinkPreference();
  const newTabRadio = document.getElementById("link-preference-new-tab");
  const currentTabRadio = document.getElementById("link-preference-current-tab");
  if (currentPref === "_self") currentTabRadio.checked = true; else newTabRadio.checked = true;
}

function attachLinkClickHandlers() {
  const linkCards = document.querySelectorAll(".link-card");
  const currentPref = loadLinkPreference();
  linkCards.forEach(card => {
    if (card.__clickHandler) card.removeEventListener("click", card.__clickHandler);
    const clickHandler = (event) => {
      if (event.button === 0) {
        const url = card.getAttribute("data-url");
        window.open(url, currentPref);
      }
    };
    card.addEventListener("click", clickHandler);
    card.__clickHandler = clickHandler;
  });
}

function initializeSettings() {
  const settingsModal = document.getElementById("settings_modal");
  if (!settingsModal) return;
  settingsModal.addEventListener("showModal", applyLinkPreferenceToModal);
  const newTabRadio = document.getElementById("link-preference-new-tab");
  const currentTabRadio = document.getElementById("link-preference-current-tab");
  newTabRadio?.addEventListener("change", (e) => { if (e.target.checked) { saveLinkPreference("_blank"); attachLinkClickHandlers(); } });
  currentTabRadio?.addEventListener("change", (e) => { if (e.target.checked) { saveLinkPreference("_self"); attachLinkClickHandlers(); } });
}

// -----------------------------------------------------------------------------
// Local-storage based data helpers replacing backend API
// -----------------------------------------------------------------------------
async function fetchLinks() {
  try {
    const stored = localStorage.getItem(CONFIG.LOCAL_STORAGE_KEY);
    if (stored) return JSON.parse(stored);
    // Fallback to bundled JSON file for first load
    const response = await fetch("links.json");
    if (!response.ok) throw new Error("Failed to load links.json");
    const links = await response.json();
    localStorage.setItem(CONFIG.LOCAL_STORAGE_KEY, JSON.stringify(links));
    return links;
  } catch (err) {
    console.error(err);
    return [];
  }
}

function saveLinks(links) {
  localStorage.setItem(CONFIG.LOCAL_STORAGE_KEY, JSON.stringify(links));
  return links;
}

async function addLink(linkData) {
  const links = window.currentLinks || [];
  links.push(linkData);
  return saveLinks(links);
}

async function updateLink(index, linkData) {
  const links = window.currentLinks || [];
  if (index >= 0 && index < links.length) links[index] = linkData;
  return saveLinks(links);
}

async function deleteLink(index) {
  const links = window.currentLinks || [];
  if (index >= 0 && index < links.length) links.splice(index, 1);
  return saveLinks(links);
}

// -----------------------------------------------------------------------------
// App init
// -----------------------------------------------------------------------------
async function initializeApp() {
  const links = await fetchLinks();
  window.currentLinks = links;
  renderGrid(links);
  if (typeof initializeNotes === "function") initializeNotes();
  initializeSettings();
  initializeLinkModal();
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderGrid(window.currentLinks), CONFIG.RESIZE_DEBOUNCE);
  });
}

document.addEventListener("DOMContentLoaded", initializeApp);

// -----------------------------------------------------------------------------
// Export / Import helpers (local-storage variant)
// -----------------------------------------------------------------------------
const FILE_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", { year: "2-digit", month: "numeric", day: "numeric" });

function exportLinks() {
  const data = JSON.stringify(window.currentLinks || [], null, 2);
  const file = new Blob([data], { type: "application/json" });
  const dateParts = FILE_DATE_FORMATTER.format(new Date()).split("/");
  const filenameDate = `${dateParts[2]}.${parseInt(dateParts[1], 10)}.${parseInt(dateParts[0], 10)}`;
  const filename = `bento-links-${filenameDate}.json`;
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Links exported!", "success");
}

function triggerImport() {
  const input = document.getElementById("link-import-input");
  if (input) input.click();
}

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("link-import-input");
  if (input) {
    input.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const links = JSON.parse(text);
        if (!Array.isArray(links)) throw new Error("Invalid JSON format");
        saveLinks(links);
        window.currentLinks = links;
        renderGrid(links);
        showToast("Links imported successfully!", "success");
      } catch (err) {
        console.error(err);
        showToast("Failed to import links", "error");
      } finally {
        e.target.value = "";
      }
    });
  }
  window.exportLinks = exportLinks;
  window.triggerImport = triggerImport;
}); 