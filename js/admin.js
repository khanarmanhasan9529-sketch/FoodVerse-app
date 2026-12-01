document.addEventListener("DOMContentLoaded", () => {
  const user = requireAuth(true);
  if (!user) return;
  initTabs();
  renderAll();
  setInterval(renderPayments, 2000);
  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    clearSession();
    location.href = "login.html";
  });
});

function initTabs() {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.style.display = "none");
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).style.display = "block";
    };
  });
}

function renderAll() {
  renderStats();
  renderRestaurants();
  renderProducts();
  renderPayments();
  renderOrders();
}

function renderStats() {
  const orders = getOrders();
  const pays = getPayments();
  const pending = pays.filter(p => p.status === "pending_admin" || p.status === "payment_review").length;
  const revenue = pays.filter(p => p.status === "approved").reduce((s, p) => s + p.amount, 0);
  document.getElementById("statRestaurants").textContent = getRestaurants().length;
  document.getElementById("statProducts").textContent = getFoods().length;
  document.getElementById("statOrders").textContent = orders.length;
  document.getElementById("statPending").textContent = pending;
  document.getElementById("statRevenue").textContent = currency(revenue);
}

function renderRestaurants() {
  const c = document.getElementById("restaurantsContainer");
  if (!c) return;
  const rests = getRestaurants();
  if (!rests.length) {
    c.innerHTML = `<div class="empty"><div class="icon">🏪</div><p>No restaurants</p></div>`;
    return;
  }
  c.innerHTML = rests.map(r => {
    const cnt = getFoodsByRestaurant(r.id).length;
    return `
      <div class="restaurant-card">
        <img src="${r.image}" alt="${r.name}">
        <div class="restaurant-body">
          <h3>${r.name}</h3>
          <p class="muted">${r.cuisine}</p>
          <p class="muted">📍 ${r.address}</p>
          <p class="muted">⭐ ${r.rating} · ⏱ ${r.deliveryTime} · 🍕 ${cnt}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
            <button class="btn-secondary" onclick="openEditRestaurant('${r.id}')">✏ Edit</button>
            <button class="btn-secondary" onclick="openAddProduct('${r.id}')">+ Product</button>
            <button class="btn-reject" style="padding:8px 12px" onclick="confirmDeleteRest('${r.id}')">🗑</button>
          </div>
          <p style="margin-top:8px;font-size:12px;color:${r.open ? 'green' : 'red'}">${r.open ? "● Open" : "● Closed"}</p>
        </div>
      </div>
    `;
  }).join("");
}

function openAddRestaurant() {
  showModal(`
    <h2>Add Restaurant</h2>
    <input id="rName" placeholder="Name" class="modal-input">
    <input id="rCuisine" placeholder="Cuisine" class="modal-input">
    <input id="rImage" placeholder="Image URL" class="modal-input">
    <input id="rAddress" placeholder="Address" class="modal-input">
    <input id="rDelivery" placeholder="Delivery time" class="modal-input">
    <button class="btn-primary" style="width:100%;padding:12px" onclick="saveRest()">Add</button>
  `);
}

function saveRest() {
  const name = document.getElementById("rName").value.trim();
  const cuisine = document.getElementById("rCuisine").value.trim();
  const image = document.getElementById("rImage").value.trim() || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600";
  const address = document.getElementById("rAddress").value.trim();
  const deliveryTime = document.getElementById("rDelivery").value.trim() || "30 min";
  if (!name || !cuisine || !address) return showToast("Fill all");
  addRestaurant({ name, cuisine, image, address, deliveryTime });
  closeModal();
  renderAll();
  showToast("Added ✅");
}

function openEditRestaurant(id) {
  const r = getRestaurantById(id);
  if (!r) return;
  showModal(`
    <h2>Edit Restaurant</h2>
    <input id="rName" value="${r.name}" class="modal-input">
    <input id="rCuisine" value="${r.cuisine}" class="modal-input">
    <input id="rImage" value="${r.image}" class="modal-input">
    <input id="rAddress" value="${r.address}" class="modal-input">
    <input id="rDelivery" value="${r.deliveryTime}" class="modal-input">
    <label class="filter-toggle" style="margin:12px 0"><input type="checkbox" id="rOpen" ${r.open ? "checked" : ""}> Open</label>
    <button class="btn-primary" style="width:100%;padding:12px" onclick="updateRest('${id}')">Save</button>
  `);
}

function updateRest(id) {
  updateRestaurant(id, {
    name: document.getElementById("rName").value.trim(),
    cuisine: document.getElementById("rCuisine").value.trim(),
    image: document.getElementById("rImage").value.trim(),
    address: document.getElementById("rAddress").value.trim(),
    deliveryTime: document.getElementById("rDelivery").value.trim(),
    open: document.getElementById("rOpen").checked
  });
  closeModal();
  renderAll();
  showToast("Updated ✅");
}

function confirmDeleteRest(id) {
  if (confirm("Delete restaurant + products?")) {
    deleteRestaurant(id);
    renderAll();
    showToast("Deleted");
  }
}

function renderProducts() {
  const c = document.getElementById("productsContainer");
  if (!c) return;
  const ps = getFoods();
  if (!ps.length) {
    c.innerHTML = `<div class="empty"><div class="icon">🍕</div><p>No products</p></div>`;
    return;
  }
  c.innerHTML = `<div class="food-grid">${ps.map(p => {
    const r = getRestaurantById(p.restaurantId);
    return `
      <div class="food-card" style="${p.available ? '' : 'opacity:.55'}">
        <div class="food-img">
          <img src="${p.image}" alt="${p.name}">
          <span class="veg-dot ${p.veg ? 'veg' : 'nonveg'}"></span>
        </div>
        <div class="food-body">
          <h3>${p.name}</h3>
          <p class="muted">${r?.name || "?"}</p>
          <p class="muted">${p.desc}</p>
          <div class="food-meta"><strong>${currency(p.price)}</strong></div>
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
            <button class="btn-secondary" onclick="openEditProduct('${p.id}')">✏</button>
            <button class="btn-secondary" onclick="toggleAvail('${p.id}',${!p.available})">${p.available ? "🚫 Hide" : "✅ Show"}</button>
            <button class="btn-reject" style="padding:8px 12px" onclick="delProd('${p.id}')">🗑</button>
          </div>
        </div>
      </div>
    `;
  }).join("")}</div>`;
}

function openAddProduct(rid = "") {
  const rests = getRestaurants();
  if (!rests.length) return showToast("Add restaurant first");
  showModal(`
    <h2>Add Product</h2>
    <select id="pRest" class="modal-input">${rests.map(r => `<option value="${r.id}" ${r.id === rid ? "selected" : ""}>${r.name}</option>`).join("")}</select>
    <input id="pName" placeholder="Name" class="modal-input">
    <input id="pDesc" placeholder="Description" class="modal-input">
    <input id="pPrice" type="number" placeholder="Price ₹" class="modal-input">
    <input id="pCategory" placeholder="Category" class="modal-input">
    <input id="pImage" placeholder="Image URL" class="modal-input">
    <label class="filter-toggle" style="margin:8px 0"><input type="checkbox" id="pVeg" checked> Veg</label>
    <label class="filter-toggle" style="margin:8px 0"><input type="checkbox" id="pNonVeg" checked> Non - Veg</label>
    <button class="btn-primary" style="width:100%;padding:12px" onclick="saveProd()">Add</button>
  `);
}

function saveProd() {
  const d = {
    restaurantId: document.getElementById("pRest").value,
    name: document.getElementById("pName").value.trim(),
    desc: document.getElementById("pDesc").value.trim(),
    price: +document.getElementById("pPrice").value,
    category: document.getElementById("pCategory").value.trim() || "General",
    image: document.getElementById("pImage").value.trim() || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600",
    veg: document.getElementById("pVeg").checked,
    nonVeg: document.getElementById("pNonVeg").checked
  };
  if (!d.name || !d.price) return showToast("Name + Price required");
  addFood(d);
  closeModal();
  renderAll();
  showToast("Product added ✅");
}

function openEditProduct(id) {
  const p = getFoodById(id);
  if (!p) return;
  const rests = getRestaurants();
  showModal(`
    <h2>Edit Product</h2>
    <select id="pRest" class="modal-input">${rests.map(r => `<option value="${r.id}" ${r.id === p.restaurantId ? "selected" : ""}>${r.name}</option>`).join("")}</select>
    <input id="pName" value="${p.name}" class="modal-input">
    <input id="pDesc" value="${p.desc}" class="modal-input">
    <input id="pPrice" type="number" value="${p.price}" class="modal-input">
    <input id="pCategory" value="${p.category}" class="modal-input">
    <input id="pImage" value="${p.image}" class="modal-input">
    <label class="filter-toggle"><input type="checkbox" id="pVeg" ${p.veg ? "checked" : ""}> Veg</label>
    <button class="btn-primary" style="width:100%;padding:12px" onclick="updateProd('${id}')">Save</button>
  `);
}

function updateProd(id) {
  updateFood(id, {
    restaurantId: document.getElementById("pRest").value,
    name: document.getElementById("pName").value.trim(),
    desc: document.getElementById("pDesc").value.trim(),
    price: +document.getElementById("pPrice").value,
    category: document.getElementById("pCategory").value.trim(),
    image: document.getElementById("pImage").value.trim(),
    veg: document.getElementById("pVeg").checked
  });
  closeModal();
  renderAll();
  showToast("Updated ✅");
}

function toggleAvail(id, val) {
  updateFood(id, { available: val });
  renderAll();
}

function delProd(id) {
  if (confirm("Delete?")) {
    deleteFood(id);
    renderAll();
  }
}

function renderPayments() {
  const c = document.getElementById("paymentsContainer");
  if (!c) return;
  const ps = getPayments().filter(p => p.status === "pending_admin" || p.status === "payment_review");
  if (!ps.length) {
    c.innerHTML = `<div class="empty"><div class="icon">✅</div><p>No pending payments</p></div>`;
    return;
  }
  c.innerHTML = ps.map(p => {
    const left = Math.max(0, (p.expiresAt || 0) - Date.now());
    const m = Math.floor(left / 60000);
    const s = Math.floor((left % 60000) / 1000);
    const urgent = left < 2 * 60 * 1000;
    const t = left <= 0 ? "EXPIRED" : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `
      <div class="payment-card-admin">
        <h3>💳 ${p.id.slice(-6)}</h3>
        <p class="muted">Customer: ${p.userName}</p>
        <div class="amount">${currency(p.amount)}</div>
        <div class="timer ${urgent ? 'urgent' : ''}">⏱ ${t}</div>
        <div class="payment-actions">
          <button class="btn-approve" onclick="verifyPay('${p.id}',true)">✅ Approve</button>
          <button class="btn-reject" onclick="verifyPay('${p.id}',false)">❌ Reject</button>
        </div>
      </div>
    `;
  }).join("");
}

function verifyPay(id, approve) {
  if (approve) approvePayment(id);
  else rejectPayment(id);
  showToast(approve ? "Approved ✅" : "Rejected ❌");
  renderAll();
}

function renderOrders() {
  const c = document.getElementById("ordersAdminContainer");
  if (!c) return;
  const orders = getOrders();
  if (!orders.length) {
    c.innerHTML = `<div class="empty"><div class="icon">📦</div><p>No orders</p></div>`;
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
        <p class="order-items">${o.items.map(i => `${i.name} × ${i.qty}`).join(", ")}</p>
        <p class="muted">👤 ${o.userName} · 📞 ${o.address?.phone}</p>
        <p class="muted">📍 ${o.address?.address}</p>
        <div class="order-footer">
          <strong>${currency(o.charges.total)}</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${pay?.status === "approved" ? `<a href="bill.html?id=${o.id}&admin=1" class="btn-secondary">🧾 Bill</a>` : ""}
            ${o.status === "confirmed" ? `<button class="btn-approve" onclick="uOrder('${o.id}','preparing')">👨‍🍳</button>` : ""}
            ${o.status === "preparing" ? `<button class="btn-approve" onclick="uOrder('${o.id}','out_for_delivery')">🛵</button>` : ""}
            ${o.status === "out_for_delivery" ? `<button class="btn-approve" onclick="uOrder('${o.id}','delivered')">🎉</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function uOrder(id, s) {
  updateOrderStatus(id, s);
  renderAll();
}

function showModal(html) {
  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-backdrop" id="adminModal" onclick="if(event.target.id==='adminModal')closeModal()">
      <div class="modal" style="padding:24px;max-width:460px;background:white;border-radius:18px;max-height:90vh;overflow-y:auto">
        ${html}
        <button class="btn-secondary" style="width:100%;margin-top:10px" onclick="closeModal()">Cancel</button>
      </div>
    </div>
  `;
}

function closeModal() {
  document.getElementById("modalRoot").innerHTML = "";
}