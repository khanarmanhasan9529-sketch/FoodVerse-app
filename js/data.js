const ADMIN_UPI_ID = "9529138245@ybl";
const BUSINESS_NAME = "Foodverse";

const SEED_RESTAURANTS = [
  { id: "r1", name: "Pizza Palace", cuisine: "Italian, Pizza", image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600", address: "MG Road, Bangalore", deliveryTime: "30 min", rating: 4.6, open: true },
  { id: "r2", name: "Burger Barn", cuisine: "Fast Food, Burgers", image: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600", address: "Koramangala, Bangalore", deliveryTime: "25 min", rating: 4.4, open: true },
  { id: "r3", name: "Sushi House", cuisine: "Japanese, Sushi", image: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600", address: "Indiranagar, Bangalore", deliveryTime: "40 min", rating: 4.8, open: true }
];

const SEED_FOODS = [
  { id: "f1", restaurantId: "r1", name: "Margherita Pizza", price: 249, category: "Pizza", image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600", desc: "Classic cheese & tomato", rating: 4.6, veg: true, available: true },
  { id: "f2", restaurantId: "r1", name: "Pepperoni Pizza", price: 349, category: "Pizza", image: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600", desc: "Loaded with pepperoni", rating: 4.8, veg: false, available: true },
  { id: "f3", restaurantId: "r1", name: "Pasta Alfredo", price: 229, category: "Pasta", image: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600", desc: "Creamy white sauce", rating: 4.5, veg: true, available: true },
  { id: "f4", restaurantId: "r2", name: "Veg Burger", price: 149, category: "Burger", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600", desc: "Crispy patty", rating: 4.4, veg: true, available: true },
  { id: "f5", restaurantId: "r2", name: "Chicken Burger", price: 299, category: "Burger", image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=600", desc: "Juicy grilled chicken", rating: 4.7, veg: false, available: true },
  { id: "f6", restaurantId: "r2", name: "French Fries", price: 99, category: "Sides", image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600", desc: "Crispy golden fries", rating: 4.3, veg: true, available: true },
  { id: "f7", restaurantId: "r3", name: "Sushi Platter", price: 499, category: "Sushi", image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600", desc: "Assorted fresh sushi", rating: 4.9, veg: false, available: true },
  { id: "f8", restaurantId: "r3", name: "California Roll", price: 399, category: "Sushi", image: "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=600", desc: "Crab & avocado roll", rating: 4.7, veg: false, available: true },
  { id: "f9", restaurantId: "r3", name: "Miso Soup", price: 149, category: "Soup", image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600", desc: "Traditional soup", rating: 4.4, veg: true, available: true }
];

if (!localStorage.getItem("fv_seeded")) {
  localStorage.setItem("fv_users", JSON.stringify([
    { id: "admin-1", name: "Admin", email: "admin@foodverse.com", password: "admin123", phone: "9876543210", role: "admin" }
  ]));
  localStorage.setItem("fv_restaurants", JSON.stringify(SEED_RESTAURANTS));
  localStorage.setItem("fv_foods", JSON.stringify(SEED_FOODS));
  localStorage.setItem("fv_cart", JSON.stringify([]));
  localStorage.setItem("fv_orders", JSON.stringify([]));
  localStorage.setItem("fv_payments", JSON.stringify([]));
  localStorage.setItem("fv_seeded", "true");
}

function getData(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function genId(prefix) {
  return prefix + "-" + Date.now() + "-" + Math.floor(Math.random() * 999);
}

function currency(n) { return "₹" + Number(n).toLocaleString("en-IN"); }

function getRestaurants() { return getData("fv_restaurants", []); }
function saveRestaurants(r) { setData("fv_restaurants", r); }
function getRestaurantById(id) { return getRestaurants().find(r => r.id === id); }

function addRestaurant(data) {
  const list = getRestaurants();
  const r = { id: genId("r"), rating: 4.5, open: true, deliveryTime: "30 min", ...data };
  list.push(r);
  saveRestaurants(list);
  return r;
}

function updateRestaurant(id, updates) {
  saveRestaurants(getRestaurants().map(r => r.id === id ? { ...r, ...updates } : r));
}

function deleteRestaurant(id) {
  saveRestaurants(getRestaurants().filter(r => r.id !== id));
  setData("fv_foods", getData("fv_foods", []).filter(f => f.restaurantId !== id));
}

function getFoods() { return getData("fv_foods", []); }
function saveFoods(f) { setData("fv_foods", f); }
function getFoodById(id) { return getFoods().find(f => f.id === id); }
function getFoodsByRestaurant(rid) { return getFoods().filter(f => f.restaurantId === rid); }

function addFood(data) {
  const list = getFoods();
  const f = { id: genId("f"), rating: 4.5, available: true, ...data };
  list.push(f);
  saveFoods(list);
  return f;
}

function updateFood(id, updates) {
  saveFoods(getFoods().map(f => f.id === id ? { ...f, ...updates } : f));
}

function deleteFood(id) {
  saveFoods(getFoods().filter(f => f.id !== id));
}

function getStatusLabel(s) {
  return {
    pending_payment: "Pending Payment",
    payment_review: "Awaiting Verification",
    confirmed: "Confirmed ✓",
    payment_failed: "Payment Failed",
    preparing: "Preparing",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    pending_admin: "Pending Admin",
    approved: "Approved ✓",
    rejected: "Rejected ✗"
  }[s] || s;
}