/**
 * Context Menu Component
 * Provides right-click context menus for elements
 */
class ContextMenu {
  constructor({ target = null, menuItems = [], mode = "dark" }) {
    this.target = target;
    this.menuItems = menuItems;
    this.mode = mode;
    this.targetNodes = this.getTargetNodes();
    this.menuItemNodes = this.createMenuItemNodes();
    this.isOpened = false;
    this.currentTarget = null; // Stores the element that triggered the context menu
  }

  getTargetNodes() {
    const nodes = document.querySelectorAll(this.target);
    if (nodes.length === 0) {
      console.error(`ContextMenu: Target "${this.target}" not found`);
    }
    return nodes;
  }

  createMenuItemNodes() {
    if (!this.menuItems.length) {
      console.error("ContextMenu: No menu items provided");
      return [];
    }

    return this.menuItems.map((data, index) => {
      const item = this.createMenuItem(data);
      // Add staggered animation delay
      item.firstChild.style.animationDelay = `${index * 0.08}s`;
      return item;
    });
  }

  createMenuItem(data) {
    const button = document.createElement("BUTTON");
    const item = document.createElement("LI");

    button.innerHTML = data.content;
    button.classList.add("contextMenu-button");
    item.classList.add("contextMenu-item");

    if (data.divider) {
      item.setAttribute("data-divider", data.divider);
    }

    item.appendChild(button);

    // Attach event listeners
    if (data.events) {
      Object.entries(data.events).forEach(([eventType, handler]) => {
        button.addEventListener(eventType, handler);
      });
    }

    return item;
  }

  createMenuContainer() {
    const menuContainer = document.createElement("UL");
    menuContainer.classList.add("contextMenu");
    menuContainer.setAttribute("data-theme", this.mode);
    
    this.menuItemNodes.forEach(item => menuContainer.appendChild(item));
    return menuContainer;
  }

  closeMenu(menu) {
    if (this.isOpened) {
      this.isOpened = false;
      menu.remove();
      // Clear stored target when menu closes
      this.currentTarget = null;
      delete window.__contextTarget;
    }
  }

  positionMenu(menu, clientX, clientY) {
    const { innerWidth, innerHeight } = window;
    const { scrollWidth, scrollHeight } = menu;

    const positionY = clientY + scrollHeight >= innerHeight
      ? innerHeight - scrollHeight - 20
      : clientY;
    
    const positionX = clientX + scrollWidth >= innerWidth
      ? innerWidth - scrollWidth - 20
      : clientX;

    menu.style.setProperty("--width", `${scrollWidth}px`);
    menu.style.setProperty("--height", `${scrollHeight}px`);
    menu.style.setProperty("--top", `${positionY}px`);
    menu.style.setProperty("--left", `${positionX}px`);
  }

  init() {
    const contextMenu = this.createMenuContainer();

    // Global event listeners
    document.addEventListener("click", () => this.closeMenu(contextMenu));
    window.addEventListener("blur", () => this.closeMenu(contextMenu));
    
    document.addEventListener("contextmenu", (e) => {
      const isOnTarget = Array.from(this.targetNodes).some(target => 
        target.contains(e.target)
      );
      if (!isOnTarget) {
        this.closeMenu(contextMenu);
      }
    });

    // Target-specific context menu handlers
    this.targetNodes.forEach(target => {
      target.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.isOpened = true;

        // Store the element that opened the menu globally so external handlers can use it
        this.currentTarget = target;
        window.__contextTarget = target;

        document.body.appendChild(contextMenu);
        this.positionMenu(contextMenu, e.clientX, e.clientY);
      });
    });
  }
} 