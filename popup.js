/**
 * popup.js - Main JavaScript for AI Link Index Mapper
 * 
 * This file handles all the logic for:
 * - Capturing the current tab URL
 * - Saving links to chrome.storage.local
 * - Loading and displaying saved links
 * - Deleting individual links or all links
 * 
 * LEARNING NOTES:
 * ---------------
 * chrome.storage.local is perfect for extensions because:
 * 1. Data persists even after browser restart
 * 2. It's asynchronous (doesn't block the UI)
 * 3. Can store up to 10MB of data
 * 4. Data is stored per-extension (private to your extension)
 */

// ==========================================
// CONSTANTS AND CONFIGURATION
// ==========================================

/**
 * The key used to store our links array in chrome.storage.local
 * Using a constant prevents typos and makes it easy to change
 */
const STORAGE_KEY = 'savedLinks';

// ==========================================
// DOM ELEMENT REFERENCES
// ==========================================

/**
 * Get references to all the DOM elements we need to interact with
 * We do this once when the script loads for better performance
 */
const elements = {
  // Input fields
  urlInput: document.getElementById('urlInput'),
  titleInput: document.getElementById('titleInput'),
  purposeInput: document.getElementById('purposeInput'),
  
  // Buttons
  captureBtn: document.getElementById('captureBtn'),
  saveBtn: document.getElementById('saveBtn'),
  deleteAllBtn: document.getElementById('deleteAllBtn'),
  
  // Display areas
  linksContainer: document.getElementById('linksContainer'),
  linkCount: document.getElementById('linkCount')
};

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Initialize the extension when the popup opens
 * This runs every time you click the extension icon
 */
document.addEventListener('DOMContentLoaded', () => {
  console.log('AI Link Index Mapper initialized');
  
  // Load any previously saved links
  loadLinks();
  
  // Set up all event listeners
  setupEventListeners();
});

/**
 * Set up all the event listeners for buttons and inputs
 */
function setupEventListeners() {
  // Capture URL button click
  elements.captureBtn.addEventListener('click', captureCurrentTab);
  
  // Save link button click
  elements.saveBtn.addEventListener('click', saveLink);
  
  // Delete all button click
  elements.deleteAllBtn.addEventListener('click', deleteAllLinks);
  
  // Allow pressing Enter to save (better UX)
  elements.purposeInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
      saveLink();
    }
  });
}

// ==========================================
// CORE FUNCTIONS
// ==========================================

/**
 * Capture the URL of the currently active tab
 * 
 * HOW IT WORKS:
 * 1. chrome.tabs.query() finds tabs matching our criteria
 * 2. We ask for 'active: true' (the focused tab) in 'currentWindow: true' (current browser window)
 * 3. It returns an array of tabs (in our case, just one)
 * 4. We extract the URL and put it in our input field
 */
async function captureCurrentTab() {
  try {
    // Query for the active tab in the current window
    const [activeTab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });
    
    // Check if we got a valid tab with a URL
    if (activeTab && activeTab.url) {
      // Put the URL in our input field
      elements.urlInput.value = activeTab.url;
      
      // Auto-fill the title if the tab has one (saves user time)
      if (activeTab.title && !elements.titleInput.value) {
        elements.titleInput.value = activeTab.title;
      }
      
      // Focus on the title input so user can edit it
      elements.titleInput.focus();
      elements.titleInput.select();
      
      showToast('URL captured!');
    } else {
      showToast('Could not capture URL', true);
    }
  } catch (error) {
    console.error('Error capturing tab:', error);
    showToast('Error capturing URL', true);
  }
}

/**
 * Save a new link to storage
 * 
 * HOW IT WORKS:
 * 1. Get values from input fields
 * 2. Validate that required fields are filled
 * 3. Create a link object with a unique ID
 * 4. Get existing links from storage
 * 5. Add new link to the beginning of the array
 * 6. Save updated array back to storage
 * 7. Refresh the display
 */
async function saveLink() {
  // Get values from inputs and remove extra whitespace
  const url = elements.urlInput.value.trim();
  const title = elements.titleInput.value.trim();
  const purpose = elements.purposeInput.value.trim();
  
  // Validate required fields
  if (!url) {
    showToast('Please capture a URL first!', true);
    return;
  }
  
  if (!title) {
    showToast('Please enter a title!', true);
    elements.titleInput.focus();
    return;
  }
  
  // Create a new link object
  const newLink = {
    // Generate a unique ID using timestamp + random number
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    url: url,
    title: title,
    purpose: purpose || 'Uncategorized', // Default if no purpose given
    createdAt: new Date().toISOString() // Store when it was created
  };
  
  try {
    // Get existing links from storage
    const existingLinks = await getLinksFromStorage();
    
    // Add new link at the beginning (most recent first)
    existingLinks.unshift(newLink);
    
    // Save updated array to storage
    await saveLinksToStorage(existingLinks);
    
    // Clear the input fields
    clearInputs();
    
    // Refresh the display
    displayLinks(existingLinks);
    
    showToast('Link saved successfully!');
  } catch (error) {
    console.error('Error saving link:', error);
    showToast('Error saving link', true);
  }
}

/**
 * Delete a single link by its ID
 * 
 * @param {string} linkId - The unique ID of the link to delete
 */
async function deleteLink(linkId) {
  try {
    // Get current links
    const links = await getLinksFromStorage();
    
    // Filter out the link with the matching ID
    const updatedLinks = links.filter(link => link.id !== linkId);
    
    // Save the updated array
    await saveLinksToStorage(updatedLinks);
    
    // Refresh the display
    displayLinks(updatedLinks);
    
    showToast('Link deleted');
  } catch (error) {
    console.error('Error deleting link:', error);
    showToast('Error deleting link', true);
  }
}

/**
 * Delete all saved links
 * Shows a confirmation before deleting
 */
async function deleteAllLinks() {
  // Confirm with the user before deleting everything
  const confirmed = confirm('Are you sure you want to delete ALL saved links? This cannot be undone.');
  
  if (!confirmed) {
    return;
  }
  
  try {
    // Save an empty array to storage
    await saveLinksToStorage([]);
    
    // Refresh the display
    displayLinks([]);
    
    showToast('All links deleted');
  } catch (error) {
    console.error('Error deleting all links:', error);
    showToast('Error deleting links', true);
  }
}

/**
 * Open a link in a new tab
 * 
 * @param {string} url - The URL to open
 */
function openLink(url) {
  // Create a new tab with the specified URL
  chrome.tabs.create({ url: url });
}

// ==========================================
// STORAGE FUNCTIONS
// ==========================================

/**
 * Get all links from chrome.storage.local
 * 
 * BEST PRACTICE:
 * Always wrap storage operations in try-catch
 * Always provide a default value in case storage is empty
 * 
 * @returns {Promise<Array>} Array of saved links
 */
async function getLinksFromStorage() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      // Check for errors
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
        return;
      }
      
      // Return the links array, or empty array if nothing saved yet
      resolve(result[STORAGE_KEY] || []);
    });
  });
}

/**
 * Save links array to chrome.storage.local
 * 
 * BEST PRACTICE:
 * Use an object with the storage key as property
 * This allows you to store multiple different things
 * 
 * @param {Array} links - Array of link objects to save
 * @returns {Promise<void>}
 */
async function saveLinksToStorage(links) {
  return new Promise((resolve, reject) => {
    // Create an object with our storage key
    const data = {
      [STORAGE_KEY]: links
    };
    
    chrome.storage.local.set(data, () => {
      // Check for errors
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
        return;
      }
      
      resolve();
    });
  });
}

/**
 * Load links from storage and display them
 * Called when the popup opens
 */
async function loadLinks() {
  try {
    const links = await getLinksFromStorage();
    displayLinks(links);
  } catch (error) {
    console.error('Error loading links:', error);
    showToast('Error loading saved links', true);
  }
}

// ==========================================
// DISPLAY FUNCTIONS
// ==========================================

/**
 * Display all links in the UI
 * 
 * @param {Array} links - Array of link objects to display
 */
function displayLinks(links) {
  // Update the link count
  elements.linkCount.textContent = `${links.length} link${links.length !== 1 ? 's' : ''}`;
  
  // Show/hide the delete all button based on whether there are links
  elements.deleteAllBtn.style.display = links.length > 0 ? 'block' : 'none';
  
  // If no links, show empty message
  if (links.length === 0) {
    elements.linksContainer.innerHTML = `
      <p class="empty-message">No links saved yet. Start by capturing a URL!</p>
    `;
    return;
  }
  
  // Generate HTML for all links
  const linksHTML = links.map(link => createLinkCardHTML(link)).join('');
  
  // Insert into the container
  elements.linksContainer.innerHTML = linksHTML;
  
  // Add event listeners to the dynamically created buttons
  attachLinkEventListeners();
}

/**
 * Create HTML for a single link card
 * 
 * @param {Object} link - The link object
 * @returns {string} HTML string for the link card
 */
function createLinkCardHTML(link) {
  // Escape HTML to prevent XSS attacks
  const safeTitle = escapeHTML(link.title);
  const safePurpose = escapeHTML(link.purpose);
  const safeUrl = escapeHTML(link.url);
  
  // Truncate URL for display (full URL stored in data attribute)
  const displayUrl = link.url.length > 50 
    ? link.url.substring(0, 50) + '...' 
    : link.url;
  
  return `
    <div class="link-card" data-id="${link.id}">
      <div class="link-title" title="${safeTitle}">${safeTitle}</div>
      <span class="link-purpose">${safePurpose}</span>
      <div class="link-url" title="${safeUrl}">${escapeHTML(displayUrl)}</div>
      <div class="link-actions">
        <button class="btn btn-small btn-open" data-url="${safeUrl}">
          🔗 Open
        </button>
        <button class="btn btn-small btn-delete" data-id="${link.id}">
          🗑️ Delete
        </button>
      </div>
    </div>
  `;
}

/**
 * Attach event listeners to dynamically created link cards
 * 
 * WHY WE DO THIS:
 * When we create HTML dynamically, the elements don't exist when the page loads.
 * So we need to add event listeners after we create them.
 * 
 * ALTERNATIVE APPROACH:
 * You could use event delegation on the container instead.
 * This would be more efficient for large lists.
 */
function attachLinkEventListeners() {
  // Add click listeners to all "Open" buttons
  document.querySelectorAll('.btn-open').forEach(button => {
    button.addEventListener('click', () => {
      const url = button.dataset.url;
      openLink(url);
    });
  });
  
  // Add click listeners to all "Delete" buttons
  document.querySelectorAll('.link-card .btn-delete').forEach(button => {
    button.addEventListener('click', () => {
      const linkId = button.dataset.id;
      deleteLink(linkId);
    });
  });
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Clear all input fields
 */
function clearInputs() {
  elements.urlInput.value = '';
  elements.titleInput.value = '';
  elements.purposeInput.value = '';
}

/**
 * Show a toast notification message
 * 
 * @param {string} message - The message to display
 * @param {boolean} isError - Whether this is an error message
 */
function showToast(message, isError = false) {
  // Remove any existing toast
  const existingToast = document.querySelector('.toast-message');
  if (existingToast) {
    existingToast.remove();
  }
  
  // Create new toast element
  const toast = document.createElement('div');
  toast.className = `toast-message${isError ? ' error' : ''}`;
  toast.textContent = message;
  
  // Add to the document
  document.body.appendChild(toast);
  
  // Remove after animation completes (2 seconds)
  setTimeout(() => {
    toast.remove();
  }, 2000);
}

/**
 * Escape HTML special characters to prevent XSS attacks
 * 
 * SECURITY NOTE:
 * Always escape user input before inserting into HTML.
 * This prevents malicious scripts from being executed.
 * 
 * @param {string} text - The text to escape
 * @returns {string} Escaped text safe for HTML
 */
function escapeHTML(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==========================================
// CHROME STORAGE BEST PRACTICES (Reference)
// ==========================================

/**
 * BEST PRACTICES FOR chrome.storage:
 * 
 * 1. USE MEANINGFUL KEYS
 *    - Use descriptive constant names like STORAGE_KEY
 *    - Avoid generic names like 'data' or 'stuff'
 * 
 * 2. HANDLE ERRORS
 *    - Always check chrome.runtime.lastError after storage operations
 *    - Wrap operations in try-catch when using Promises
 * 
 * 3. PROVIDE DEFAULTS
 *    - Always have a fallback value (e.g., empty array)
 *    - This prevents errors when storage is empty
 * 
 * 4. DON'T STORE TOO MUCH
 *    - chrome.storage.local has a 10MB limit
 *    - For larger data, consider chrome.storage.sync (100KB limit, but syncs across devices)
 * 
 * 5. BATCH OPERATIONS
 *    - Get/set multiple keys in one call when possible
 *    - Reduces overhead and improves performance
 * 
 * 6. USE ASYNC/AWAIT
 *    - Makes code cleaner and easier to read
 *    - Wrap callback-based APIs in Promises
 * 
 * 7. VALIDATE DATA
 *    - Check data types before saving
 *    - Sanitize user input to prevent issues
 * 
 * EXAMPLE - Listening for storage changes:
 * chrome.storage.onChanged.addListener((changes, area) => {
 *   if (area === 'local' && changes[STORAGE_KEY]) {
 *     console.log('Links updated:', changes[STORAGE_KEY].newValue);
 *   }
 * });
 */
