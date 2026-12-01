function getCart() { return getData("fv_cart", []); }
function saveCart(c) { setData("fv_cart", c); updateCartBadge(); }

function addToCart(food) {
  const cart = getCart();
  const existing = cart.find(i => i.id === food.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: food.id, name: food.name, price: food.price, image: food.image, qty: 1 });
  }
  saveCart(cart);
  showToast(`${food.name} added 🎉`);
}

function removeFromCart(id) { saveCart(getCart().filter(i => i.id !== id)); }

function updateQty(id, qty) {
  if (qty < 1) return removeFromCart(id);
  saveCart(getCart().map(i => i.id === id ? { ...i, qty } : i));
}

function cartSubtotal() { return getCart().reduce((s, i) => s + i.price * i.qty, 0); }
function cartCount() { return getCart().reduce((s, i) => s + i.qty, 0); }

function updateCartBadge() {
  const b = document.getElementById("cartBadge");
  if (b) b.textContent = cartCount();
}

function clearCart() { saveCart([]); }

function calcCharges(subtotal, discount = 0) {
  const delivery = 9;
  const gst = Math.round((subtotal - discount) * 0.05);
  const platform = 0;
  const packaging = 0;
  const total = subtotal - discount + delivery + gst + platform + packaging;
  return { subtotal, discount, delivery, gst, platform, packaging, total };
}

function showToast(msg) {
  const t = document.createElement("div");
  t.textContent = msg;
  t.style.cssText = `
    position:fixed; bottom:20px; left:50%; transform:translateX(-50%);
    background:#0f172a; color:#fff; padding:14px 24px; border-radius:30px;
    font-size:14px; font-weight:600; z-index:9999;
    box-shadow:0 10px 30px rgba(0,0,0,0.3);
    animation: slideUp 0.3s ease;
  `;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

const toastStyle = document.createElement("style");
toastStyle.textContent = `
  @keyframes slideUp {
    from { opacity: 0; transform: translate(-50%, 20px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }
`;
document.head.appendChild(toastStyle);