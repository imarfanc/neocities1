let inventoryData = []

// Colors for section separators
const sectionColors = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#FFA07A',
  '#98D8C8',
  '#F06292',
  '#AEC6CF',
]

// Parse CSV rows into our inventory structure
function parseCSV(csv) {
  const result = Papa.parse(csv, {
    header: true,
    skipEmptyLines: true,
  })
  return result.data.map((item) => ({
    type: item.type || '',
    item: item.item || '',
    need: parseFloat(item.need) || 0,
    unit: item.unit || item.unti || '',
    have: parseFloat(item.have) || 0,
    order: parseFloat(item.order) || 0,
  }))
}

function updateInventoryList() {
  const inventoryList = document.getElementById('inventory-list')
  inventoryList.innerHTML = ''

  let currentSection = ''
  let colorIndex = 0

  inventoryData.forEach((item, index) => {
    // Display section headers
    if (item.type === '' && item.item.startsWith('#')) {
      if (currentSection !== '') {
        const separator = document.createElement('div')
        separator.className = 'section-separator'
        separator.style.backgroundColor =
          sectionColors[colorIndex % sectionColors.length]
        inventoryList.appendChild(separator)
        colorIndex++
      }
      currentSection = item.item.substring(1)
      const sectionHeader = document.createElement('h2')
      sectionHeader.textContent = currentSection.replace(/_/g, ' ')
      sectionHeader.className = 'mt-4 mb-3'
      inventoryList.appendChild(sectionHeader)
    } else if (item.type && item.item && item.order !== 0) {
      const itemDiv = document.createElement('div')
      itemDiv.className = 'inventory-item'
      const orderSpan = document.createElement('span')
      orderSpan.id = `order-${index}`
      orderSpan.textContent = item.order

      if (item.order < 0) {
        orderSpan.style.color = 'green'
        orderSpan.style.fontStyle = 'italic'
      } else if (item.order > 10) {
        orderSpan.style.color = 'red'
        orderSpan.style.fontWeight = 'bold'
        orderSpan.style.fontStyle = 'italic'
      }

      itemDiv.innerHTML = `
        <div class="row align-items-center">
          <div class="col-6">
            <strong>${item.item}</strong>
          </div>
          <div class="col-6">
            <div class="input-group">
              <input 
                type="text" 
                inputmode="numeric" 
                pattern="[0-9]*" 
                min="0" 
                step="1" 
                class="form-control"
                value="${item.have}"
                onchange="updateOrder(${index}, this.value)"
                onfocus="this.select()"
              />
              <span class="input-group-text">${item.unit || ''}</span>
            </div>
          </div>
        </div>
        <div class="row mt-2">
          <div class="col-6">
            <small>Need: ${item.need} ${item.unit || ''}</small>
          </div>
          <div class="col-6">
            <small>Order: ${orderSpan.outerHTML}</small>
          </div>
        </div>
      `
      inventoryList.appendChild(itemDiv)
    }
  })

  if (currentSection !== '') {
    const separator = document.createElement('div')
    separator.className = 'section-separator'
    separator.style.backgroundColor =
      sectionColors[colorIndex % sectionColors.length]
    inventoryList.appendChild(separator)
  }
}

function updateOrder(index, newHave) {
  const parsedValue = parseFloat(newHave)
  if (isNaN(parsedValue) || parsedValue < 0) {
    alert('Please enter a valid non-negative number.')
    return
  }
  inventoryData[index].have = parsedValue
  inventoryData[index].order =
    inventoryData[index].need - inventoryData[index].have

  const orderSpan = document.getElementById(`order-${index}`)
  orderSpan.textContent = inventoryData[index].order

  // Reset styling
  orderSpan.style.color = ''
  orderSpan.style.fontWeight = ''
  orderSpan.style.fontStyle = ''

  if (inventoryData[index].order < 0) {
    orderSpan.style.color = 'green'
    orderSpan.style.fontStyle = 'italic'
  } else if (inventoryData[index].order > 10) {
    orderSpan.style.color = 'red'
    orderSpan.style.fontWeight = 'bold'
    orderSpan.style.fontStyle = 'italic'
  }

  saveToLocalStorage()
}

function saveToLocalStorage() {
  localStorage.setItem('inventoryData', JSON.stringify(inventoryData))
  // Also store the CSV URL for convenience
  const csvURL = document.getElementById('csvURL').value
  localStorage.setItem('csvURL', csvURL)
}

// Attempt to load existing data from localStorage
function loadFromLocalStorage() {
  const savedInventoryData = localStorage.getItem('inventoryData')
  const savedCsvURL =
    localStorage.getItem('csvURL') ||
    'https://arfanc.neocities.org/hm/hm_order_kitchen/hm_Order.csv'
  document.getElementById('csvURL').value = savedCsvURL

  if (savedInventoryData) {
    inventoryData = JSON.parse(savedInventoryData)
    updateInventoryList()
  }
}

// Show a message in the settings overlay for a few seconds
function showUpdateMessage(message, type) {
  const updateMessage = document.getElementById('settingsUpdateMessage')
  if (!updateMessage) {
    console.error('Update message element not found!')
    return
  }
  updateMessage.textContent = message
  updateMessage.className = `alert alert-${type} mb-3`
  updateMessage.style.display = 'block'
  setTimeout(() => {
    updateMessage.style.display = 'none'
  }, 3000)
}

// Fetch CSV from the user-provided URL and parse it
async function fetchCSVandUpdate() {
  const csvURL = document.getElementById('csvURL').value.trim()
  if (!csvURL) {
    showUpdateMessage('Please enter a valid CSV URL.', 'warning')
    return
  }
  try {
    const response = await fetch(csvURL)
    if (!response.ok) {
      throw new Error(`Failed to fetch CSV. Status: ${response.status}`)
    }
    const csvText = await response.text()
    inventoryData = parseCSV(csvText)
    updateInventoryList()
    saveToLocalStorage()
    showUpdateMessage('Inventory updated successfully!', 'success')
  } catch (err) {
    console.error(err)
    showUpdateMessage(`Error fetching CSV: ${err.message}`, 'danger')
  }
}

const clearData = () => {
  inventoryData = []
  updateInventoryList()
  showUpdateMessage('Data cleared successfully!', 'info')
  saveToLocalStorage()
}

// Completely remove from localStorage, including the URL
const clearAllStorageData = () => {
  localStorage.removeItem('inventoryData')
  localStorage.removeItem('csvURL')
  inventoryData = []
  updateInventoryList()
  showUpdateMessage('All data has been deleted!', 'warning')
  setTimeout(() => {
    document.getElementById('settingsOverlay').style.display = 'none'
    // Reload the page to ensure a clean state
    window.location.reload()
  }, 2000)
}

// Export and share logic
function getFormattedFileName() {
  const date = new Date()
  const year = date.getFullYear().toString().slice(-2)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][
    date.getDay()
  ]
  return `hm-inventory-${year}.${month}.${day}_${dayName}.csv`
}

document.getElementById('shareData').addEventListener('click', async () => {
  const filteredData = inventoryData.filter((item) => item.order !== 0)
  const csvContent = Papa.unparse(filteredData)
  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8;',
  })
  const fileName = getFormattedFileName()
  const file = new File([blob], fileName, {
    type: 'text/csv',
  })

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: 'Kitchen Inventory Data',
        text: 'Here is the current kitchen inventory data.',
      })
      console.log('CSV shared successfully')
    } catch (error) {
      console.error('Error sharing CSV:', error)
      alert(
        'Unable to share the CSV file. You can use the "Export" button to download it instead.',
      )
    }
  } else {
    alert(
      'Web Share API is not supported in this browser. You can use the "Export" button to download the CSV file instead.',
    )
  }
})

document.getElementById('saveData').addEventListener('click', () => {
  const filteredData = inventoryData.filter((item) => item.order !== 0)
  const csvContent = Papa.unparse(filteredData)
  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8;',
  })
  const link = document.createElement('a')
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob)
    const fileName = getFormattedFileName()
    link.setAttribute('href', url)
    link.setAttribute('download', fileName)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
})

// Settings overlay elements
const settingsButton = document.getElementById('settingsButton')
const settingsOverlay = document.getElementById('settingsOverlay')
const closeSettings = document.getElementById('closeSettings')
const clearDataButton = document.getElementById('clearData')
const updateDataButton = document.getElementById('updateData')
const clearAllDataButton = document.getElementById('clearAllData')

settingsButton.addEventListener('click', () => {
  settingsOverlay.style.display = 'flex'
})

closeSettings.addEventListener('click', (e) => {
  e.preventDefault()
  settingsOverlay.style.display = 'none'
})

settingsOverlay.addEventListener('click', (e) => {
  if (e.target === settingsOverlay) {
    settingsOverlay.style.display = 'none'
  }
})

clearDataButton.addEventListener('click', clearData)
clearAllDataButton.addEventListener('click', clearAllStorageData)
updateDataButton.addEventListener('click', fetchCSVandUpdate)

// On page load, retrieve inventory (if any) from localStorage
window.addEventListener('load', () => {
  loadFromLocalStorage()
})

document.addEventListener('DOMContentLoaded', () => {
  loadFromLocalStorage()

  document
    .getElementById('updateInventoryButton')
    .addEventListener('click', async () => {
      const updateMessage = document.getElementById('updateMessage')
      const csvURL = document.getElementById('csvURL').value.trim()

      console.log('CSV URL:', csvURL)
      if (!csvURL) {
        alert('Please enter a valid CSV URL in Settings.')
        return
      }

      try {
        const response = await fetch(csvURL)
        if (!response.ok) {
          throw new Error(`Failed to fetch CSV. Status: ${response.status}`)
        }

        // Parse and update inventory
        const csvText = await response.text()
        inventoryData = parseCSV(csvText)
        updateInventoryList()

        // Show a temporary success message
        updateMessage.innerHTML =
          '<span class="badge bg-success">Reloaded from CSV!</span>'
        updateMessage.style.display = 'inline-block'
        setTimeout(() => {
          updateMessage.style.display = 'none'
        }, 2000)
      } catch (error) {
        console.error(error)
        alert(`Error reloading from CSV: ${error.message}`)
      }
    })
})
