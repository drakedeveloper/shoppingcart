const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Session configuration
app.use(session({
  secret: 'shopping-cart-secret-key-' + uuidv4(),
  resave: false,
  saveUninitialized: true,
  cookie: {
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    httpOnly: true
  }
}));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Initialize database
db.initialize();

// Run cleanup on startup and then every hour
db.cleanupExpiredCarts();
setInterval(() => {
  console.log('Running scheduled cart cleanup...');
  db.cleanupExpiredCarts();
}, 60 * 60 * 1000); // Every hour

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Get cart for current session
app.get('/api/cart', (req, res) => {
  try {
    const sessionId = req.session.id;
    const cartItems = db.getCartItems(sessionId);
    res.json({
      success: true,
      sessionId: sessionId,
      items: cartItems,
      total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    });
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add item to cart
app.post('/api/cart/add', (req, res) => {
  try {
    const sessionId = req.session.id;
    const { productId, productName, price, quantity = 1 } = req.body;

    if (!productId || !productName || !price) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: productId, productName, price' 
      });
    }

    db.addCartItem(sessionId, productId, productName, parseFloat(price), parseInt(quantity));
    const cartItems = db.getCartItems(sessionId);

    res.json({
      success: true,
      message: 'Item added to cart',
      items: cartItems,
      total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    });
  } catch (error) {
    console.error('Error adding to cart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update item quantity
app.put('/api/cart/update/:productId', (req, res) => {
  try {
    const sessionId = req.session.id;
    const { productId } = req.params;
    const { quantity } = req.body;

    if (quantity === undefined || quantity < 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid quantity' 
      });
    }

    if (quantity === 0) {
      db.removeCartItem(sessionId, productId);
    } else {
      db.updateCartItemQuantity(sessionId, productId, parseInt(quantity));
    }

    const cartItems = db.getCartItems(sessionId);

    res.json({
      success: true,
      message: 'Cart updated',
      items: cartItems,
      total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    });
  } catch (error) {
    console.error('Error updating cart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Remove item from cart
app.delete('/api/cart/remove/:productId', (req, res) => {
  try {
    const sessionId = req.session.id;
    const { productId } = req.params;

    db.removeCartItem(sessionId, productId);
    const cartItems = db.getCartItems(sessionId);

    res.json({
      success: true,
      message: 'Item removed from cart',
      items: cartItems,
      total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    });
  } catch (error) {
    console.error('Error removing from cart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Clear entire cart
app.delete('/api/cart/clear', (req, res) => {
  try {
    const sessionId = req.session.id;
    db.clearCart(sessionId);

    res.json({
      success: true,
      message: 'Cart cleared',
      items: [],
      total: 0
    });
  } catch (error) {
    console.error('Error clearing cart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Sync cart from client (merge client-side localStorage with server)
app.post('/api/cart/sync', (req, res) => {
  try {
    const sessionId = req.session.id;
    const { items } = req.body;

    if (!Array.isArray(items)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Items must be an array' 
      });
    }

    // Merge client items with server cart
    items.forEach(item => {
      if (item.productId && item.productName && item.price && item.quantity > 0) {
        db.addCartItem(sessionId, item.productId, item.productName, 
                       parseFloat(item.price), parseInt(item.quantity));
      }
    });

    const cartItems = db.getCartItems(sessionId);

    res.json({
      success: true,
      message: 'Cart synchronized',
      items: cartItems,
      total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    });
  } catch (error) {
    console.error('Error syncing cart:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Shopping cart server running on http://localhost:${PORT}`);
  console.log('Features enabled:');
  console.log('✓ Browser persistence (localStorage + cookies)');
  console.log('✓ Server persistence (SQLite database)');
  console.log('✓ Multi-user support (session-based)');
  console.log('✓ Auto-cleanup (7-day expiration)');
});
