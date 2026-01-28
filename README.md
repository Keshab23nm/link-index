# AI Link Index Mapper - Chrome Extension

A Chrome Extension to save and index important links with custom names and purposes.

## 📁 Folder Structure

```
ai-link-index-mapper/
├── icons/                  # Extension icons (you need to add these)
│   ├── icon16.png         # 16x16 pixels (toolbar)
│   ├── icon48.png         # 48x48 pixels (extensions page)
│   └── icon128.png        # 128x128 pixels (Chrome Web Store)
├── manifest.json          # Extension configuration file
├── popup.html             # Main UI structure
├── popup.css              # Styling for the popup
├── popup.js               # All JavaScript logic
└── README.md              # This documentation file
```

## 🚀 How to Install

1. **Open Chrome** and go to `chrome://extensions/`
2. **Enable Developer Mode** (toggle in top-right corner)
3. Click **"Load unpacked"**
4. **Select** the `ai-link-index-mapper` folder
5. The extension icon will appear in your toolbar!

## 🎨 Adding Icons

You need to create/add icons for the extension. You can:
- Use any icon generator online (search "Chrome extension icon generator")
- Create simple icons in any image editor
- Use placeholder icons from sites like [Icons8](https://icons8.com/) or [Flaticon](https://www.flaticon.com/)

**Required sizes:** 16x16, 48x48, and 128x128 pixels (PNG format)

## 📖 How to Use

1. **Click the extension icon** in your Chrome toolbar
2. **Click "Capture URL"** to get the current page's URL
3. **Fill in the title** (auto-filled from page title)
4. **Add a purpose/category** (e.g., "Learning", "AI Tools", "Reference")
5. **Click "Save Link"**
6. View all saved links in the popup
7. Use **"Open"** to visit a saved link
8. Use **"Delete"** to remove individual links
9. Use **"Delete All"** to clear everything

## 🔧 Technical Details

### Manifest V3
This extension uses Chrome's latest Manifest V3 format, which provides:
- Better security through service workers
- Improved performance
- Modern API patterns

### Permissions Used
- `storage` - To save links locally in your browser
- `activeTab` - To capture the current tab's URL
- `tabs` - To access tab information and create new tabs

### Data Storage
- Uses `chrome.storage.local` for persistent storage
- Data survives browser restarts
- Data is private to your browser (not synced)
- Storage limit: 10MB

## 💡 Code Explanation

### How URL Capture Works
```javascript
// chrome.tabs.query finds the active tab
const [activeTab] = await chrome.tabs.query({
  active: true,
  currentWindow: true
});
// Then we can access activeTab.url and activeTab.title
```

### How Storage Works
```javascript
// SAVING data
chrome.storage.local.set({ savedLinks: linksArray });

// LOADING data
chrome.storage.local.get(['savedLinks'], (result) => {
  const links = result.savedLinks || [];
});
```

### Link Object Structure
```javascript
{
  id: "unique-id-here",
  url: "https://example.com",
  title: "My Link Title",
  purpose: "Learning",
  createdAt: "2024-01-29T12:00:00.000Z"
}
```

## 🛡️ Security Features

- HTML escaping prevents XSS attacks
- Input validation ensures data integrity
- Readonly URL field prevents manual tampering

## 🐛 Troubleshooting

**Extension not showing?**
- Make sure Developer Mode is enabled
- Try reloading the extension

**Can't capture URL?**
- Some special Chrome pages (chrome://) can't be captured
- Try on a regular website

**Links not saving?**
- Check browser console for errors (right-click popup → Inspect)
- Make sure you have the required permissions

## 📝 License

Free to use and modify. Happy coding!
