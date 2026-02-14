# Persistent Shopping Cart System

A robust e-commerce shopping cart solution that solves the common problem of disappearing carts. This implementation ensures your customers never lose their cart data, even when closing their browser or if the server restarts.

## 🎯 Problem Solved

Users were frustrated because:
- Cart data was lost when closing the browser
- Carts reset when the server restarted
- No support for multiple users on different devices
- No mechanism to clean up old abandoned carts

## ✨ Features

### 1. **Browser Persistence**
- Cart data is automatically saved to `localStorage`
- Survives browser close/reopen
- Instant cart restoration on revisit
- Works offline with automatic sync when back online

### 2. **Server Persistence**
- SQLite database for permanent storage
- Survives server restarts and crashes
- ACID-compliant transactions
- Zero data loss

### 3. **Multi-User Support**
- Session-based cart identification
- Each browser/device maintains separate cart
- Secure session cookies (30-day expiration)
- No authentication required

### 4. **Auto-Cleanup Mechanism**
- Automatically removes items older than 7 days
- Runs on server startup and hourly thereafter
- Prevents database bloat
- Improves performance

## 🏗️ Architecture

```
┌─────────────────┐
│   Frontend      │
│  (Browser)      │
│                 │
│  • localStorage │──┐
│  • Session      │  │  Dual persistence
│  • UI/UX        │  │  for reliability
└────────┬────────┘  │
         │           │
         │ HTTP      │
         │ API       │
         ▼           │
┌─────────────────┐  │
│   Backend       │  │
│  (Express)      │  │
│                 │  │
│  • Sessions     │  │
│  • API Routes   │  │
│  • Cleanup Jobs │  │
└────────┬────────┘  │
         │           │
         ▼           ▼
┌─────────────────────┐
│   SQLite Database   │
│                     │
│  • carts table      │
│  • cart_items table │
└─────────────────────┘
```

## 📦 Installation

1. **Clone or download the project**
   ```bash
   cd challenge6
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Open in browser**
   ```
   http://localhost:3000
   ```

## 🚀 Usage

### Adding Products to Cart
1. Browse available products
2. Select quantity
3. Click "Add to Cart"
4. Item is saved both in browser and server

### Managing Cart
- **Increase/Decrease Quantity**: Use +/- buttons
- **Remove Item**: Click trash icon
- **Clear Cart**: Click "Clear Cart" button
- **Checkout**: Click "Proceed to Checkout"

### Testing Persistence

**Test Browser Persistence:**
1. Add items to cart
2. Close the browser completely
3. Reopen and navigate to http://localhost:3000
4. ✅ Cart items are restored

**Test Server Persistence:**
1. Add items to cart
2. Stop the server (Ctrl+C)
3. Restart: `npm start`
4. Refresh browser
5. ✅ Cart items are still there

**Test Multi-User:**
1. Open in Chrome, add items
2. Open in Firefox (or incognito), add different items
3. ✅ Each browser maintains separate cart

**Test Auto-Cleanup:**
1. Check database after 7 days of inactivity
2. ✅ Old items are automatically removed

## 🗄️ Database Schema

### `carts` table
```sql
CREATE TABLE carts (
  session_id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

### `cart_items` table
```sql
CREATE TABLE cart_items (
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
);
```

## 🔌 API Endpoints

### `GET /api/cart`
Get all items in current session's cart

**Response:**
```json
{
  "success": true,
  "sessionId": "abc123",
  "items": [
    {
      "productId": "prod1",
      "productName": "Wireless Headphones",
      "price": 79.99,
      "quantity": 2,
      "addedAt": 1234567890,
      "updatedAt": 1234567890
    }
  ],
  "total": 159.98
}
```

### `POST /api/cart/add`
Add item to cart

**Request Body:**
```json
{
  "productId": "prod1",
  "productName": "Wireless Headphones",
  "price": 79.99,
  "quantity": 1
}
```

### `PUT /api/cart/update/:productId`
Update item quantity

**Request Body:**
```json
{
  "quantity": 3
}
```

### `DELETE /api/cart/remove/:productId`
Remove item from cart

### `DELETE /api/cart/clear`
Clear entire cart

### `POST /api/cart/sync`
Sync client-side cart with server

**Request Body:**
```json
{
  "items": [
    {
      "productId": "prod1",
      "productName": "Wireless Headphones",
      "price": 79.99,
      "quantity": 2
    }
  ]
}
```

## 🛡️ Technical Implementation

### Client-Side Persistence (localStorage)
- Saved on every cart modification
- Loaded on page load
- Synced with server every 30 seconds
- Fallback when server is unavailable

### Server-Side Persistence (SQLite)
- Atomic transactions
- Cascading deletes
- Indexed queries for performance
- Automatic schema initialization

### Session Management
- Express-session with cookie storage
- 30-day cookie expiration
- Unique session ID per browser
- HTTP-only cookies for security

### Auto-Cleanup Job
- Runs on server startup
- Scheduled every hour
- Removes items older than 7 days
- Logs cleanup statistics

## 📊 Key Features Explained

### Why Dual Persistence?
1. **localStorage**: Instant access, offline capability
2. **Database**: Server-side reliability, multi-device potential
3. **Together**: Best of both worlds

### Session-Based vs User Accounts
- No login required (better UX for guest shoppers)
- Each browser gets unique cart
- Can be extended to user accounts later
- Privacy-friendly approach

### Cleanup Strategy
- 7-day expiration balances user convenience and storage
- Prevents "abandoned cart" database bloat
- Runs automatically without manual intervention
- Can be adjusted in `database.js`

## 🔧 Configuration

### Change Cleanup Duration
Edit `database.js`:
```javascript
const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
// Change 7 to desired days
```

### Change Cleanup Frequency
Edit `server.js`:
```javascript
setInterval(() => {
  db.cleanupExpiredCarts();
}, 60 * 60 * 1000); // 60 minutes
// Adjust interval as needed
```

### Change Session Duration
Edit `server.js`:
```javascript
cookie: {
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  // Adjust as needed
}
```

## 📝 File Structure

```
challenge6/
├── server.js              # Express server & API routes
├── database.js            # SQLite database operations
├── package.json           # Dependencies & scripts
├── shopping_cart.db       # SQLite database (auto-created)
├── public/
│   ├── index.html        # Main UI
│   ├── styles.css        # Styling
│   └── app.js            # Client-side logic & localStorage
└── README.md             # This file
```

## 🧪 Testing Scenarios

1. **Normal Flow**
   - Add items → Close browser → Reopen → Items persist ✅

2. **Server Restart**
   - Add items → Stop server → Start server → Items persist ✅

3. **Network Failure**
   - Disconnect network → Add items → Reconnect → Auto-sync ✅

4. **Multi-Browser**
   - Browser A: Add X → Browser B: Add Y → Both independent ✅

5. **Expiration**
   - Wait 7 days → Items auto-removed ✅

## 🚧 Future Enhancements

- [ ] User authentication integration
- [ ] Email cart reminders
- [ ] Cart sharing via unique link
- [ ] Export to Redis for better scalability
- [ ] Analytics on abandoned carts
- [ ] Wishlist functionality
- [ ] Product stock checking

## 📄 License

ISC

## 🤝 Contributing

Feel free to submit issues and enhancement requests!

---

**Built with ❤️ to solve real e-commerce problems**
