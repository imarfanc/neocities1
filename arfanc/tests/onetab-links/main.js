import { supabase } from './supabaseClient.js'

/* ------------------------
   Simple variable setup
------------------------ */
const inFile = document.getElementById('fileInput')
const dropArea = document.getElementById('dropArea')
const sb = document.getElementById('sb')
const sbList = document.getElementById('sbList')
const sbDrop = document.getElementById('sbDrop')
const mainWrap = document.getElementById('mainWrap')
const mainOut = document.getElementById('mainOut')
const btnToggleSb = document.getElementById('btnToggleSb')
const btnSettings = document.getElementById('btnSettings')
const btnSave = document.getElementById('btnSave')
const overlayBg = document.getElementById('overlayBg')
const inSbSize = document.getElementById('inSbSize')
const btnUngrouped = document.getElementById('btnUngrouped')
const btnGrouped = document.getElementById('btnGrouped')
const statusMessage = document.getElementById('statusMessage')

let sbVisible = true // sidebar on/off
let overlayOn = false // settings overlay on/off
let groupByDomain = true
let currentIndex = null // which JSON item is selected
let jsList = [] // store multiple loaded JSON files

// Font radio inputs
const fontRadios = document.querySelectorAll('input[name="fontfam"]')

/* ---------------------------
   Font selection events
--------------------------- */
fontRadios.forEach((r) => {
  r.addEventListener('change', (e) => {
    // Update the --font-family CSS variable
    document.documentElement.style.setProperty(
      '--font-family',
      `"${e.target.value}", sans-serif`,
    )
  })
})

/* ---------------------------
   Toggling the sidebar
--------------------------- */
btnToggleSb.addEventListener('click', () => {
  sbVisible = !sbVisible
  if (sbVisible) {
    sb.classList.remove('sb-hidden')
    mainWrap.style.marginLeft = 'var(--sb-w)'
  } else {
    sb.classList.add('sb-hidden')
    mainWrap.style.marginLeft = '0'
  }
})

/* ---------------------------
   Toggling the settings overlay
--------------------------- */
btnSettings.addEventListener('click', toggleOverlay)
overlayBg.addEventListener('click', (e) => {
  // close if user clicks the background (but not the panel)
  if (e.target === overlayBg) toggleOverlay(false)
})
function toggleOverlay(forceOff) {
  overlayOn = forceOff === false ? false : !overlayOn
  if (overlayOn) {
    overlayBg.classList.add('overlay-active')
    overlayBg.classList.remove('overlay-inactive')
  } else {
    overlayBg.classList.remove('overlay-active')
    overlayBg.classList.add('overlay-inactive')
  }
}

/* ---------------------------
   Update sidebar width
--------------------------- */
inSbSize.addEventListener('input', (e) => {
  const val = e.target.value.trim()
  document.documentElement.style.setProperty('--sb-w', val + 'rem')
  if (sbVisible) {
    mainWrap.style.marginLeft = val + 'rem'
  }
})

/* ---------------------------
   Group toggles
--------------------------- */
btnUngrouped.addEventListener('click', () => {
  groupByDomain = false
  if (currentIndex !== null) renderContent(currentIndex)
})
btnGrouped.addEventListener('click', () => {
  groupByDomain = true
  if (currentIndex !== null) renderContent(currentIndex)
})

/* ---------------------------
   Load File & Drag/Drop
--------------------------- */
inFile.addEventListener('change', handleFileSelect)

dropArea.addEventListener('dragenter', (e) => e.preventDefault())
dropArea.addEventListener('dragover', (e) => {
  e.preventDefault()
  dropArea.classList.add('bg-gray-800')
})
dropArea.addEventListener('dragleave', () => {
  dropArea.classList.remove('bg-gray-800')
})
dropArea.addEventListener('drop', (e) => {
  e.preventDefault()
  dropArea.classList.remove('bg-gray-800')
  const file = e.dataTransfer.files[0]
  if (file) readJson(file)
})

sbDrop.addEventListener('dragenter', (e) => e.preventDefault())
sbDrop.addEventListener('dragover', (e) => {
  e.preventDefault()
  sbDrop.classList.add('bg-gray-700', 'border-blue-500')
})
sbDrop.addEventListener('dragleave', () => {
  sbDrop.classList.remove('bg-gray-700', 'border-blue-500')
})
sbDrop.addEventListener('drop', (e) => {
  e.preventDefault()
  sbDrop.classList.remove('bg-gray-700', 'border-blue-500')
  const file = e.dataTransfer.files[0]
  if (file) readJson(file)
})

function handleFileSelect(e) {
  const file = e.target.files[0]
  if (file) readJson(file)
}

function readJson(file) {
  const reader = new FileReader()
  reader.onload = (evt) => {
    try {
      const text = evt.target.result.replace(/^\uFEFF/, '')
      const parsed = JSON.parse(text)
      if (!Array.isArray(parsed)) {
        throw new Error('JSON must be an array')
      }
      addJsonItem(parsed)
    } catch (err) {
      showStatus('Invalid JSON file: ' + err.message, 'error')
      console.error(err)
    }
  }
  reader.onerror = () => {
    showStatus('Error reading file', 'error')
    console.error(reader.error)
  }
  reader.readAsText(file)
}

/* ---------------------------
   Add / Remove JSON items
--------------------------- */
function addJsonItem(jsonData) {
  const item = {
    id: Date.now(),
    tabs: jsonData,
    time: Date.now(),
    title: `File #${jsList.length + 1}`
  }
  jsList.push(item)
  currentIndex = jsList.length - 1
  renderSidebar()
  renderContent(currentIndex)
}

async function removeJsonItem(idx) {
  const item = jsList[idx];
  
  try {
    // Delete from Supabase
    const { error } = await supabase
      .from('json-links-2')
      .delete()
      .eq('id', item.id);

    if (error) throw error;

    // Remove from local array and update UI
    jsList.splice(idx, 1);
    if (currentIndex === idx) currentIndex = null;
    renderSidebar();
    if (currentIndex === null || currentIndex >= jsList.length) {
      mainOut.innerHTML = '';
    } else {
      renderContent(currentIndex);
    }
    
    showStatus('Session deleted successfully');
  } catch (err) {
    console.error('Delete error:', err);
    showStatus('Failed to delete session: ' + err.message, 'error');
  }
}

/* ---------------------------
   Sidebar rendering
--------------------------- */
function renderSidebar() {
  sbList.innerHTML = ''
  jsList.forEach((item, idx) => {
    const row = document.createElement('div')
    row.id = `sbItem${idx}`
    row.className = 'p-2 border-b border-gray-700 flex items-center justify-between hover:bg-gray-800 cursor-pointer'

    const left = document.createElement('div')
    left.className = 'text-sm leading-relaxed flex flex-col flex-grow'
    left.id = `sbItemLabel${idx}`

    // Add editable title
    const titleWrap = document.createElement('div')
    titleWrap.className = 'flex items-center'
    
    const titleText = document.createElement('span')
    titleText.textContent = item.title
    titleText.className = 'font-medium'
    
    const linkCount = document.createElement('span')
    linkCount.className = 'text-xs text-gray-400 ml-2'
    linkCount.textContent = `(${item.tabs.reduce((acc, session) => acc + (session.tabs?.length || 0), 0)} links)`
    
    const editIcon = document.createElement('i')
    editIcon.className = 'fa-solid fa-pen text-xs ml-2 text-gray-400 hover:text-blue-400 cursor-pointer'
    editIcon.title = 'Click to edit title'
    
    titleWrap.appendChild(titleText)
    titleWrap.appendChild(linkCount)
    titleWrap.appendChild(editIcon)

    const timeStamp = document.createElement('span')
    timeStamp.textContent = new Date(item.time).toLocaleString()
    timeStamp.className = 'text-gray-400 text-xs'

    left.appendChild(titleWrap)
    left.appendChild(timeStamp)

    // Add title editing functionality - only on edit icon click
    editIcon.addEventListener('click', async (e) => {
      e.stopPropagation() // Prevent row click
      const input = document.createElement('input')
      input.type = 'text'
      input.value = item.title
      input.className = 'bg-gray-700 text-white px-2 py-1 rounded w-full outline-none border border-blue-500'
      
      titleText.replaceWith(input)
      linkCount.style.display = 'none'
      editIcon.style.display = 'none'
      input.focus()
      
      const saveTitle = async () => {
        const newTitle = input.value.trim()
        if (newTitle && newTitle !== item.title) {
          item.title = newTitle
          try {
            // Update title in Supabase if connected
            if (supabase) {
              const { error } = await supabase
                .from('json-links-2')
                .update({ title: newTitle })
                .eq('id', item.id)
              
              if (error) throw error
            }
            showStatus('Title updated successfully')
          } catch (err) {
            console.error('Failed to update title:', err)
            showStatus('Failed to update title: ' + err.message, 'error')
          }
        }
        titleText.textContent = item.title
        input.replaceWith(titleText)
        linkCount.style.display = ''
        editIcon.style.display = ''
      }

      input.addEventListener('blur', saveTitle)
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          saveTitle()
        } else if (e.key === 'Escape') {
          titleText.textContent = item.title
          input.replaceWith(titleText)
          linkCount.style.display = ''
          editIcon.style.display = ''
        }
      })
    })

    row.appendChild(left)

    // Add delete button
    const deleteBtn = document.createElement('button')
    deleteBtn.className = 'text-gray-400 hover:text-red-500 p-1'
    deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i>'
    deleteBtn.onclick = (e) => {
      e.stopPropagation()
      if (confirm('Are you sure you want to delete this item?')) {
        removeJsonItem(idx)
      }
    }
    row.appendChild(deleteBtn)

    row.addEventListener('click', () => {
      currentIndex = idx
      renderContent(idx)
    })

    sbList.appendChild(row)
  })
}

/* ---------------------------
   Main content rendering
--------------------------- */
function renderContent(idx) {
  const item = jsList[idx]
  if (!item) return
  mainOut.innerHTML = ''

  if (!Array.isArray(item.tabs)) {
    mainOut.textContent = 'JSON is not an array of sessions.'
    return
  }

  item.tabs.forEach((session, i) => {
    const wrap = document.createElement('div')
    wrap.className = 'mb-6 p-4 border border-gray-700 rounded'

    const heading = document.createElement('h2')
    heading.className = 'font-semibold mb-2 text-lg'
    heading.textContent = session.time
      ? `Session #${i + 1} — ${new Date(session.time).toLocaleString()}`
      : `Session #${i + 1}`
    wrap.appendChild(heading)

    // Add link count to session
    const linkCount = document.createElement('span')
    linkCount.className = 'text-sm text-gray-400 ml-2'
    linkCount.textContent = `(${session.tabs.length} links)`
    heading.appendChild(linkCount)

    if (!session.tabs || !Array.isArray(session.tabs)) {
      const msg = document.createElement('p')
      msg.textContent = 'No tabs in this session.'
      wrap.appendChild(msg)
      mainOut.appendChild(wrap)
      return
    }

    if (groupByDomain) {
      const grouped = _.groupBy(session.tabs, (t) => {
        try {
          return new URL(t.url).hostname || 'unknown'
        } catch {
          return 'unknown'
        }
      })
      for (const domain in grouped) {
        const domainTitle = document.createElement('h3')
        domainTitle.className = 'mt-4 text-md font-medium'
        domainTitle.textContent = domain
        wrap.appendChild(domainTitle)

        const ul = document.createElement('ul')
        ul.className = 'list-disc list-inside ml-4'
        grouped[domain].forEach((tab) => {
          const li = document.createElement('li')
          li.className = 'my-1'

          if (tab.favIconUrl) {
            const icon = document.createElement('img')
            icon.src = tab.favIconUrl
            icon.alt = 'fav icon'
            icon.className = 'inline-block w-4 h-4 mr-2 align-middle'
            li.appendChild(icon)
          }

          const link = document.createElement('a')
          link.href = tab.url || '#'
          link.target = '_blank'
          link.className = 'text-blue-400 hover:underline align-middle'
          link.textContent = tab.title || tab.url || 'Untitled'
          
          // Add right-click menu for link title editing
          link.addEventListener('contextmenu', (e) => {
            e.preventDefault()
            const input = document.createElement('input')
            input.type = 'text'
            input.value = link.textContent
            input.className = 'bg-gray-700 text-white px-2 py-1 rounded w-full outline-none border border-blue-500'
            
            link.replaceWith(input)
            input.focus()
            
            const saveTitle = () => {
              const newTitle = input.value.trim()
              if (newTitle) {
                tab.title = newTitle
                link.textContent = newTitle
              }
              input.replaceWith(link)
            }

            input.addEventListener('blur', saveTitle)
            input.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                saveTitle()
              } else if (e.key === 'Escape') {
                input.replaceWith(link)
              }
            })
          })
          
          li.appendChild(link)
          ul.appendChild(li)
        })
        wrap.appendChild(ul)
      }
    } else {
      // Ungrouped
      const ul = document.createElement('ul')
      ul.className = 'list-disc list-inside ml-4'
      session.tabs.forEach((tab) => {
        const li = document.createElement('li')
        li.className = 'my-1'

        if (tab.favIconUrl) {
          const icon = document.createElement('img')
          icon.src = tab.favIconUrl
          icon.alt = 'fav icon'
          icon.className = 'inline-block w-4 h-4 mr-2 align-middle'
          li.appendChild(icon)
        }

        const link = document.createElement('a')
        link.href = tab.url || '#'
        link.target = '_blank'
        link.className = 'text-blue-400 hover:underline align-middle'
        link.textContent = tab.title || tab.url || 'Untitled'
        
        // Add right-click menu for link title editing
        link.addEventListener('contextmenu', (e) => {
          e.preventDefault()
          const input = document.createElement('input')
          input.type = 'text'
          input.value = link.textContent
          input.className = 'bg-gray-700 text-white px-2 py-1 rounded w-full outline-none border border-blue-500'
          
          link.replaceWith(input)
          input.focus()
          
          const saveTitle = () => {
            const newTitle = input.value.trim()
            if (newTitle) {
              tab.title = newTitle
              link.textContent = newTitle
            }
            input.replaceWith(link)
          }

          input.addEventListener('blur', saveTitle)
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              saveTitle()
            } else if (e.key === 'Escape') {
              input.replaceWith(link)
            }
          })
        })
        
        li.appendChild(link)
        ul.appendChild(li)
      })
      wrap.appendChild(ul)
    }

    mainOut.appendChild(wrap)
  })
}

/* ---------------------------
   Status Message Handling
--------------------------- */
function showStatus(message, type = 'info') {
  statusMessage.textContent = message
  statusMessage.className = type === 'error' ? 'bg-red-500' : 'bg-gray-800'
  statusMessage.classList.remove('status-hidden')
  
  // Hide after 3 seconds
  setTimeout(() => {
    statusMessage.classList.add('status-hidden')
  }, 3000)
}

/* ---------------------------
   Save to Supabase
--------------------------- */
btnSave.addEventListener('click', async () => {
  if (!jsList.length || currentIndex === null) {
    showStatus('No JSON data to save!', 'error')
    return
  }

  try {
    showStatus('Saving to Supabase...')
    
    const currentItem = jsList[currentIndex]

    const { data, error } = await supabase
      .from('json-links-2')
      .insert({
        title: currentItem.title,
        time: currentItem.time,
        tabs: currentItem.tabs
      })
      .select()

    if (error) throw error

    // Update local item with database ID
    if (data && data[0]) {
      currentItem.id = data[0].id
    }

    showStatus('Successfully saved to database!')
    console.log('Inserted record:', data)
  } catch (err) {
    console.error('Supabase error:', err)
    showStatus(`Error: ${err.message || 'Failed to save to database'}`, 'error')
  }
})

/* ---------------------------
   Load data from Supabase
--------------------------- */
async function loadFromSupabase() {
  try {
    showStatus('Loading saved sessions...')
    
    const { data, error } = await supabase
      .from('json-links-2')
      .select('id, title, time, tabs, created_at')
      .order('created_at', { ascending: false })

    if (error) throw error

    if (data && data.length > 0) {
      data.forEach(record => {
        const item = {
          id: record.id,
          title: record.title || `File #${jsList.length + 1}`,
          tabs: record.tabs || [],
          time: record.time
        }
        jsList.push(item)
      })
      
      currentIndex = 0
      renderSidebar()
      renderContent(currentIndex)
      showStatus(`Loaded ${data.length} files from database`)
    }
  } catch (err) {
    console.error('Supabase error:', err)
    showStatus(`Error: ${err.message || 'Failed to load from database'}`, 'error')
  }
}

// Load data when the page loads
document.addEventListener('DOMContentLoaded', loadFromSupabase) 