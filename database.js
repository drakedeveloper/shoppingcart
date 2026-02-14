const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'shopping_cart.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

/**
 * Initialize database tables
 */
function initialize() {
  console.log('Initializing database...');
  
  // Create carts table to track sessions
  db.exec(`
    CREATE TABLE IF NOT EXISTS carts (
      session_id TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);

  // Create cart_items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      added_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES carts(session_id) ON DELETE CASCADE,
      UNIQUE(session_id, product_id)
    )
  `);

  // Create indexes for better performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_cart_items_session 
    ON cart_items(session_id)
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_cart_items_updated 
    ON cart_items(updated_at)
  `);

  console.log('Database initialized successfully at:', dbPath);
}

/**
 * Get or create cart for a session
 */
function getOrCreateCart(sessionId) {
  const now = Date.now();
  
  const cart = db.prepare('SELECT * FROM carts WHERE session_id = ?').get(sessionId);
  
  if (!cart) {
    db.prepare(`
      INSERT INTO carts (session_id, created_at, updated_at)
      VALUES (?, ?, ?)
    `).run(sessionId, now, now);
  } else {
    // Update the cart's updated_at timestamp
    db.prepare('UPDATE carts SET updated_at = ? WHERE session_id = ?')
      .run(now, sessionId);
  }
}

/**
 * Get all items in a cart
 */
function getCartItems(sessionId) {
  getOrCreateCart(sessionId);
  
  const items = db.prepare(`
    SELECT product_id, product_name, price, quantity, added_at, updated_at
    FROM cart_items
    WHERE session_id = ?
    ORDER BY added_at DESC
  `).all(sessionId);
  
  return items.map(item => ({
    productId: item.product_id,
    productName: item.product_name,
    price: item.price,
    quantity: item.quantity,
    addedAt: item.added_at,
    updatedAt: item.updated_at
  }));
}

/**
 * Add or update item in cart
 */
function addCartItem(sessionId, productId, productName, price, quantity) {
  getOrCreateCart(sessionId);
  const now = Date.now();
  
  // Check if item already exists
  const existing = db.prepare(`
    SELECT quantity FROM cart_items 
    WHERE session_id = ? AND product_id = ?
  `).get(sessionId, productId);
  
  if (existing) {
    // Update quantity (add to existing)
    db.prepare(`
      UPDATE cart_items 
      SET quantity = quantity + ?, updated_at = ?
      WHERE session_id = ? AND product_id = ?
    `).run(quantity, now, sessionId, productId);
  } else {
    // Insert new item
    db.prepare(`
      INSERT INTO cart_items (session_id, product_id, product_name, price, quantity, added_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(sessionId, productId, productName, price, quantity, now, now);
  }
  
  // Update cart timestamp
  db.prepare('UPDATE carts SET updated_at = ? WHERE session_id = ?')
    .run(now, sessionId);
}

/**
 * Update item quantity
 */
function updateCartItemQuantity(sessionId, productId, quantity) {
  const now = Date.now();
  
  db.prepare(`
    UPDATE cart_items 
    SET quantity = ?, updated_at = ?
    WHERE session_id = ? AND product_id = ?
  `).run(quantity, now, sessionId, productId);
  
  // Update cart timestamp
  db.prepare('UPDATE carts SET updated_at = ? WHERE session_id = ?')
    .run(now, sessionId);
}

/**
 * Remove item from cart
 */
function removeCartItem(sessionId, productId) {
  db.prepare(`
    DELETE FROM cart_items
    WHERE session_id = ? AND product_id = ?
  `).run(sessionId, productId);
  
  // Update cart timestamp
  const now = Date.now();
  db.prepare('UPDATE carts SET updated_at = ? WHERE session_id = ?')
    .run(now, sessionId);
}

/**
 * Clear all items from cart
 */
function clearCart(sessionId) {
  db.prepare('DELETE FROM cart_items WHERE session_id = ?').run(sessionId);
  
  // Update cart timestamp
  const now = Date.now();
  db.prepare('UPDATE carts SET updated_at = ? WHERE session_id = ?')
    .run(now, sessionId);
}

/**
 * Clean up carts and items older than 7 days
 */
function cleanupExpiredCarts() {
  const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
  
  // First, delete expired cart items
  const itemsDeleted = db.prepare(`
    DELETE FROM cart_items
    WHERE updated_at < ?
  `).run(sevenDaysAgo);
  
  // Then, delete empty carts or carts older than 7 days
  const cartsDeleted = db.prepare(`
    DELETE FROM carts
    WHERE updated_at < ?
    OR session_id NOT IN (SELECT DISTINCT session_id FROM cart_items)
  `).run(sevenDaysAgo);
  
  console.log(`Cleanup completed: ${itemsDeleted.changes} items, ${cartsDeleted.changes} carts removed`);
  
  return {
    itemsDeleted: itemsDeleted.changes,
    cartsDeleted: cartsDeleted.changes
  };
}

/**
 * Get statistics
 */
function getStatistics() {
  const stats = {
    totalCarts: db.prepare('SELECT COUNT(*) as count FROM carts').get().count,
    totalItems: db.prepare('SELECT COUNT(*) as count FROM cart_items').get().count,
    activeCarts: db.prepare(`
      SELECT COUNT(*) as count FROM carts 
      WHERE updated_at > ?
    `).get(Date.now() - (24 * 60 * 60 * 1000)).count // Active in last 24h
  };
  
  return stats;
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nClosing database connection...');
  db.close();
  process.exit(0);
});

module.exports = {
  initialize,
  getCartItems,
  addCartItem,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
  cleanupExpiredCarts,
  getStatistics
};
