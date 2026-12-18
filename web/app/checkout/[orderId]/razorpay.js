// Opens Razorpay's checkout window (real or Test Mode keys).
const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

function loadScript() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Couldn't load Razorpay. Check your connection."));
    document.body.appendChild(script);
  });
}

export async function openRazorpay({ checkout, order, user, onPaid, onClose }) {
  await loadScript();
  const razorpay = new window.Razorpay({
    key: checkout.key_id,
    order_id: checkout.razorpay_order_id,
    amount: checkout.amount_paise,
    currency: checkout.currency,
    name: "TicketRush",
    description: `${order.ticket_type_name} x ${order.quantity}, ${order.event_title}`,
    prefill: { name: user.name, email: user.email },
    theme: { color: "#ff4f1f" },
    // Razorpay gives us a signature; the API checks it with the secret key.
    handler: (response) => onPaid(response).catch((err) => alert(err.message)),
    modal: { ondismiss: onClose },
  });
  razorpay.open();
}
