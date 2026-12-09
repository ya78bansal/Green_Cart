# 🚀 Quick Test Guide

## Start Servers
```bash
# Terminal 1 - Server
cd server
npm run dev

# Terminal 2 - Client  
cd client
npm run dev
```

## Test Add to Cart (5 mins)

### 1. Open App
- Navigate to http://localhost:5173
- Press F12 to open DevTools Console

### 2. Go to Product Page
- Click any product (e.g., "Cow Milk")
- You'll see product detail page

### 3. Click "Add to Cart"

**✅ Expected Console Logs:**
```
🔵 Add to Cart clicked
Product: {id: "...", name: "Cow Milk", price: 45}
🛒 Adding to cart: {productId: "...", productName: "Cow Milk", quantity: 1}
✨ Adding new product to cart
✅ New cart state: 1 items, total quantity: 1
```

**✅ Expected UI:**
- Button changes to "Added to Cart ✓" (green)
- Toast notification appears
- **Cart badge in navbar shows "1"** 👈 This is the key indicator
- Button resets after 2 seconds

### 4. Click "Add to Cart" Again

**✅ Expected Console:**
```
📦 Product already in cart, increasing quantity from 1 to 2
✅ New cart state: 1 items, total quantity: 2
```

**✅ Expected UI:**
- Cart badge now shows "2"

### 5. Go to Cart Page
- Click cart icon in navbar
- Should see your items with correct quantities

---

## Test Stock Decrease (5 mins)

### 1. Check Current Stock
- On product detail page, note the stock (e.g., "50 kgs available")

### 2. Place Order
- Add 5 kg to cart
- Go to checkout
- Fill in delivery address
- Click "Place Order"

### 3. Check Server Console

**✅ Expected Server Logs:**
```
📦 Decreasing stock for ordered items...
✅ Stock updated for Cow Milk: 45 kgs remaining
```

### 4. Refresh Product Page

**✅ Expected:**
- Stock now shows "45 kgs available" (decreased by 5)

### 5. Test Low Stock Warning
- Keep ordering until stock ≤ 10
- Should see: "⚠️ Only X left!" in orange

### 6. Test Out of Stock
- Order remaining stock
- **Expected Server Log:**
```
✅ Stock updated for Cow Milk: 0 kgs remaining
⚠️ Cow Milk is now out of stock
```
- **Expected UI:**
  - "❌ Out of stock" badge
  - "Add to Cart" button disabled showing "Out of Stock"

---

## ❌ If Issues Occur

### Issue: Cart badge doesn't update

**Try:**
```javascript
// In browser console:
localStorage.clear()
location.reload()
```

### Issue: No console logs appear

**Check:**
1. Are both servers running?
2. Is DevTools Console open and set to "All" (not just "Errors")?
3. Try hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

### Issue: Stock doesn't decrease

**Check server console for:**
- Any errors in red
- Look for "📦 Decreasing stock..." message
- If not present, order might have failed before stock update

---

## ✅ Success Criteria

- [x] Clicking "Add to Cart" shows button feedback
- [x] Cart badge in navbar increases
- [x] Can add same product multiple times
- [x] Console shows debug logs
- [x] Cart page shows correct items
- [x] Placing order decreases stock
- [x] Low stock shows warning badge
- [x] Out of stock disables buttons

---

## 🎉 All Working?

If all checks pass, both features are working correctly:
1. ✅ Add to Cart functionality
2. ✅ Stock decrease on order placement

You can now remove the debug `console.log()` statements if desired, or keep them for future debugging.
