// Sample product catalog
const products = [
  { id: 'prod1', name: 'Wireless Headphones', price: 79.99, icon: '🎧', description: 'Premium sound quality' },
  { id: 'prod2', name: 'Smart Watch', price: 199.99, icon: '⌚', description: 'Track your fitness' },
  { id: 'prod3', name: 'Laptop Stand', price: 49.99, icon: '💻', description: 'Ergonomic design' },
  { id: 'prod4', name: 'Mechanical Keyboard', price: 129.99, icon: '⌨️', description: 'Tactile feedback' },
  { id: 'prod5', name: 'Wireless Mouse', price: 39.99, icon: '🖱️', description: 'Precision tracking' },
  { id: 'prod6', name: 'USB-C Hub', price: 59.99, icon: '🔌', description: 'Multiple ports' },
  { id: 'prod7', name: 'Phone Case', price: 24.99, icon: '📱', description: 'Protective and stylish' },
  { id: 'prod8', name: 'Portable Charger', price: 44.99, icon: '🔋', description: '20000mAh capacity' },
  { id: 'prod9', name: 'Bluetooth Speaker', price: 89.99, icon: '🔊', description: '360° sound' },
];

// LocalStorage manager for client-side persistence
const LocalStorageManager = {
  CART_KEY: 'shopping_cart_items',
  SYNC_KEY: 'shopping_cart_synced',
  
  saveCart(items) {
    try {
      localStorage.setItem(this.CART_KEY, JSON.stringify(items));
      localStorage.setItem(this.SYNC_KEY, Date.now().toString());
    } catch (error) {
      console.error('Failed to save cart to localStorage:', error);
    }
  },
  
  loadCart() {
    try {
      const data = localStorage.getItem(this.CART_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load cart from localStorage:', error);
      return [];
    }
  },
  
  clearCart() {
    try {
      localStorage.removeItem(this.CART_KEY);
      localStorage.removeItem(this.SYNC_KEY);
    } catch (error) {
      console.error('Failed to clear cart from localStorage:', error);
    }
  },
  
  getLastSyncTime() {
    const timestamp = localStorage.getItem(this.SYNC_KEY);
    return timestamp ? parseInt(timestamp) : 0;
  }
};

// Cart Manager - handles all cart operations
class CartManager {
  constructor() {
    this.cart = { items: [], total: 0 };
    this.isSyncing = false;
  }
  
  async initialize() {
    // Load cart from localStorage first
    const localCart = LocalStorageManager.loadCart();
    
    // Sync with server
    if (localCart.length > 0) {
      await this.syncWithServer(localCart);
    } else {
      await this.fetchCart();
    }
    
    this.render();
  }
  
  async fetchCart() {
    try {
      const response = await fetch('/api/cart');
      const data = await response.json();
      
      if (data.success) {
        this.cart = {
          items: data.items || [],
          total: data.total || 0
        };
        LocalStorageManager.saveCart(this.cart.items);
      }
    } catch (error) {
      console.error('Error fetching cart:', error);
      showNotification('Failed to load cart from server', 'error');
      // Use local cart as fallback
      this.cart.items = LocalStorageManager.loadCart();
      this.calculateTotal();
    }
  }
  
  async syncWithServer(localItems) {
    if (this.isSyncing) return;
    
    this.isSyncing = true;
    try {
      const response = await fetch('/api/cart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: localItems })
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.cart = {
          items: data.items || [],
          total: data.total || 0
        };
        LocalStorageManager.saveCart(this.cart.items);
      }
    } catch (error) {
      console.error('Error syncing cart:', error);
      // Use local cart as fallback
      this.cart.items = localItems;
      this.calculateTotal();
    } finally {
      this.isSyncing = false;
    }
  }
  
  async addToCart(productId, productName, price, quantity) {
    try {
      // Optimistically update UI
      this.updateLocalCart(productId, productName, price, quantity);
      
      const response = await fetch('/api/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, productName, price, quantity })
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.cart = {
          items: data.items || [],
          total: data.total || 0
        };
        LocalStorageManager.saveCart(this.cart.items);
        showNotification(`${productName} added to cart!`);
      } else {
        throw new Error(data.error || 'Failed to add item');
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      showNotification('Failed to add item. Using offline mode.', 'warning');
    }
    
    this.render();
  }
  
  updateLocalCart(productId, productName, price, quantity) {
    const existingItem = this.cart.items.find(item => item.productId === productId);
    
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      this.cart.items.push({
        productId,
        productName,
        price,
        quantity,
        addedAt: Date.now(),
        updatedAt: Date.now()
      });
    }
    
    this.calculateTotal();
    LocalStorageManager.saveCart(this.cart.items);
  }
  
  async updateQuantity(productId, quantity) {
    try {
      const response = await fetch(`/api/cart/update/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.cart = {
          items: data.items || [],
          total: data.total || 0
        };
        LocalStorageManager.saveCart(this.cart.items);
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
      // Update locally as fallback
      const item = this.cart.items.find(i => i.productId === productId);
      if (item) {
        if (quantity === 0) {
          this.cart.items = this.cart.items.filter(i => i.productId !== productId);
        } else {
          item.quantity = quantity;
        }
        this.calculateTotal();
        LocalStorageManager.saveCart(this.cart.items);
      }
    }
    
    this.render();
  }
  
  async removeFromCart(productId) {
    try {
      const response = await fetch(`/api/cart/remove/${productId}`, {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.cart = {
          items: data.items || [],
          total: data.total || 0
        };
        LocalStorageManager.saveCart(this.cart.items);
        showNotification('Item removed from cart');
      }
    } catch (error) {
      console.error('Error removing from cart:', error);
      // Remove locally as fallback
      this.cart.items = this.cart.items.filter(i => i.productId !== productId);
      this.calculateTotal();
      LocalStorageManager.saveCart(this.cart.items);
    }
    
    this.render();
  }
  
  async clearCart() {
    if (!confirm('Are you sure you want to clear your cart?')) return;
    
    try {
      const response = await fetch('/api/cart/clear', {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.cart = {
          items: [],
          total: 0
        };
        LocalStorageManager.clearCart();
        showNotification('Cart cleared');
      }
    } catch (error) {
      console.error('Error clearing cart:', error);
      this.cart.items = [];
      this.cart.total = 0;
      LocalStorageManager.clearCart();
    }
    
    this.render();
  }
  
  calculateTotal() {
    this.cart.total = this.cart.items.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
  }
  
  render() {
    this.renderCartItems();
    this.renderSummary();
  }
  
  renderCartItems() {
    const cartItemsContainer = document.getElementById('cartItems');
    
    if (this.cart.items.length === 0) {
      cartItemsContainer.innerHTML = `
        <div class="empty-cart">
          <div class="empty-cart-icon">🛒</div>
          <p>Your cart is empty</p>
          <p style="font-size: 0.9rem; margin-top: 0.5rem;">Add some products to get started!</p>
        </div>
      `;
      return;
    }
    
    cartItemsContainer.innerHTML = this.cart.items.map(item => `
      <div class="cart-item">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.productName}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)} each</div>
        </div>
        <div class="cart-item-actions">
          <div class="quantity-controls">
            <button class="quantity-btn" onclick="cartManager.updateQuantity('${item.productId}', ${item.quantity - 1})">−</button>
            <span class="quantity-display">${item.quantity}</span>
            <button class="quantity-btn" onclick="cartManager.updateQuantity('${item.productId}', ${item.quantity + 1})">+</button>
          </div>
          <button class="remove-btn" onclick="cartManager.removeFromCart('${item.productId}')" title="Remove item">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor">
              <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
              <path fill-rule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');
  }
  
  renderSummary() {
    const totalItems = this.cart.items.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('totalItems').textContent = totalItems;
    document.getElementById('totalPrice').textContent = `$${this.cart.total.toFixed(2)}`;
    
    const checkoutBtn = document.getElementById('checkoutBtn');
    checkoutBtn.disabled = this.cart.items.length === 0;
  }
}

// Render products
function renderProducts() {
  const productsGrid = document.getElementById('productsGrid');
  
  productsGrid.innerHTML = products.map(product => `
    <div class="product-card">
      <span class="product-icon">${product.icon}</span>
      <h3 class="product-name">${product.name}</h3>
      <p class="product-description">${product.description}</p>
      <div class="product-price">$${product.price.toFixed(2)}</div>
      <div class="product-actions">
        <input type="number" class="quantity-input" id="qty-${product.id}" value="1" min="1" max="99">
        <button class="btn-add" onclick="addProduct('${product.id}')">Add to Cart</button>
      </div>
    </div>
  `).join('');
}

// Add product to cart
function addProduct(productId) {
  const product = products.find(p => p.id === productId);
  const quantityInput = document.getElementById(`qty-${productId}`);
  const quantity = parseInt(quantityInput.value) || 1;
  
  if (!product) return;
  
  cartManager.addToCart(product.id, product.name, product.price, quantity);
  quantityInput.value = 1;
}

// Show notification
function showNotification(message, type = 'success') {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.className = `notification ${type}`;
  
  setTimeout(() => notification.classList.add('show'), 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
  }, 3000);
}

// Initialize cart manager
const cartManager = new CartManager();

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
  renderProducts();
  await cartManager.initialize();
  
  // Setup event listeners
  document.getElementById('clearCartBtn').addEventListener('click', () => {
    cartManager.clearCart();
  });
  
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (cartManager.cart.items.length > 0) {
      showNotification('Checkout feature coming soon! 🎉', 'success');
    }
  });
  
  // Sync cart periodically (every 30 seconds)
  setInterval(async () => {
    if (!cartManager.isSyncing) {
      const localCart = LocalStorageManager.loadCart();
      if (localCart.length > 0) {
        await cartManager.syncWithServer(localCart);
        cartManager.render();
      }
    }
  }, 30000);
});

// Save cart to localStorage before page unload
window.addEventListener('beforeunload', () => {
  LocalStorageManager.saveCart(cartManager.cart.items);
});
