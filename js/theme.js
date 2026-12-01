// ============================================
// THEME TOGGLE LOGIC
// ============================================

function initTheme() {
  const saved = localStorage.getItem("fv_theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
  updateThemeToggleUI(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("fv_theme", next);
  updateThemeToggleUI(next);

  // Toast
  if (typeof showToast === "function") {
    showToast(next === "dark" ? "🌙 Dark mode" : "☀️ Light mode");
  }
}

function updateThemeToggleUI(theme) {
  const btn = document.getElementById("themeToggle");
  if (btn) {
    btn.innerHTML = `
      <span class="icon sun">☀️</span>
      <span class="icon moon">🌙</span>
    `;
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    btn.setAttribute("title", theme === "dark" ? "Light mode" : "Dark mode");
  }
}

// Auto init on page load
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  const btn = document.getElementById("themeToggle");
  if (btn) btn.addEventListener("click", toggleTheme);
});