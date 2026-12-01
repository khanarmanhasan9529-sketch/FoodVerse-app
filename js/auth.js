function getSession() { return getData("fv_session", null); }
function setSession(user) { setData("fv_session", user); }
function clearSession() { localStorage.removeItem("fv_session"); }

function loginUser(email, password) {
  const users = getData("fv_users", []);
  const found = users.find(u => u.email === email && u.password === password);
  if (!found) return { ok: false, error: "Invalid email or password" };
  const session = {
    id: found.id, name: found.name, email: found.email,
    phone: found.phone, role: found.role
  };
  setSession(session);
  return { ok: true, user: session };
}

function registerUser({ name, email, password, phone }) {
  const users = getData("fv_users", []);
  if (users.some(u => u.email === email)) {
    return { ok: false, error: "Email already registered" };
  }
  const user = { id: genId("u"), name, email, password, phone, role: "customer" };
  users.push(user);
  setData("fv_users", users);
  const session = { id: user.id, name: user.name, email: user.email, phone: user.phone, role: "customer" };
  setSession(session);
  return { ok: true, user: session };
}

function requireAuth(adminOnly = false) {
  const s = getSession();
  if (!s) { location.href = "login.html"; return null; }
  if (adminOnly && s.role !== "admin") { location.href = "index.html"; return null; }
  return s;
}