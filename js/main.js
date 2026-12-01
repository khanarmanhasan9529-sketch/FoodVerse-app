document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  const session = getSession();
  updateCartBadge();

  const loginBtn = document.getElementById("loginBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const adminLink = document.querySelector(".admin-link");

  if (session) {
    if (loginBtn) {
      loginBtn.textContent = "👤 " + session.name.split(" ")[0];
      loginBtn.href = "orders.html";
    }
    if (logoutBtn) {
      logoutBtn.style.display = "inline-block";
      logoutBtn.onclick = () => { clearSession(); location.href = "index.html"; };
    }
    if (adminLink && session.role === "admin") adminLink.style.display = "inline";
  }

  if (page === "home") initHome();
  if (page === "restaurants") initRestaurants();
  if (page === "menu") initMenu();
  if (page === "cart") initCart();
  if (page === "checkout") initCheckout();
  if (page === "orders") initOrders();
  if (page === "bill") initBill();
  if (page === "login") initLogin();
  if (page === "register") initRegister();
});

function initHome() {
  const rg = document.getElementById("homeRestaurants");
  const pg = document.getElementById("popularGrid");
  if (rg) rg.innerHTML = getRestaurants().slice(0, 3).map(restCardHTML).join("");
  if (pg) pg.innerHTML = getFoods().filter(f => f.available).slice(0, 6).map(foodCardHTML).join("");
}

function restCardHTML(r) {
  return `
    <a href="menu.html?rest=${r.id}" class="restaurant-card">
      <div class="restaurant-img">
        <img src="${r.image}" alt="${r.name}" loading="lazy">
      </div>
      <div class="restaurant-body">
        <h3>${r.name}</h3>
        <p class="muted">${r.cuisine}</p>
        <p class="muted">⭐ ${r.rating} · ⏱ ${r.deliveryTime}</p>
        <p class="muted">📍 ${r.address}</p>
      </div>
    </a>
  `;
}

function initRestaurants() {
  const g = document.getElementById("restaurantsList");
  if (!g) return;
  const q = document.getElementById("searchRest")?.value?.toLowerCase() || "";
  const list = getRestaurants().filter(r =>
    r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q)
  );
  g.innerHTML = list.length ? list.map(restCardHTML).join("") :
    `<div class="empty" style="grid-column:1/-1"><div class="icon">🔍</div><p>No restaurants</p></div>`;
  document.getElementById("searchRest")?.addEventListener("input", initRestaurants);
}

function initMenu() {
  const grid = document.getElementById("foodGrid");
  if (!grid) return;
  const params = new URLSearchParams(location.search);
  const restId = params.get("rest");
  const rest = restId ? getRestaurantById(restId) : null;
  document.getElementById("menuTitle").textContent = rest ? rest.name + " Menu" : "All Menu";

  let foods = getFoods().filter(f => f.available);
  if (restId) foods = foods.filter(f => f.restaurantId === restId);

  const cats = document.getElementById("categories");
  const catsList = ["All", ...new Set(foods.map(f => f.category))];
  cats.innerHTML = catsList.map((c, i) =>
    `<div class="cat-chip ${i === 0 ? "active" : ""}" data-cat="${c}">${c}</div>`
  ).join("");

  let curCat = "All", q = "";

  const render = () => {
    let list = foods.filter(f =>
      (curCat === "All" || f.category === curCat) &&
      f.name.toLowerCase().includes(q.toLowerCase())
    );
    const sort = document.getElementById("sortBy")?.value;
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    if (document.getElementById("vegOnly")?.checked) list = list.filter(f => f.veg);
    grid.innerHTML = list.length ? list.map(foodCardHTML).join("") :
      `<div class="empty" style="grid-column:1/-1"><div class="icon">🔍</div><p>No dishes</p></div>`;
  };
  render();

  cats.onclick = (e) => {
    const c = e.target.closest(".cat-chip");
    if (!c) return;
    curCat = c.dataset.cat;
    cats.querySelectorAll(".cat-chip").forEach(x => x.classList.remove("active"));
    c.classList.add("active");
    render();
  };
  document.getElementById("searchInput")?.addEventListener("input", e => { q = e.target.value; render(); });
  document.getElementById("sortBy")?.addEventListener("change", render);
  document.getElementById("vegOnly")?.addEventListener("change", render);
}

function foodCardHTML(f) {
  const r = getRestaurantById(f.restaurantId);
  return `
    <div class="food-card">
      <div class="food-img">
        <img src="${f.image}" alt="${f.name}" loading="lazy">
        <span class="veg-dot ${f.veg ? "veg" : "nonveg"}"></span>
      </div>
      <div class="food-body">
        <h3>${f.name}</h3>
        <p class="muted" style="font-size:11px">${r ? r.name : ""}</p>
        <p class="muted">${f.desc}</p>
        <div class="food-meta">
          <span class="rating">⭐ ${f.rating}</span>
          <strong>${currency(f.price)}</strong>
        </div>
        <button class="btn-primary add-btn" onclick='addFoodById("${f.id}")'>+ Add</button>
      </div>
    </div>
  `;
}

function addFoodById(id) {
  const f = getFoodById(id);
  if (f) addToCart(f);
}

function initCart() { renderCartPage(); }

function renderCartPage() {
  const c = document.getElementById("cartContainer");
  if (!c) return;
  const cart = getCart();
  if (!cart.length) {
    c.innerHTML = `
      <div class="empty">
        <div class="icon">🛒</div>
        <h2>Cart is empty</h2>
        <a href="menu.html" class="btn-primary" style="margin-top:16px;display:inline-block">Browse Menu</a>
      </div>
    `;
    return;
  }
  const ch = calcCharges(cartSubtotal());
  c.innerHTML = `
    ${cart.map(i => `
      <div class="cart-item">
        <img src="${i.image}" alt="${i.name}">
        <div class="cart-item-info">
          <h3>${i.name}</h3>
          <p>${currency(i.price)} each</p>
          <div class="qty-controls">
            <button class="qty-btn" onclick="changeQty('${i.id}',-1)">−</button>
            <span>${i.qty}</span>
            <button class="qty-btn" onclick="changeQty('${i.id}',1)">+</button>
            <button class="qty-btn" style="background:#fee2e2;color:#dc2626;margin-left:8px" onclick="removeFromCart('${i.id}');renderCartPage()">🗑</button>
          </div>
        </div>
        <strong>${currency(i.price * i.qty)}</strong>
      </div>
    `).join("")}
    <div class="cart-summary">
      <div class="summary-row"><span>Subtotal</span><span>${currency(ch.subtotal)}</span></div>
      <div class="summary-row"><span>Delivery</span><span>${currency(ch.delivery)}</span></div>
      <div class="summary-row"><span>GST (5%)</span><span>${currency(ch.gst)}</span></div>
      <div class="summary-row"><span>Platform + Packaging</span><span>${currency(ch.platform + ch.packaging)}</span></div>
      <div class="summary-row total"><span>Total (incl. GST)</span><span>${currency(ch.total)}</span></div>
      <a href="checkout.html" class="btn-primary" style="display:block;text-align:center;padding:14px;margin-top:16px;">Checkout →</a>
    </div>
  `;
}

function changeQty(id, delta) {
  const item = getCart().find(i => i.id === id);
  if (!item) return;
  updateQty(id, item.qty + delta);
  renderCartPage();
}

let appliedDiscount = 0;

function initCheckout() {
  const user = requireAuth();
  if (!user) return;
  const cart = getCart();
  if (!cart.length) { location.href = "cart.html"; return; }

  document.getElementById("fullName").value = user.name;
  document.getElementById("phone").value = user.phone || "";
  renderSummary();

  document.getElementById("applyCouponBtn").onclick = () => {
    const code = document.getElementById("couponInput").value.trim().toUpperCase();
    const COUPONS = { WELCOME50: 50, FOOD10: Math.round(cartSubtotal() * 0.1), FIRST100: 100 };
    const discount = COUPONS[code];
    const msg = document.getElementById("couponMsg");
    if (!discount) {
      msg.innerHTML = `<span style="color:#dc2626">❌ Invalid coupon</span>`;
      appliedDiscount = 0;
    } else {
      appliedDiscount = discount;
      msg.innerHTML = `<span style="color:#16a34a">✅ -${currency(discount)} applied</span>`;
      showToast("Coupon applied 🎉");
    }
    renderSummary();
  };

  document.getElementById("proceedBtn").onclick = () => {
    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const address = document.getElementById("address").value.trim();
    if (!fullName || !phone || !address) return showToast("Please fill all fields");
    if (!/^\d{10}$/.test(phone)) return showToast("Enter valid 10-digit phone");
    const charges = calcCharges(cartSubtotal(), appliedDiscount);
    const { order, payment } = createOrderAndPayment({
      user, items: cart,
      address: { name: fullName, phone, address },
      charges
    });
    setData("fv_pending_order", { order, payment });
    location.href = "payment.html";
  };
}

function renderSummary() {
  const el = document.getElementById("orderSummary");
  if (!el) return;
  const cart = getCart();
  const ch = calcCharges(cartSubtotal(), appliedDiscount);
  el.innerHTML = `
    <h3>Order Summary</h3>
    ${cart.map(i => `
      <div class="summary-row">
        <span>${i.name} × ${i.qty}</span>
        <span>${currency(i.price * i.qty)}</span>
      </div>
    `).join("")}
    <div class="summary-row"><span>Delivery</span><span>${currency(ch.delivery)}</span></div>
    <div class="summary-row"><span>GST (5%)</span><span>${currency(ch.gst)}</span></div>
    ${appliedDiscount ? `<div class="summary-row" style="color:#16a34a"><span>Discount</span><span>-${currency(appliedDiscount)}</span></div>` : ""}
    <div class="summary-row"><span>Platform + Packaging</span><span>${currency(ch.platform + ch.packaging)}</span></div>
    <div class="summary-row total"><span>Total (incl. GST)</span><span>${currency(ch.total)}</span></div>
  `;
}

function initOrders() {
  const user = requireAuth();
  if (!user) return;
  const c = document.getElementById("ordersContainer");
  if (!c) return;
  const refresh = () => {
    const orders = getOrders().filter(o => o.userId === user.id);
    if (!orders.length) {
      c.innerHTML = `
        <div class="empty">
          <div class="icon">📦</div>
          <h2>No orders yet</h2>
          <a href="menu.html" class="btn-primary" style="margin-top:16px;display:inline-block">Order Now</a>
        </div>
      `;
      return;
    }
    c.innerHTML = orders.map(o => {
      const pay = getPaymentByOrder(o.id);
      return `
        <div class="order-card">
          <div class="order-header">
            <h3>${o.id.slice(-10)}</h3>
            <span class="bill-status ${o.status}">${getStatusLabel(o.status)}</span>
          </div>
          ${renderTimeline(o.status)}
          <p class="order-items">${o.items.map(i => `${i.name} × ${i.qty}`).join(", ")}</p>
          <p class="muted">📍 ${o.address.address}</p>
          <div class="order-footer">
            <strong>${currency(o.charges.total)}</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${pay ? `<a href="bill.html?id=${o.id}" class="btn-secondary">🧾 Bill</a>` : ""}
              ${o.status === "pending_payment" ? `<a href="payment.html" class="btn-primary">Pay</a>` : ""}
            </div>
          </div>
        </div>
      `;
    }).join("");
  };
  refresh();
  setInterval(refresh, 2000);
}

function initBill() {
  const user = requireAuth();
  if (!user) return;
  const params = new URLSearchParams(location.search);
  const orderId = params.get("id") || getData("fv_last_order", null);
  if (!orderId) { location.href = "orders.html"; return; }
  const order = getOrders().find(o => o.id === orderId);
  const pay = getPaymentByOrder(orderId);
  if (!order) { document.getElementById("billContainer").innerHTML = "<p>Order not found</p>"; return; }
  if (user.role !== "admin" && order.userId !== user.id) { location.href = "orders.html"; return; }

  const c = order.charges;
  const date = new Date(order.createdAt).toLocaleString("en-IN");
  document.getElementById("billContainer").innerHTML = `
    <div style="text-align:center;margin-bottom:20px">
      <h2 style="color:#ff5722">🍔 ${BUSINESS_NAME}</h2>
      <p class="muted">Premium Food Ordering</p>
    </div>
    <div class="divider"></div>
    <div class="info-row"><span><b>Bill No:</b></span><span>${order.id.slice(-10)}</span></div>
    <div class="info-row"><span><b>Date:</b></span><span>${date}</span></div>
    <div class="info-row"><span><b>Customer:</b></span><span>${order.userName}</span></div>
    <div class="info-row"><span><b>Phone:</b></span><span>${order.address.phone}</span></div>
    <div class="info-row"><span><b>Address:</b></span><span style="max-width:60%;text-align:right">${order.address.address}</span></div>
    <div class="info-row"><span><b>Payment:</b></span><span class="bill-status ${pay?.status}">${getStatusLabel(pay?.status)}</span></div>
    <div class="divider"></div>
    <h3 style="margin-bottom:10px">Items</h3>
    ${order.items.map(i => `<div class="info-row"><span>${i.name} × ${i.qty}</span><span>${currency(i.price * i.qty)}</span></div>`).join("")}
    <div class="divider"></div>
    <div class="info-row"><span>Subtotal</span><span>${currency(c.subtotal)}</span></div>
    ${c.discount ? `<div class="info-row" style="color:#16a34a"><span>Discount</span><span>-${currency(c.discount)}</span></div>` : ""}
    <div class="info-row"><span>Delivery</span><span>${currency(c.delivery)}</span></div>
    <div class="info-row"><span>GST (5%)</span><span>${currency(c.gst)}</span></div>
    <div class="info-row"><span>Platform</span><span>${currency(c.platform)}</span></div>
    <div class="info-row"><span>Packaging</span><span>${currency(c.packaging)}</span></div>
    <div class="divider"></div>
    <div class="info-row" style="font-size:20px;font-weight:800;color:#ff5722"><span>TOTAL</span><span>${currency(c.total)}</span></div>
    <div class="divider"></div>
    <p style="text-align:center;font-size:12px;color:#999;margin-top:16px">Thanks! 🍕</p>
  `;
}

function initLogin() {
  if (getSession()) { location.href = "index.html"; return; }
  document.getElementById("loginSubmit").onclick = () => {
    const e = document.getElementById("email").value.trim();
    const p = document.getElementById("password").value;
    if (!e || !p) { showToast("Fill all"); return; }
    const r = loginUser(e, p);
    if (!r.ok) { showToast(r.error); return; }
    showToast("Welcome ✅");
    setTimeout(() => location.href = r.user.role === "admin" ? "admin.html" : "index.html", 600);
  };
}

function initRegister() {
  if (getSession()) { location.href = "index.html"; return; }
  document.getElementById("regSubmit").onclick = () => {
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    if (!name || !email || !phone || !password) { showToast("Fill all"); return; }
    if (!/^\d{10}$/.test(phone)) { showToast("Phone 10 digits"); return; }
    if (password.length < 6) { showToast("Password min 6"); return; }
    const r = registerUser({ name, email, password, phone });
    if (!r.ok) { showToast(r.error); return; }
    showToast("Account created 🎉");
    setTimeout(() => location.href = "index.html", 600);
  };
}