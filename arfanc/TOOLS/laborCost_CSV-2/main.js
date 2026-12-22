// main.js

"use strict";

import { getIsoWeekNumber, getWeekStartDate } from "./helpers.js";

/*********************************************************************/
/* Global State                                                      */
/*********************************************************************/
let globalCsvData = null;
let globalHeadersList = null;
let originalCsvContent = null;

/*********************************************************************/
/* DOM Elements (cached for convenience)                             */
/*********************************************************************/
const currentDateTimeText = document.getElementById("currentDateTimeText");
const currentWeekNumberText = document.getElementById("currentWeekNumberText");
const weekStartDateText = document.getElementById("weekStartDateText");
const weekNumberInput = document.getElementById("weekNumberInput");
const csvDropArea = document.getElementById("csvDropArea");
const csvFileInput = document.getElementById("csvFileInput");
const columnsSelectorArea = document.getElementById("columnsSelectorArea");
const checkboxesContainer = document.getElementById("checkboxesContainer");
const tableContainer = document.getElementById("tableContainer");
const emailTitleInput = document.getElementById("emailTitleInput");

/*********************************************************************/
/* Constants & Default Columns                                       */
/*********************************************************************/
const DEFAULT_COLUMNS = ["First name", "Last name", "Total paid hours"];
const MIN_WEEK = 1;
const MAX_WEEK = 53;

/*********************************************************************/
/* 1) Initialization                                                 */
/*********************************************************************/
document.addEventListener("DOMContentLoaded", initializeApp);

function initializeApp() {
  displayCurrentDateTime();
  setupWeekData();
  setupThemeSelection();
  setupFileHandlers();
  setupAdjustmentHandlers();
  setupColumnHandlers();
  setupImageExportHandlers();
  setupEmailTitleCopy();

  // Load saved theme from localStorage
  const savedTheme = localStorage.getItem("selectedTheme") || "light";
  applySelectedTheme(savedTheme);
  document.getElementById("themeSelectorDropdown").value = savedTheme;
}

function displayCurrentDateTime() {
  const now = new Date();
  currentDateTimeText.textContent = now.toLocaleString();
}

/**
 * Determine the week number, fill it in, and update UI
 */
function setupWeekData() {
  const now = new Date();
  const thisWeekNumber = getIsoWeekNumber(now);
  currentWeekNumberText.textContent = thisWeekNumber.toString();
  weekNumberInput.value = thisWeekNumber;

  updateWeekStartDate(thisWeekNumber);
  updateEmailTitle(thisWeekNumber);

  // Event listeners for week input and arrow buttons
  document
    .getElementById("increaseWeekBtn")
    .addEventListener("click", () => adjustWeekNumber(1));
  document
    .getElementById("decreaseWeekBtn")
    .addEventListener("click", () => adjustWeekNumber(-1));

  weekNumberInput.addEventListener("input", handleWeekNumberInput);
}

function updateWeekStartDate(weekNum) {
  const currentYear = new Date().getFullYear();
  const startDateObj = getWeekStartDate(currentYear, weekNum);
  weekStartDateText.textContent = startDateObj.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function updateEmailTitle(weekNum) {
  emailTitleInput.value = `highfillmart hours - week ${weekNum}`;
}

/**
 * Called when user types in the week number field
 */
function handleWeekNumberInput() {
  const typedWeekNum = parseInt(weekNumberInput.value, 10);
  if (typedWeekNum >= MIN_WEEK && typedWeekNum <= MAX_WEEK) {
    currentWeekNumberText.textContent = typedWeekNum;
    updateWeekStartDate(typedWeekNum);
    updateEmailTitle(typedWeekNum);
  }
}

function adjustWeekNumber(amount) {
  const newValue = parseInt(weekNumberInput.value, 10) + amount;
  if (newValue >= MIN_WEEK && newValue <= MAX_WEEK) {
    weekNumberInput.value = newValue;
    currentWeekNumberText.textContent = newValue;
    updateWeekStartDate(newValue);
    updateEmailTitle(newValue);
  }
}

/*********************************************************************/
/* 2) Theme Handling                                                 */
/*********************************************************************/
function setupThemeSelection() {
  const themeDropdown = document.getElementById("themeSelectorDropdown");
  themeDropdown.addEventListener("change", (e) => {
    const newTheme = e.target.value;
    applySelectedTheme(newTheme);
    localStorage.setItem("selectedTheme", newTheme);
  });
}

function applySelectedTheme(themeName) {
  document.body.classList.remove(
    "theme-light",
    "theme-dark",
    "theme-dark-midnight",
    "theme-dark-royalblue",
    "theme-summer",
    "theme-winter",
    "theme-autumn",
    "theme-spring"
  );
  document.body.classList.add(`theme-${themeName}`);
}

/*********************************************************************/
/* 3) CSV Drop & File Selection                                      */
/*********************************************************************/
function setupFileHandlers() {
  // Drag & Drop
  ["dragenter", "dragover"].forEach((evt) => {
    csvDropArea.addEventListener(evt, preventDefaults, false);
    csvDropArea.addEventListener(evt, highlightCsvDropArea, false);
  });
  ["dragleave", "drop"].forEach((evt) => {
    csvDropArea.addEventListener(evt, preventDefaults, false);
    csvDropArea.addEventListener(evt, unhighlightCsvDropArea, false);
  });
  csvDropArea.addEventListener("drop", handleCsvDrop, false);

  // Manual File Selection
  csvFileInput.addEventListener("change", (e) => {
    handleCsvFileSelection(e.target.files);
  });
}

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

function highlightCsvDropArea() {
  csvDropArea.classList.add("hover");
}

function unhighlightCsvDropArea() {
  csvDropArea.classList.remove("hover");
}

function handleCsvDrop(e) {
  const droppedFiles = e.dataTransfer.files;
  handleCsvFileSelection(droppedFiles);
}

function handleCsvFileSelection(files) {
  if (!files || files.length === 0) return;
  const pickedFile = files[0];
  if (!pickedFile.name.endsWith(".csv")) {
    alert("Please upload a valid CSV file.");
    return;
  }

  const reader = new FileReader();
  reader.onload = (evt) => {
    originalCsvContent = evt.target.result;
    Papa.parse(originalCsvContent, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        globalCsvData = results.data;
        globalHeadersList = results.meta.fields;
        setupColumnsSelection(globalHeadersList);
        createCsvTable(globalCsvData, DEFAULT_COLUMNS);
        columnsSelectorArea.style.display = "block";
      },
    });
  };
  reader.readAsText(pickedFile);
}

/*********************************************************************/
/* 4) Column Selection & Table Update                                */
/*********************************************************************/
function setupColumnsSelection(headerArray) {
  checkboxesContainer.innerHTML = "";
  headerArray.forEach((colHeader) => {
    const checkboxId = `checkbox-${colHeader}`;
    const isDefault = DEFAULT_COLUMNS.includes(colHeader);

    const checkboxContainer = document.createElement("div");
    checkboxContainer.className = "form-check";
    checkboxContainer.innerHTML = `
      <input
        class="form-check-input"
        type="checkbox"
        value="${colHeader}"
        id="${checkboxId}"
        ${isDefault ? "checked" : ""}
      />
      <label class="form-check-label" for="${checkboxId}">${colHeader}</label>
    `;
    checkboxesContainer.appendChild(checkboxContainer);
  });
}

function setupColumnHandlers() {
  const updateTableBtn = document.getElementById("updateTableBtn");
  updateTableBtn.addEventListener("click", updateDisplayedTable);

  const downloadCsvBtn = document.getElementById("downloadCsvButton");
  downloadCsvBtn.addEventListener("click", downloadCsvFiles);
}

function updateDisplayedTable() {
  if (!globalHeadersList || !globalCsvData) return;

  const selectedColumns = getSelectedColumns();
  createCsvTable(globalCsvData, selectedColumns);
}

function createCsvTable(dataArray, columnsArray) {
  tableContainer.innerHTML = "";
  if (!columnsArray.length) {
    tableContainer.innerHTML = "<p>No columns selected.</p>";
    return;
  }

  const table = document.createElement("table");
  table.className = "table table-striped";

  // Table head
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  columnsArray.forEach((col) => {
    const th = document.createElement("th");
    th.textContent = col;
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  // Table body
  const tbody = document.createElement("tbody");
  dataArray.forEach((row) => {
    const tr = document.createElement("tr");
    columnsArray.forEach((col) => {
      const td = document.createElement("td");
      td.textContent = row[col] || "";
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  tableContainer.appendChild(table);
}

function getSelectedColumns() {
  return globalHeadersList.filter((hdr) => {
    const checkbox = document.getElementById(`checkbox-${hdr}`);
    return checkbox && checkbox.checked;
  });
}

/*********************************************************************/
/* 5) Row & Hours Adjustment                                         */
/*********************************************************************/
function setupAdjustmentHandlers() {
  const applyChangesBtn = document.getElementById("applyChangesBtn");
  applyChangesBtn.addEventListener("click", applyRowAndHoursChanges);
}

function applyRowAndHoursChanges() {
  if (!globalCsvData || !globalHeadersList) {
    alert("Please load a CSV first.");
    return;
  }

  const typedFirstName = document
    .getElementById("firstNameInput")
    .value.trim()
    .toLowerCase();
  const moveRowsDownCheckbox = document.getElementById("moveRowsDownCheckbox");
  const moveRowsDownInput = document.getElementById("moveRowsDownInput");
  const changeHoursCheckbox = document.getElementById("changeHoursCheckbox");
  const changeHoursInput = document.getElementById("changeHoursInput");

  const targetIndex = globalCsvData.findIndex(
    (row) =>
      row["First name"] &&
      row["First name"].toLowerCase() === typedFirstName
  );
  if (targetIndex === -1) {
    alert(`No row found with First name = ${typedFirstName}`);
    return;
  }

  // Change hours
  if (changeHoursCheckbox.checked) {
    const newHoursValue = parseInt(changeHoursInput.value, 10);
    globalCsvData[targetIndex]["Total paid hours"] = newHoursValue;
  }

  // Move row(s) down
  if (moveRowsDownCheckbox.checked) {
    const moveDownNumber = parseInt(moveRowsDownInput.value, 10);
    if (moveDownNumber > 0) {
      const [rowToMove] = globalCsvData.splice(targetIndex, 1);
      const newIndex = Math.min(
        targetIndex + moveDownNumber,
        globalCsvData.length
      );
      globalCsvData.splice(newIndex, 0, rowToMove);
    }
  }

  updateDisplayedTable();
  alert("Changes applied!");
}

/*********************************************************************/
/* 6) Download CSV                                                   */
/*********************************************************************/
function downloadCsvFiles() {
  if (!globalCsvData || !globalHeadersList) {
    alert("No CSV data available. Please upload a file first.");
    return;
  }

  const selectedColumns = getSelectedColumns();
  if (!selectedColumns.length) {
    alert("Please select at least one column to download.");
    return;
  }

  const currentWeekValue = weekNumberInput.value || currentWeekNumberText.textContent;

  // Build subset for the modified CSV
  const subsetDataArray = globalCsvData.map((row) => {
    const newRowObj = {};
    selectedColumns.forEach((col) => {
      newRowObj[col] = row[col];
    });
    return newRowObj;
  });

  const modifiedCsvString = Papa.unparse(subsetDataArray);
  const originalFileName = `week_${currentWeekValue}-original.csv`;
  const modifiedFileName = `week_${currentWeekValue}-modified.csv`;

  // Download Original
  downloadCsv(originalCsvContent, originalFileName);
  // Download Modified
  downloadCsv(modifiedCsvString, modifiedFileName);
}

function downloadCsv(csvString, filename) {
  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/*********************************************************************/
/* 7) Copy / Download Table as Image                                 */
/*********************************************************************/
function setupImageExportHandlers() {
  const copyTableBtn = document.getElementById("copyTableImageBtn");
  const downloadTableBtn = document.getElementById("downloadTableImageBtn");
  copyTableBtn.addEventListener("click", copyTableAsImage);
  downloadTableBtn.addEventListener("click", downloadTableAsImage);
}

function copyTableAsImage() {
  const tableElem = tableContainer.querySelector("table");
  if (!tableElem) {
    alert("No table to capture!");
    return;
  }
  html2canvas(tableContainer).then((canvas) => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const clipboardItem = new ClipboardItem({ "image/png": blob });
      navigator.clipboard
        .write([clipboardItem])
        .then(() => alert("Table image copied to clipboard!"))
        .catch((err) => alert("Failed to copy image: " + err));
    });
  });
}

function downloadTableAsImage() {
  const tableElem = tableContainer.querySelector("table");
  if (!tableElem) {
    alert("No table to capture!");
    return;
  }

  // Off-screen container
  const offscreen = document.createElement("div");
  offscreen.style.position = "fixed";
  offscreen.style.left = "-9999px";
  offscreen.style.top = "0";
  offscreen.style.padding = "20px";
  offscreen.style.background = getComputedStyle(document.body).getPropertyValue("--bg-color");

  offscreen.appendChild(tableElem.cloneNode(true));
  document.body.appendChild(offscreen);

  html2canvas(offscreen, {
    width: tableElem.offsetWidth + 40,
    height: tableElem.offsetHeight + 40
  }).then((canvas) => {
    const weekVal = weekNumberInput.value || currentWeekNumberText.textContent;
    const link = document.createElement("a");
    link.download = `week_${weekVal}-table_image.jpg`;
    link.href = canvas.toDataURL("image/jpeg", 1.0);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    document.body.removeChild(offscreen);
  });
}

/*********************************************************************/
/* 8) Email Title Copy                                               */
/*********************************************************************/
function setupEmailTitleCopy() {
  const copyEmailTitleBtn = document.getElementById("copyEmailTitleBtn");
  copyEmailTitleBtn.addEventListener("click", copyEmailTitleToClipboard);
}

function copyEmailTitleToClipboard() {
  // Use the modern Clipboard API
  navigator.clipboard
    .writeText(emailTitleInput.value)
    .then(() => console.log("Email title copied!"))
    .catch((err) => alert("Failed to copy email title:", err));
}