# macOS Apps JSON Database

A comprehensive, categorized database of macOS applications for use with web interfaces and automation tools.

## Overview

This project provides a structured JSON database of macOS applications organized by category, designed to work with web interfaces that can launch applications via shortcuts.

## JSON Structure

The data is organized in a nested structure with the following format:

```json
{
  "categories": {
    "CategoryName": [
      {
        "name": "App Display Name",
        "sort_name": "Custom Sort Name (optional)",
        "launch_name": "Launch Command Name (optional)"
      }
    ]
  },
  "metadata": {
    "total_apps": 58,
    "last_updated": "2025-12-02",
    "version": "2.0",
    "description": "Comprehensive list of macOS applications categorized for easy navigation"
  }
}
```

## Field Descriptions

### Required Fields

- **name**: The display name of the application (what users see)
- **category**: The category grouping (System, Utilities, Productivity, etc.)

### Optional Fields

- **sort_name**: Custom name used for sorting within categories (e.g., "Text Editor" for TextEdit)
- **launch_name**: The actual name used when launching the app via shortcuts (e.g., "TextEdit" for launching)

## Categories

The applications are organized into the following categories:

- **System**: Core macOS system applications
- **Utilities**: Utility and helper applications
- **Productivity**: Productivity and office applications
- **Communication**: Communication and messaging apps
- **Navigation**: Maps and navigation applications
- **Entertainment**: Music, video, and entertainment apps
- **Media**: Media creation and editing applications
- **Internet**: Web browsers and internet tools
- **Developer**: Development tools and IDEs
- **Design**: Design and creative applications

## Usage

### Web Interface Integration

The JSON data is designed to work with the accompanying HTML interface (`macOS_Apps-3_dynamic-ext_json.html`) which:

1. Fetches the JSON data
2. Groups apps by category
3. Creates clickable buttons that launch apps via shortcuts
4. Maintains a "Recent Apps" section using localStorage

### Example Usage in JavaScript

```javascript
fetch("macOS_Apps.json")
  .then((response) => response.json())
  .then((data) => {
    // Access all categories
    const categories = data.categories;

    // Access specific category
    const systemApps = data.categories.System;

    // Access metadata
    const totalApps = data.metadata.total_apps;
  });
```

## Special Cases

Some applications have custom sort names and launch names:

- **TextEdit**: Sorts as "Text Editor" but launches as "TextEdit"
- **Time Machine**: Sorts as "Backup" but launches as "Time Machine"
- **QuickTime Player**: Sorts as "QuickTime" but launches as "QuickTime Player"

## Maintenance

### Adding New Apps

To add a new application, add it to the appropriate category array:

```json
"NewCategory": [
  { "name": "New App" },
  { "name": "Another App", "sort_name": "Custom Sort", "launch_name": "LaunchName" }
]
```

### Updating Existing Apps

To update an existing app, find it in its category and modify the fields as needed.

## Version History

- **v2.0**: Restructured to group by category, added metadata
- **v1.0**: Initial flat array structure

## License

This project is open source and available for personal and commercial use.

## Support

For issues or suggestions, please open an issue on the GitHub repository.

---

**Note**: This JSON database is designed to work with the `open_app_from_neocities` shortcut for launching applications.
