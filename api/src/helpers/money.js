// 49900 paise -> "₹499". Money is stored as integer paise, never as a float.
function formatRupees(paise) {
  if (paise === 0) return "Free";
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

module.exports = { formatRupees };
