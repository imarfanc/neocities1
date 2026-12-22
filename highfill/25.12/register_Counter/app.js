const moneyValues = {
  hundredDollarInput: 100,
  fiftyDollarInput: 50,
  twentyDollarInput: 20,
  tenDollarInput: 10,
  fiveDollarInput: 5,
  twoDollarInput: 2,
  oneDollarInput: 1,
  dollarCoinInput: 1,
  quarterInput: 0.25,
  dimeInput: 0.1,
  nickelInput: 0.05,
  pennyInput: 0.01,
};

let customAmounts = [];
let vendors = [];
let deliveries = [];
let randomNotes = [];
let expectedAmount = 0;

function calculateMoneyTotal() {
  let totalMoney = 0;

  for (const [inputId, value] of Object.entries(moneyValues)) {
    const inputElement = document.getElementById(inputId);
    const count = parseInt(inputElement.value) || 0;
    const subtotal = count * value;
    totalMoney += subtotal;

    const totalElement = document.getElementById(inputId.replace("Input", "Total"));
    totalElement.textContent = `$${subtotal.toFixed(2)}`;
  }

  // Add custom amounts to total
  customAmounts.forEach((amount) => {
    totalMoney += amount;
  });

  document.getElementById("grandTotal").textContent = `Total: $${totalMoney.toFixed(2)}`;

  // Update summary
  updateSummary(totalMoney);
}

function updateExpectedAmount(value) {
  expectedAmount = parseFloat(value) || 0;
  updateSummary(parseFloat(document.getElementById("grandTotal").textContent.replace("Total: $", "")) || 0);
}

function updateSummary(currentTotal) {
  document.getElementById("summaryTotal").textContent = `$${currentTotal.toFixed(2)}`;
  document.getElementById("summaryExpected").textContent = `$${expectedAmount.toFixed(2)}`;
  const difference = currentTotal - expectedAmount;
  const differenceElement = document.getElementById("summaryDifference");
  differenceElement.textContent = `$${difference.toFixed(2)}`;
  differenceElement.style.color = difference < 0 ? "red" : difference > 0 ? "green" : "";
}

function resetAllValues() {
  for (const inputId of Object.keys(moneyValues)) {
    document.getElementById(inputId).value = "0";
    document.getElementById(inputId.replace("Input", "Total")).textContent = "$0.00";
  }
  customAmounts = [];
  updateCustomAmountsList();
  document.getElementById("grandTotal").textContent = "Total: $0.00";
  document.getElementById("expectedAmountInput").value = "";
  expectedAmount = 0;
  updateSummary(0);
}

function addCustomAmount() {
  const customAmountInput = document.getElementById("customAmountInput");
  const amount = parseFloat(customAmountInput.value);

  if (amount && amount > 0) {
    customAmounts.push(amount);
    updateCustomAmountsList();
    customAmountInput.value = "";
    calculateMoneyTotal();
  }
}

function updateCustomAmountsList() {
  const list = document.getElementById("customAmountsList");
  list.innerHTML = "";

  customAmounts.forEach((amount, index) => {
    const li = document.createElement("li");
    li.className = "custom-amount-item";
    li.innerHTML = `
          <span>Custom Amount: $${amount.toFixed(2)}</span>
          <button class="remove-custom-amount" onclick="removeCustomAmount(${index})">
            <i class="bi bi-x-circle"></i>
          </button>
        `;
    list.appendChild(li);
  });
}

function removeCustomAmount(index) {
  customAmounts.splice(index, 1);
  updateCustomAmountsList();
  calculateMoneyTotal();
}

function updateDateInfo() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(((now - start) / 86400000 + start.getDay() + 1) / 7);

  document.getElementById("weekNumber").textContent = week;
  document.getElementById("currentDate").textContent = now.toLocaleDateString();
  document.getElementById("dayName").textContent = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(now);
}

function addVendor() {
  const name = document.getElementById("vendorNameInput").value;
  const notes = document.getElementById("vendorNotesInput").value;
  if (name.trim()) {
    vendors.push({ name, notes, timestamp: new Date() });
    updateVendorsList();
    document.getElementById("vendorNameInput").value = "";
    document.getElementById("vendorNotesInput").value = "";
  }
}

function addDelivery() {
  const notes = document.getElementById("deliveryNotesInput").value;
  if (notes.trim()) {
    deliveries.push({ notes, timestamp: new Date() });
    updateDeliveriesList();
    document.getElementById("deliveryNotesInput").value = "";
  }
}

function addRandomNote() {
  const note = document.getElementById("randomNoteInput").value;
  if (note.trim()) {
    randomNotes.push({ note, timestamp: new Date() });
    updateRandomNotesList();
    document.getElementById("randomNoteInput").value = "";
  }
}

function updateVendorsList() {
  const list = document.getElementById("vendorsList");
  list.innerHTML = vendors
    .map(
      (v, i) => `
        <div class="alert alert-info">
          <strong>${v.name}</strong>
          <p class="mb-0">${v.notes}</p>
          <small class="text-muted">${v.timestamp.toLocaleTimeString()}</small>
          <button class="float-end btn btn-sm btn-danger" onclick="removeVendor(${i})">Remove</button>
        </div>
      `,
    )
    .join("");
}

function updateDeliveriesList() {
  const list = document.getElementById("deliveriesList");
  list.innerHTML = deliveries
    .map(
      (d, i) => `
        <div class="alert alert-success">
          <p class="mb-0">${d.notes}</p>
          <small class="text-muted">${d.timestamp.toLocaleTimeString()}</small>
          <button class="float-end btn btn-sm btn-danger" onclick="removeDelivery(${i})">Remove</button>
        </div>
      `,
    )
    .join("");
}

function updateRandomNotesList() {
  const list = document.getElementById("randomNotesList");
  list.innerHTML = randomNotes
    .map(
      (n, i) => `
        <div class="alert alert-warning">
          <p class="mb-0">${n.note}</p>
          <small class="text-muted">${n.timestamp.toLocaleTimeString()}</small>
          <button class="float-end btn btn-sm btn-danger" onclick="removeRandomNote(${i})">Remove</button>
        </div>
      `,
    )
    .join("");
}

function removeVendor(index) {
  vendors.splice(index, 1);
  updateVendorsList();
}

function removeDelivery(index) {
  deliveries.splice(index, 1);
  updateDeliveriesList();
}

function removeRandomNote(index) {
  randomNotes.splice(index, 1);
  updateRandomNotesList();
}

const darkModeButton = document.getElementById("darkModeButton");
const htmlElement = document.documentElement;

function toggleDarkTheme() {
  htmlElement.classList.toggle("dark-mode");
  const isDarkMode = htmlElement.classList.contains("dark-mode");
  localStorage.setItem("darkMode", isDarkMode);
  updateDarkModeButtonIcon(isDarkMode);
}

function updateDarkModeButtonIcon(isDarkMode) {
  const icon = darkModeButton.querySelector("i");
  icon.classList.remove(isDarkMode ? "bi-moon-fill" : "bi-sun-fill");
  icon.classList.add(isDarkMode ? "bi-sun-fill" : "bi-moon-fill");
}

const savedDarkMode = localStorage.getItem("darkMode");
if (savedDarkMode === "true") {
  htmlElement.classList.add("dark-mode");
  updateDarkModeButtonIcon(true);
}

darkModeButton.addEventListener("click", toggleDarkTheme);

document.querySelectorAll('input[type="number"]').forEach((input) => {
  input.addEventListener("focus", function () {
    this.select();
  });

  input.addEventListener("input", function () {
    if (this.value < 0) this.value = 0;
  });
});

document.getElementById("addVendorButton").addEventListener("click", addVendor);
document.getElementById("addDeliveryButton").addEventListener("click", addDelivery);
document.getElementById("addNoteButton").addEventListener("click", addRandomNote);

updateDateInfo();

let leftColumnWidth = 336; // Starting width in pixels (21rem * 16px)
const minColumnWidth = 336; // 21rem * 16px
const maxColumnWidth = 960; // 60rem * 16px

function adjustColumnSize(change) {
  const leftColumn = document.getElementById("leftColumn");

  // Convert rem to pixels (1rem = 16px)
  leftColumnWidth += change * 16;

  // Enforce minimum and maximum widths
  leftColumnWidth = Math.max(minColumnWidth, Math.min(maxColumnWidth, leftColumnWidth));

  // Apply the new width to left column only
  leftColumn.style.width = `${leftColumnWidth}px`;

  // Right column will automatically adjust due to flex: 1
}

// Save column width to localStorage
function saveColumnWidth() {
  localStorage.setItem("leftColumnWidth", leftColumnWidth);
}

// Load saved column width on page load
function loadColumnWidth() {
  const savedWidth = localStorage.getItem("leftColumnWidth");
  if (savedWidth) {
    leftColumnWidth = parseInt(savedWidth);
    adjustColumnSize(0); // Apply saved width
  }
}

// Add event listener for saving column width
window.addEventListener("beforeunload", saveColumnWidth);

// Load saved width when page loads
document.addEventListener("DOMContentLoaded", loadColumnWidth);

function exportDayData() {
  const exportData = generateExportData();
  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const fileName = `register-data-${exportData.date}.json`;
  downloadFile(blob, fileName);
}

function shareDayData() {
  // Get the JSON data
  const exportData = generateExportData();
  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const fileName = `register-data-${exportData.date}.json`;

  // Check if the Web Share API is available (iOS and some modern browsers)
  if (navigator.share) {
    const file = new File([blob], fileName, { type: "application/json" });
    navigator
      .share({
        files: [file],
        title: "Register Data",
        text: "Daily register data export",
      })
      .catch((error) => {
        console.log("Error sharing:", error);
        // Fallback to download if sharing fails
        downloadFile(blob, fileName);
      });
  } else {
    // Fallback to download if Web Share API is not available
    downloadFile(blob, fileName);
  }
}

function generateExportData() {
  const now = new Date();
  const dateStr = now.toLocaleDateString().replace(/\//g, "-");
  const weekNumber = Math.ceil(
    ((now - new Date(now.getFullYear(), 0, 1)) / 86400000 + new Date(now.getFullYear(), 0, 1).getDay() + 1) / 7,
  );
  const dayName = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(now);

  // Collect money counts
  const moneyCounts = {};
  for (const [inputId, value] of Object.entries(moneyValues)) {
    const count = parseInt(document.getElementById(inputId).value) || 0;
    moneyCounts[inputId.replace("Input", "")] = {
      count: count,
      value: value,
      subtotal: count * value,
    };
  }

  return {
    date: dateStr,
    weekNumber: weekNumber,
    dayName: dayName,
    time: now.toLocaleTimeString(),
    moneyCounts: moneyCounts,
    customAmounts: customAmounts,
    vendors: vendors,
    deliveries: deliveries,
    randomNotes: randomNotes,
    summary: {
      currentTotal: parseFloat(document.getElementById("summaryTotal").textContent.replace("$", "")),
      expectedAmount: expectedAmount,
      difference: parseFloat(document.getElementById("summaryDifference").textContent.replace("$", "")),
    },
  };
}

function downloadFile(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// History and auto-save functionality
let autoSaveInterval = null;
const AUTO_SAVE_INTERVAL = 60000; // Auto-save every minute

function saveCurrentData() {
  const data = generateExportData();
  const savedData = JSON.parse(localStorage.getItem("registerHistory") || "[]");
  const savedTimes = JSON.parse(localStorage.getItem("lastSavedTimes") || "[]");

  // Add current save time to the list
  savedTimes.unshift(new Date().toLocaleString());
  if (savedTimes.length > 3) {
    savedTimes.pop();
  }
  localStorage.setItem("lastSavedTimes", JSON.stringify(savedTimes));

  // Get the current viewing date from the dateInfo span
  const currentViewDate = document.getElementById("currentDate").textContent;

  // Find the entry for the current viewing date
  const existingIndex = savedData.findIndex(
    (item) => new Date(item.date).toLocaleDateString() === new Date(currentViewDate).toLocaleDateString(),
  );

  if (existingIndex !== -1) {
    savedData[existingIndex] = {
      ...data,
      date: savedData[existingIndex].date, // Keep original date format
      weekNumber: savedData[existingIndex].weekNumber,
      dayName: savedData[existingIndex].dayName,
    };
  } else {
    savedData.unshift(data);
  }

  // Sort data by date (newest first)
  savedData.sort((a, b) => new Date(b.date) - new Date(a.date));

  localStorage.setItem("registerHistory", JSON.stringify(savedData));
  updateLastSavedInfo();
  updateHistoryList();
}

function updateLastSavedInfo() {
  const savedTimes = JSON.parse(localStorage.getItem("lastSavedTimes") || "[]");
  const lastSavedInfo = document.getElementById("lastSavedInfo");

  if (savedTimes.length === 0) {
    lastSavedInfo.innerHTML = "Last saved: Never";
  } else {
    lastSavedInfo.innerHTML = savedTimes
      .map((time, index) => `${index === 0 ? "Last" : index === 1 ? "Previous" : "Earlier"} saved: ${time}`)
      .join("<br>");
  }
}

function loadHistoryItem(date) {
  const savedData = JSON.parse(localStorage.getItem("registerHistory") || "[]");
  const historyItem = savedData.find((item) => {
    const itemDate = new Date(item.date).toLocaleDateString();
    const searchDate = new Date(date).toLocaleDateString();
    return itemDate === searchDate;
  });

  if (historyItem) {
    // Check if it's a past day
    const selectedDate = new Date(historyItem.date);
    const today = new Date();
    const isPastDay = selectedDate.toLocaleDateString() !== today.toLocaleDateString();

    // Update UI to show past day indicators
    const mainContainer = document.getElementById("mainContainer");
    const pastDayIndicator = document.getElementById("pastDayIndicator");
    const returnToTodayBtn = document.getElementById("returnToTodayBtn");

    if (isPastDay) {
      mainContainer.classList.add("past-day");
      pastDayIndicator.classList.add("show");
      returnToTodayBtn.classList.add("show");
    } else {
      mainContainer.classList.remove("past-day");
      pastDayIndicator.classList.remove("show");
      returnToTodayBtn.classList.remove("show");
    }

    // Update date info
    document.getElementById("weekNumber").textContent = historyItem.weekNumber;
    document.getElementById("currentDate").textContent = historyItem.date;
    document.getElementById("dayName").textContent = historyItem.dayName;

    // Load money counts
    for (const [key, data] of Object.entries(historyItem.moneyCounts)) {
      const inputId = key + "Input";
      const input = document.getElementById(inputId);
      if (input) {
        input.value = data.count || 0;
      }
      // Update the total display for this denomination
      const totalElement = document.getElementById(key + "Total");
      if (totalElement) {
        totalElement.textContent = `$${(data.count * data.value || 0).toFixed(2)}`;
      }
    }

    // Load custom amounts
    customAmounts = historyItem.customAmounts || [];
    updateCustomAmountsList();

    // Load vendors
    vendors = (historyItem.vendors || []).map((v) => ({
      ...v,
      timestamp: new Date(v.timestamp),
    }));
    updateVendorsList();

    // Load deliveries
    deliveries = (historyItem.deliveries || []).map((d) => ({
      ...d,
      timestamp: new Date(d.timestamp),
    }));
    updateDeliveriesList();

    // Load random notes
    randomNotes = (historyItem.randomNotes || []).map((n) => ({
      ...n,
      timestamp: new Date(n.timestamp),
    }));
    updateRandomNotesList();

    // Load expected amount
    expectedAmount = historyItem.summary.expectedAmount || 0;
    document.getElementById("expectedAmountInput").value = expectedAmount;

    // Update totals
    calculateMoneyTotal();
    toggleHistory(); // Close sidebar after loading
  }
}

function loadToday() {
  const today = new Date().toLocaleDateString().replace(/\//g, "-");
  const savedData = JSON.parse(localStorage.getItem("registerHistory") || "[]");
  const todayData = savedData.find(
    (item) => new Date(item.date).toLocaleDateString() === new Date().toLocaleDateString(),
  );

  if (todayData) {
    loadHistoryItem(todayData.date);
  } else {
    // Reset all values for a new day
    resetAllValues();

    // Clear vendors, deliveries, and notes
    vendors = [];
    deliveries = [];
    randomNotes = [];
    updateVendorsList();
    updateDeliveriesList();
    updateRandomNotesList();

    // Remove past day indicators
    document.getElementById("mainContainer").classList.remove("past-day");
    document.getElementById("pastDayIndicator").classList.remove("show");
    document.getElementById("returnToTodayBtn").classList.remove("show");

    // Update date info to today
    updateDateInfo();
  }
}

function showAddMissingDayForm() {
  const overlay = document.getElementById("addMissingDayOverlay");
  overlay.classList.add("open");

  // Set max date to yesterday
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  document.getElementById("missingDayDate").max = yesterday.toISOString().split("T")[0];
}

function toggleAddMissingDayForm() {
  const overlay = document.getElementById("addMissingDayOverlay");
  overlay.classList.toggle("open");
}

function addMissingDay() {
  const dateInput = document.getElementById("missingDayDate");
  const selectedDate = new Date(dateInput.value);

  if (!dateInput.value) {
    alert("Please select a date");
    return;
  }

  // Check if date already exists
  const savedData = JSON.parse(localStorage.getItem("registerHistory") || "[]");
  const dateExists = savedData.some((item) => item.date === dateInput.value.replace(/-/g, "/"));

  if (dateExists) {
    alert("An entry for this date already exists");
    return;
  }

  // Create empty data for the selected date
  const start = new Date(selectedDate.getFullYear(), 0, 1);
  const week = Math.ceil(((selectedDate - start) / 86400000 + start.getDay() + 1) / 7);

  const emptyData = {
    date: dateInput.value.replace(/-/g, "/"),
    weekNumber: week,
    dayName: selectedDate.toLocaleDateString("en-US", {
      weekday: "long",
    }),
    time: "00:00:00",
    moneyCounts: Object.fromEntries(
      Object.keys(moneyValues).map((key) => [
        key.replace("Input", ""),
        { count: 0, value: moneyValues[key], subtotal: 0 },
      ]),
    ),
    customAmounts: [],
    vendors: [],
    deliveries: [],
    randomNotes: [],
    summary: {
      currentTotal: 0,
      expectedAmount: 0,
      difference: 0,
    },
  };

  // Add to history
  savedData.push(emptyData);
  savedData.sort((a, b) => new Date(b.date) - new Date(a.date));
  localStorage.setItem("registerHistory", JSON.stringify(savedData));

  // Update UI
  updateHistoryList();
  toggleAddMissingDayForm();

  // Load the new day
  loadHistoryItem(emptyData.date);
}

function toggleHistory() {
  const sidebar = document.getElementById("historySidebar");
  sidebar.classList.toggle("open");
}

function toggleSettings() {
  const overlay = document.getElementById("settingsOverlay");
  overlay.classList.toggle("open");
}

function clearAllData() {
  if (confirm("Are you sure you want to clear all saved data? This action cannot be undone.")) {
    // Clear all app-related data from localStorage
    localStorage.removeItem("registerHistory");
    localStorage.removeItem("lastSavedTimes");
    localStorage.removeItem("leftColumnWidth");
    localStorage.removeItem("darkMode");

    // Reset UI
    resetAllValues();
    updateHistoryList();
    updateLastSavedInfo();
    document.documentElement.classList.remove("dark-mode");
    updateDarkModeButtonIcon(false);

    // Reset column width
    leftColumnWidth = 336;
    adjustColumnSize(0);

    // Close settings overlay
    toggleSettings();

    // Show success message
    alert("All data has been cleared successfully.");
  }
}

function startAutoSave() {
  if (autoSaveInterval) {
    clearInterval(autoSaveInterval);
  }
  autoSaveInterval = setInterval(saveCurrentData, AUTO_SAVE_INTERVAL);
}

// Initialize history functionality
document.addEventListener("DOMContentLoaded", () => {
  loadColumnWidth();
  updateHistoryList();
  startAutoSave();

  // Add input event listeners for auto-save
  const inputs = document.querySelectorAll("input, textarea");
  inputs.forEach((input) => {
    input.addEventListener("change", () => {
      saveCurrentData();
    });
  });
});

// Save before unloading
window.addEventListener("beforeunload", () => {
  saveCurrentData();
  if (autoSaveInterval) {
    clearInterval(autoSaveInterval);
  }
});

function updateHistoryList() {
  const historyList = document.getElementById("historyList");
  const savedData = JSON.parse(localStorage.getItem("registerHistory") || "[]");

  if (savedData.length === 0) {
    historyList.innerHTML = '<div class="text-muted text-center">No history available</div>';
    return;
  }

  // Group data by week
  const weekGroups = {};
  savedData.forEach((item) => {
    const weekKey = `Week ${item.weekNumber}`;
    if (!weekGroups[weekKey]) {
      weekGroups[weekKey] = [];
    }
    weekGroups[weekKey].push(item);
  });

  // Generate HTML for each week group
  historyList.innerHTML = Object.entries(weekGroups)
    .map(([weekKey, items]) => {
      const weekTotal = items.reduce((sum, item) => sum + item.summary.currentTotal, 0);
      return `
              <div class="week-group">
                <div class="week-header">
                  <span>${weekKey}</span>
                  <span class="week-total">Total: $${weekTotal.toFixed(2)}</span>
                </div>
                ${items
                  .map(
                    (item) => `
                    <div class="history-item" onclick="loadHistoryItem('${item.date}')">
                      <div class="history-item-header">
                        <span class="history-item-date">${item.dayName}, ${item.date}</span>
                        <span class="history-item-total">$${item.summary.currentTotal.toFixed(2)}</span>
                      </div>
                      <div class="history-item-info">
                        ${item.time}
                      </div>
                    </div>
                  `,
                  )
                  .join("")}
              </div>
            `;
    })
    .join("");
}
