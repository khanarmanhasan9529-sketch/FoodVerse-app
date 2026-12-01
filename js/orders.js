function getOrders() { return getData("fv_orders", []); }
function saveOrders(o) { setData("fv_orders", o); }
function getPayments() { return getData("fv_payments", []); }
function savePayments(p) { setData("fv_payments", p); }

function createOrderAndPayment({ user, items, address, charges }) {
  const orderId = genId("ORD");
  const order = {
    id: orderId, userId: user.id, userName: user.name,
    userEmail: user.email, userPhone: user.phone,
    items, address, charges, status: "pending_payment",
    createdAt: new Date().toISOString()
  };
  const orders = getOrders();
  orders.unshift(order);
  saveOrders(orders);

  const payment = {
    id: genId("PAY"), orderId, userId: user.id, userName: user.name,
    amount: charges.total, status: "pending_admin",
    createdAt: new Date().toISOString(),
    expiresAt: Date.now() + 10 * 60 * 1000
  };
  const payments = getPayments();
  payments.unshift(payment);
  savePayments(payments);

  return { order, payment };
}

function markPaymentAsPaid(orderId) {
  savePayments(getPayments().map(p =>
    p.orderId === orderId ? { ...p, status: "payment_review", paidAt: new Date().toISOString() } : p
  ));
  saveOrders(getOrders().map(o => o.id === orderId ? { ...o, status: "payment_review" } : o));
}

function approvePayment(paymentId) {
  const p = getPayments().find(x => x.id === paymentId);
  if (!p) return;
  savePayments(getPayments().map(x =>
    x.id === paymentId ? { ...x, status: "approved", verifiedAt: new Date().toISOString() } : x
  ));
  saveOrders(getOrders().map(o => o.id === p.orderId ? { ...o, status: "confirmed" } : o));
}

function rejectPayment(paymentId) {
  const p = getPayments().find(x => x.id === paymentId);
  if (!p) return;
  savePayments(getPayments().map(x =>
    x.id === paymentId ? { ...x, status: "rejected", verifiedAt: new Date().toISOString() } : x
  ));
  saveOrders(getOrders().map(o => o.id === p.orderId ? { ...o, status: "payment_failed" } : o));
}

function updateOrderStatus(orderId, status) {
  saveOrders(getOrders().map(o => o.id === orderId ? { ...o, status } : o));
}

function getPaymentByOrder(orderId) {
  return getPayments().find(p => p.orderId === orderId);
}

const ORDER_STEPS = [
  { key: "pending_payment", label: "Placed", icon: "📝" },
  { key: "payment_review", label: "Verify", icon: "⏳" },
  { key: "confirmed", label: "Confirmed", icon: "✅" },
  { key: "preparing", label: "Preparing", icon: "👨‍🍳" },
  { key: "out_for_delivery", label: "On Way", icon: "🛵" },
  { key: "delivered", label: "Done", icon: "🎉" }
];

function renderTimeline(status) {
  const idx = ORDER_STEPS.findIndex(s => s.key === status);
  return `
    <div class="order-timeline">
      ${ORDER_STEPS.map((s, i) => `
        <div class="timeline-step ${i < idx ? "done" : ""} ${i === idx ? "current" : ""}">
          <div class="timeline-dot">${s.icon}</div>
          <span>${s.label}</span>
        </div>
      `).join("")}
    </div>
  `;
}