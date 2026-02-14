# Quick Start Guide 🚀

## Start the Application

1. **Open terminal in project folder**
   ```bash
   cd "c:\Users\Hamza Trabelsi\Desktop\challenge6"
   ```

2. **Start the server**
   ```bash
   npm start
   ```

3. **Open in browser**
   ```
   http://localhost:3001
   ```

## Test All Features

### ✅ Test 1: Browser Persistence
1. Add some products to cart
2. Close browser completely
3. Reopen and go to http://localhost:3001
4. **Result**: Cart items are still there! 🎉

### ✅ Test 2: Server Persistence
1. Add items to cart
2. Stop server (Ctrl+C in terminal)
3. Restart server: `npm start`
4. Refresh browser
5. **Result**: Cart items survived server restart! 🎉

### ✅ Test 3: Multi-User Support
1. Open http://localhost:3001 in Chrome
2. Add "Wireless Headphones" to cart
3. Open http://localhost:3001 in Firefox (or incognito)
4. Add "Smart Watch" to cart
5. **Result**: Each browser has its own independent cart! 🎉

### ✅ Test 4: Auto-Cleanup (Simulated)
The cleanup runs automatically:
- On server startup
- Every hour
- Removes items older than 7 days

To verify:
1. Check console logs when server starts
2. Look for: "Cleanup completed: X items, Y carts removed"

## Features Demonstrated

| Feature | Status | How It Works |
|---------|--------|--------------|
| Browser Persistence | ✅ | localStorage + cookies |
| Server Persistence | ✅ | SQLite database |
| Multi-User Support | ✅ | Session-based carts |
| Auto-Cleanup | ✅ | 7-day expiration |

## Quick Commands

```bash
# Install dependencies
npm install

# Start server
npm start

# Start with auto-restart (if nodemon installed)
npm run dev
```

## Troubleshooting

**Port 3001 already in use?**
- Change port in server.js: `const PORT = 3002;`

**Database errors?**
- Delete `shopping_cart.db` and restart server
- Database will be recreated automatically

**Cart not saving?**
- Check browser console for errors
- Ensure cookies are enabled
- Try incognito mode

## Architecture Overview

```
User Browser
    ↓
localStorage (client-side persistence)
    ↓
Express Server (session management)
    ↓
SQLite Database (server-side persistence)
    ↓
Auto-Cleanup Job (7-day expiration)
```

## API Testing (Optional)

Use curl or Postman to test API:

```bash
# Get cart
curl http://localhost:3001/api/cart

# Add item
curl -X POST http://localhost:3001/api/cart/add \
  -H "Content-Type: application/json" \
  -d '{"productId":"test1","productName":"Test Product","price":99.99,"quantity":1}'

# Clear cart
curl -X DELETE http://localhost:3001/api/cart/clear
```

## Success Indicators

When working correctly, you should see:
- ✅ No errors in browser console
- ✅ Cart items persist after browser close
- ✅ Cart survives server restart
- ✅ Different browsers have separate carts
- ✅ Server logs show successful operations

## Need Help?

Check the detailed [README.md](README.md) for:
- Full API documentation
- Database schema
- Configuration options
- Advanced features

---

**You're all set! Happy shopping! 🛒**
