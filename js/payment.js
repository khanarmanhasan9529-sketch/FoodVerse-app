document.addEventListener("DOMContentLoaded", () => {
  const user = requireAuth();
  if (!user) return;
  const pending = getData("fv_pending_order", null);
  if (!pending) { location.href = "cart.html"; return; }

  const { order, payment } = pending;
  document.getElementById("payAmount").textContent = currency(payment.amount);

  const upiLink = `upi://pay?pa=${encodeURIComponent(ADMIN_UPI_ID)}&pn=${encodeURIComponent(BUSINESS_NAME)}&am=${payment.amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Order " + order.id)}`;

  const qrBox = document.getElementById("qrcode");
  if (qrBox && window.QRCode) {
    qrBox.innerHTML = "";
    new QRCode(qrBox, {
      text: upiLink,
      width: 240,
      height: 240,
      colorDark: "#000",
      colorLight: "#fff",
      correctLevel: QRCode.CorrectLevel.H
    });
  }

  document.getElementById("upiDisplay").textContent = ADMIN_UPI_ID;
  document.getElementById("copyUpiBtn").onclick = () => {
    navigator.clipboard.writeText(ADMIN_UPI_ID);
    showToast("Copied ✅");
  };

  const openBank = document.getElementById("openBankBtn");
  if (openBank) {
    openBank.href = upiLink;
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
      openBank.style.display = "block";
    }
  }

  const billEl = document.getElementById("billSummary");
  if (billEl) {
    const c = order.charges;
    billEl.innerHTML = `
      <h3>Bill Summary</h3>
      <div class="summary-row"><span>Subtotal</span><span>${currency(c.subtotal)}</span></div>
      ${c.discount ? `<div class="summary-row" style="color:#16a34a"><span>Discount</span><span>-${currency(c.discount)}</span></div>` : ""}
      <div class="summary-row"><span>Delivery</span><span>${currency(c.delivery)}</span></div>
      <div class="summary-row"><span>GST (5%)</span><span>${currency(c.gst)}</span></div>
      <div class="summary-row"><span>Platform</span><span>${currency(c.platform)}</span></div>
      <div class="summary-row"><span>Packaging</span><span>${currency(c.packaging)}</span></div>
      <div class="summary-row total"><span>Total (incl. GST)</span><span>${currency(c.total)}</span></div>
      <p class="muted" style="margin-top:14px;font-size:13px">Order: <b>${order.id}</b><br>QR amount = ₹${c.subtotal - c.discount} + ₹${c.gst} GST + other charges</p>
    `;
  }

  document.getElementById("paidBtn").onclick = () => {
    if (!confirm("Have you completed the UPI payment?")) return;
    markPaymentAsPaid(order.id);
    localStorage.removeItem("fv_pending_order");
    setData("fv_last_order", order.id);
    showToast("Request sent to admin ✅");
    setTimeout(() => location.href = "bill.html?id=" + order.id, 1200);
  };
});